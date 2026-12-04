use serde_json::{Value, json};

use crate::domain::commerce::{
    ActivationMode, NormalizedSupplierOffer, StockKind, SupplierBalanceSnapshot,
    SupplierCatalogFetch, SupplierKind,
};
use crate::error::{AppError, Result};
use crate::infrastructure::suppliers::normalize::{
    classify_product_kind, decimal_string_from_value, duration_from_value, normalize_currency_code,
};
use crate::infrastructure::suppliers::transport::{SupplierHttpTransport, SupplierRequestContext};
use crate::infrastructure::suppliers::{
    JsonGetOutcome, SupplierAdapter, SupplierFetchOutcome, get_json,
    is_fatal_auth_or_security_error,
};

pub struct AiToolifyAdapter;

#[async_trait::async_trait]
impl SupplierAdapter for AiToolifyAdapter {
    fn kind(&self) -> SupplierKind {
        SupplierKind::AiToolifyStudio
    }

    async fn fetch_catalog(
        &self,
        transport: &SupplierHttpTransport,
        ctx: &SupplierRequestContext<'_>,
        _previous_etag: Option<&str>,
    ) -> Result<SupplierFetchOutcome> {
        let mut balance: Option<SupplierBalanceSnapshot> = None;
        let mut balance_error: Option<String> = None;

        match get_json(transport, ctx, "/balance", &[], None).await {
            Ok(JsonGetOutcome::Ok { json, .. }) => {
                balance = parse_aitoolify_balance(&json);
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
                AppError::validation("AIToolify /products response missing products array")
            })?;

        let mut offers = Vec::with_capacity(items.len());
        for raw in items {
            offers.push(normalize_aitoolify_product(raw)?);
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

fn parse_aitoolify_balance(json: &Value) -> Option<SupplierBalanceSnapshot> {
    let amount = json.get("balance").and_then(decimal_string_from_value)?;
    let currency = normalize_currency_code(json.get("currency").and_then(|v| v.as_str()), "USDT");
    Some(SupplierBalanceSnapshot {
        amount,
        currency,
        reserved_amount: None,
        account_identifier: None,
        tier: None,
    })
}

fn normalize_aitoolify_product(raw: &Value) -> Result<NormalizedSupplierOffer> {
    let id = raw
        .get("id")
        .and_then(|v| match v {
            Value::String(s) => Some(s.trim().to_owned()),
            Value::Number(n) => Some(n.to_string()),
            _ => None,
        })
        .filter(|s| !s.is_empty())
        .ok_or_else(|| AppError::validation("AIToolify product missing id"))?;

    let name = raw
        .get("name")
        .and_then(|v| v.as_str())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .ok_or_else(|| AppError::validation(format!("AIToolify product {id} missing name")))?
        .to_owned();

    let description = raw
        .get("description")
        .and_then(|v| v.as_str())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(ToOwned::to_owned);

    // Documented `your_cost` is actual reseller debit; `price_usdt` is storefront list reference.
    let wholesale_cost = raw
        .get("your_cost")
        .or_else(|| raw.get("cost"))
        .or_else(|| raw.get("price"))
        .or_else(|| raw.get("price_usdt"))
        .and_then(decimal_string_from_value)
        .ok_or_else(|| AppError::validation(format!("AIToolify product {id} missing cost")))?;

    let reference_retail_price = raw.get("price_usdt").and_then(decimal_string_from_value);
    let is_unlimited = raw
        .get("is_unlimited")
        .and_then(|v| v.as_bool())
        .unwrap_or(false);
    let stock_qty = raw
        .get("stock_quantity")
        .or_else(|| raw.get("stock"))
        .or_else(|| raw.get("quantity"))
        .and_then(|v| v.as_i64())
        .and_then(|n| i32::try_from(n.max(0)).ok());

    let (stock_kind, stock_quantity, is_available) = if is_unlimited {
        (StockKind::Unlimited, None, true)
    } else if let Some(qty) = stock_qty {
        (StockKind::Finite, Some(qty), qty > 0)
    } else {
        (StockKind::OnDemand, None, false)
    };

    let requires_email = raw
        .get("requires_email")
        .and_then(|v| v.as_bool())
        .unwrap_or(false);
    let ptype = raw.get("type").and_then(|v| v.as_str()).map(str::trim);
    let activation_mode = if requires_email {
        ActivationMode::EmailService
    } else if ptype == Some("slot") {
        ActivationMode::Slot
    } else if ptype == Some("digital") {
        ActivationMode::InstantCode
    } else {
        ActivationMode::Unspecified
    };

    let (duration_value, duration_unit) = duration_from_value(raw.get("duration"));
    let product_classification =
        classify_product_kind(false, ptype, &name, description.as_deref(), ptype);

    Ok(NormalizedSupplierOffer {
        external_product_id: id,
        name,
        description,
        category_hint: ptype.map(ToOwned::to_owned),
        product_classification,
        wholesale_cost,
        wholesale_currency: "USDT".to_owned(),
        reference_retail_price,
        stock_kind,
        stock_quantity,
        duration_value,
        duration_unit,
        warranty_kind: None,
        warranty_days: None,
        warranty_summary: None,
        activation_mode,
        delivery_mode: ptype.map(ToOwned::to_owned),
        min_quantity: 1,
        max_quantity: None,
        price_per: 1,
        promotions_json: None,
        requirements_json: if requires_email {
            Some(json!({ "requires_email": true }).to_string())
        } else {
            None
        },
        raw_metadata_json: Some(raw.to_string()),
        is_available,
        is_excluded: false,
        exclusion_reason: None,
    })
}
