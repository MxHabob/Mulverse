use serde_json::{Value, json};

use crate::domain::commerce::{
    ActivationMode, NormalizedSupplierOffer, StockKind, SupplierBalanceSnapshot,
    SupplierCatalogFetch, SupplierKind,
};
use crate::error::{AppError, Result};
use crate::infrastructure::suppliers::normalize::{
    classify_product_kind, decimal_string_from_value, normalize_currency_code,
};
use crate::infrastructure::suppliers::transport::{SupplierHttpTransport, SupplierRequestContext};
use crate::infrastructure::suppliers::{
    JsonGetOutcome, SupplierAdapter, SupplierFetchOutcome, get_json,
    is_fatal_auth_or_security_error,
};

pub struct DigiKeyHubAdapter;

#[async_trait::async_trait]
impl SupplierAdapter for DigiKeyHubAdapter {
    fn kind(&self) -> SupplierKind {
        SupplierKind::DigiKeyHub
    }

    async fn fetch_catalog(
        &self,
        transport: &SupplierHttpTransport,
        ctx: &SupplierRequestContext<'_>,
        _previous_etag: Option<&str>,
    ) -> Result<SupplierFetchOutcome> {
        let mut balance: Option<SupplierBalanceSnapshot> = None;
        let mut balance_error: Option<String> = None;

        match get_json(transport, ctx, "/me", &[], None).await {
            Ok(JsonGetOutcome::Ok { json, .. }) => {
                balance = parse_digikeyhub_me(&json);
            }
            Ok(JsonGetOutcome::RateLimited {
                retry_at,
                message,
                latency_ms,
                rate_limit,
            }) => {
                return Ok(SupplierFetchOutcome::RateLimited {
                    retry_at,
                    message,
                    latency_ms,
                    rate_limit,
                });
            }
            Ok(JsonGetOutcome::NotModified { .. }) => {}
            Err(err) => {
                if is_fatal_auth_or_security_error(&err) {
                    return Err(err);
                }
                balance_error = Some(err.to_string());
            }
        }

        let products_res = get_json(transport, ctx, "/products", &[], None).await?;
        let (json, raw_text, headers) = match products_res {
            JsonGetOutcome::Ok {
                json,
                raw_text,
                headers,
                ..
            } => (json, raw_text, headers),
            JsonGetOutcome::NotModified { headers, .. } => {
                return Ok(SupplierFetchOutcome::Catalog(SupplierCatalogFetch {
                    balance,
                    balance_error,
                    offers: Vec::new(),
                    etag: headers.etag,
                    not_modified: true,
                    prices_updated_at: None,
                    rate_limit: headers.rate_limit,
                    raw_payload_json: String::new(),
                    pages_fetched: 1,
                    metadata_json: None,
                }));
            }
            JsonGetOutcome::RateLimited {
                retry_at,
                message,
                latency_ms,
                rate_limit,
            } => {
                return Ok(SupplierFetchOutcome::RateLimited {
                    retry_at,
                    message,
                    latency_ms,
                    rate_limit,
                });
            }
        };

        let items = json
            .get("products")
            .and_then(|v| v.as_array())
            .ok_or_else(|| {
                AppError::validation("DigiKeyHub /products response missing products array")
            })?;

        let mut offers = Vec::with_capacity(items.len());
        for raw in items {
            offers.push(normalize_digikeyhub_product(raw)?);
        }

        Ok(SupplierFetchOutcome::Catalog(SupplierCatalogFetch {
            balance,
            balance_error,
            offers,
            etag: headers.etag,
            not_modified: false,
            prices_updated_at: None,
            rate_limit: headers.rate_limit,
            raw_payload_json: raw_text,
            pages_fetched: 1,
            metadata_json: None,
        }))
    }
}

fn parse_digikeyhub_me(json: &Value) -> Option<SupplierBalanceSnapshot> {
    let user = json.get("user")?;
    let amount = user
        .get("walletBalance")
        .and_then(decimal_string_from_value)?;
    let identifier = user
        .get("id")
        .and_then(|v| v.as_str())
        .map(ToOwned::to_owned);
    Some(SupplierBalanceSnapshot {
        amount,
        currency: "USDT".to_owned(),
        reserved_amount: None,
        account_identifier: identifier,
        tier: None,
    })
}

fn normalize_digikeyhub_product(raw: &Value) -> Result<NormalizedSupplierOffer> {
    let id = raw
        .get("id")
        .and_then(|v| v.as_str())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .ok_or_else(|| AppError::validation("DigiKeyHub product missing id"))?
        .to_owned();

    let name = raw
        .get("name")
        .and_then(|v| v.as_str())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .ok_or_else(|| AppError::validation(format!("DigiKeyHub product {id} missing name")))?
        .to_owned();

    let description = raw
        .get("description")
        .and_then(|v| v.as_str())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(ToOwned::to_owned);

    let wholesale_cost = raw
        .get("unitPrice")
        .and_then(decimal_string_from_value)
        .ok_or_else(|| {
            AppError::validation(format!("DigiKeyHub product {id} missing unitPrice"))
        })?;
    let currency = normalize_currency_code(raw.get("currency").and_then(|v| v.as_str()), "USDT");

    let min_quantity = raw
        .get("minQuantity")
        .and_then(|v| v.as_i64())
        .and_then(|n| i32::try_from(n).ok())
        .filter(|n| *n >= 1)
        .unwrap_or(1);
    let max_quantity = raw
        .get("maxQuantity")
        .and_then(|v| v.as_i64())
        .and_then(|n| i32::try_from(n).ok())
        .filter(|n| *n >= min_quantity);

    let fulfillment = raw
        .get("fulfillmentMode")
        .and_then(|v| v.as_str())
        .map(str::trim);
    let activation_mode = match fulfillment {
        Some("AUTOMATIC") => ActivationMode::InstantCode,
        Some("MANUAL") => ActivationMode::Manual,
        _ => ActivationMode::Unspecified,
    };

    let input_prompt = raw
        .get("inputPrompt")
        .and_then(|v| v.as_str())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(ToOwned::to_owned);

    let requirements_json = input_prompt.map(|p| json!({ "input_prompt": p }).to_string());
    let product_classification =
        classify_product_kind(false, fulfillment, &name, description.as_deref(), None);

    Ok(NormalizedSupplierOffer {
        external_product_id: id,
        name,
        description,
        category_hint: None,
        product_classification,
        wholesale_cost,
        wholesale_currency: currency,
        reference_retail_price: None,
        stock_kind: StockKind::OnDemand,
        stock_quantity: None,
        duration_value: None,
        duration_unit: None,
        warranty_kind: None,
        warranty_days: None,
        warranty_summary: None,
        activation_mode,
        delivery_mode: fulfillment.map(|f| f.to_ascii_lowercase()),
        min_quantity,
        max_quantity,
        price_per: 1,
        promotions_json: None,
        requirements_json,
        raw_metadata_json: Some(raw.to_string()),
        // DigiKeyHub GET /products only returns active, unarchived products; exact stock counts are not exposed in OpenAPI.
        is_available: true,
        is_excluded: false,
        exclusion_reason: None,
    })
}
