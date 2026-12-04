use serde_json::{Value, json};

use crate::domain::commerce::{
    ActivationMode, NormalizedSupplierOffer, OfferClassification, StockKind,
    SupplierBalanceSnapshot, SupplierCatalogFetch, SupplierKind,
};
use crate::error::{AppError, Result};
use crate::infrastructure::suppliers::normalize::{
    classify_product_kind, decimal_string_from_value,
};
use crate::infrastructure::suppliers::transport::{SupplierHttpTransport, SupplierRequestContext};
use crate::infrastructure::suppliers::{
    JsonGetOutcome, SupplierAdapter, SupplierFetchOutcome, get_json,
    is_fatal_auth_or_security_error,
};

pub struct StoreBatAdapter;

#[async_trait::async_trait]
impl SupplierAdapter for StoreBatAdapter {
    fn kind(&self) -> SupplierKind {
        SupplierKind::StoreBat
    }

    async fn fetch_catalog(
        &self,
        transport: &SupplierHttpTransport,
        ctx: &SupplierRequestContext<'_>,
        previous_etag: Option<&str>,
    ) -> Result<SupplierFetchOutcome> {
        let mut balance: Option<SupplierBalanceSnapshot> = None;
        let mut balance_error: Option<String> = None;

        match get_json(transport, ctx, "/api/reseller/me", &[], None).await {
            Ok(JsonGetOutcome::Ok { json, .. }) => {
                balance = parse_storebat_me(&json);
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

        let products_res = get_json(
            transport,
            ctx,
            "/api/reseller/products",
            &[("lang", "en")],
            previous_etag,
        )
        .await?;
        let (json, raw_text, headers) = match products_res {
            JsonGetOutcome::NotModified { headers, .. } => {
                return Ok(SupplierFetchOutcome::Catalog(SupplierCatalogFetch {
                    balance,
                    balance_error,
                    offers: Vec::new(),
                    etag: headers
                        .etag
                        .or_else(|| previous_etag.map(ToOwned::to_owned)),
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
            JsonGetOutcome::Ok {
                json,
                raw_text,
                headers,
                ..
            } => (json, raw_text, headers),
        };

        let products = json
            .get("products")
            .and_then(|v| v.as_array())
            .ok_or_else(|| {
                AppError::validation("StoreBat /products response missing products array")
            })?;

        let mut offers = Vec::with_capacity(products.len() + 2);
        for raw in products {
            offers.push(normalize_storebat_product(raw)?);
        }

        let mut pages_fetched = 1;
        let mut muse_in_products = false;
        if let Some(services) = json.get("services").and_then(|v| v.as_array()) {
            for svc in services {
                if let Some(normalized) = normalize_storebat_muse_service(svc, true) {
                    muse_in_products = true;
                    offers.push(normalized);
                }
            }
        }

        // Documented secondary read-only check for live Muse AI token top-up availability & price.
        if !muse_in_products
            && let Ok(JsonGetOutcome::Ok {
                json: muse_json, ..
            }) = get_json(transport, ctx, "/api/reseller/muse-buff", &[], None).await
        {
            pages_fetched += 1;
            let available = muse_json
                .get("available")
                .and_then(|v| v.as_bool())
                .unwrap_or(false);
            if let Some(svc) = muse_json.get("service")
                && let Some(normalized) = normalize_storebat_muse_service(svc, available)
            {
                offers.push(normalized);
            }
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
            pages_fetched,
            metadata_json: None,
        }))
    }
}

fn parse_storebat_me(json: &Value) -> Option<SupplierBalanceSnapshot> {
    let amount = json
        .get("wallet_balance")
        .and_then(decimal_string_from_value)?;
    let identifier = json
        .get("username")
        .and_then(|v| v.as_str())
        .or_else(|| json.get("key_name").and_then(|v| v.as_str()))
        .map(ToOwned::to_owned);
    Some(SupplierBalanceSnapshot {
        amount,
        currency: "USD".to_owned(),
        reserved_amount: None,
        account_identifier: identifier,
        tier: None,
    })
}

fn normalize_storebat_product(raw: &Value) -> Result<NormalizedSupplierOffer> {
    let id = raw
        .get("id")
        .and_then(|v| v.as_i64())
        .map(|n| n.to_string())
        .ok_or_else(|| AppError::validation("StoreBat product missing integer id"))?;
    let name = raw
        .get("name")
        .and_then(|v| v.as_str())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .ok_or_else(|| AppError::validation(format!("StoreBat product {id} missing name")))?
        .to_owned();
    let description = raw
        .get("description")
        .and_then(|v| v.as_str())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(ToOwned::to_owned);

    let wholesale_cost = raw
        .get("price_usd")
        .and_then(decimal_string_from_value)
        .ok_or_else(|| AppError::validation(format!("StoreBat product {id} missing price_usd")))?;
    let reference_retail_price = raw
        .get("standard_price_usd")
        .and_then(decimal_string_from_value);

    let delivery_type = raw
        .get("delivery_type")
        .and_then(|v| v.as_str())
        .map(str::trim);
    let is_api_test = raw
        .get("api_test")
        .and_then(|v| v.as_bool())
        .unwrap_or(false)
        || delivery_type == Some("api_test");

    let stock_val = raw
        .get("stock")
        .and_then(|v| v.as_i64())
        .and_then(|n| i32::try_from(n.max(0)).ok());
    let (stock_kind, stock_quantity, is_available) = match (delivery_type, stock_val) {
        (_, Some(qty)) => (StockKind::Finite, Some(qty), qty > 0 && !is_api_test),
        (Some("activation"), None) => (StockKind::OnDemand, None, !is_api_test),
        _ => (StockKind::OnDemand, None, !is_api_test),
    };

    let warranty_days = raw
        .get("warranty_days")
        .and_then(|v| v.as_i64())
        .and_then(|d| i32::try_from(d).ok())
        .filter(|d| *d >= 0);

    let activation_mode = match delivery_type {
        Some("stock") => ActivationMode::InstantCode,
        Some("activation") => ActivationMode::AccountUpgrade,
        _ => ActivationMode::Unspecified,
    };

    let promotions_json = raw
        .get("price_tiers")
        .filter(|v| v.is_array() && !v.as_array().is_some_and(Vec::is_empty))
        .map(|v| v.to_string());

    let (product_classification, is_excluded, exclusion_reason) = if is_api_test {
        (
            OfferClassification::ExcludedTestItem,
            true,
            Some("storebat_synthetic_api_test_product".to_owned()),
        )
    } else {
        (
            classify_product_kind(false, delivery_type, &name, description.as_deref(), None),
            false,
            None,
        )
    };

    Ok(NormalizedSupplierOffer {
        external_product_id: id,
        name,
        description,
        category_hint: None,
        product_classification,
        wholesale_cost,
        wholesale_currency: "USD".to_owned(),
        reference_retail_price,
        stock_kind,
        stock_quantity,
        duration_value: None,
        duration_unit: None,
        warranty_kind: warranty_days.map(|_| "term".to_owned()),
        warranty_days,
        warranty_summary: warranty_days.map(|d| format!("{d} days warranty")),
        activation_mode,
        delivery_mode: delivery_type.map(ToOwned::to_owned),
        min_quantity: 1,
        max_quantity: None,
        price_per: 1,
        promotions_json,
        requirements_json: None,
        raw_metadata_json: Some(raw.to_string()),
        is_available,
        is_excluded,
        exclusion_reason,
    })
}

fn normalize_storebat_muse_service(
    svc: &Value,
    available: bool,
) -> Option<NormalizedSupplierOffer> {
    let service_key = svc
        .get("service")
        .and_then(|v| v.as_str())
        .unwrap_or("muse_buff");
    let product_id = svc
        .get("product_id")
        .and_then(|v| v.as_i64())
        .map(|id| format!("{service_key}:{id}"))
        .unwrap_or_else(|| service_key.to_owned());
    let name = svc
        .get("name")
        .and_then(|v| v.as_str())
        .unwrap_or("Muse AI Token Buff")
        .to_owned();
    let wholesale_cost = svc
        .get("price_per_billion")
        .and_then(decimal_string_from_value)?;
    let min_quantity = svc
        .get("min_quantity")
        .and_then(|v| v.as_i64())
        .and_then(|n| i32::try_from(n).ok())
        .filter(|n| *n >= 1)
        .unwrap_or(1);
    let max_quantity = svc
        .get("max_quantity")
        .and_then(|v| v.as_i64())
        .and_then(|n| i32::try_from(n).ok())
        .filter(|n| *n >= min_quantity);

    Some(NormalizedSupplierOffer {
        external_product_id: product_id,
        name,
        description: Some("Muse AI token top-up (priced per billion tokens)".to_owned()),
        category_hint: Some("api_token_topup".to_owned()),
        product_classification: OfferClassification::ApiProxyService,
        wholesale_cost,
        wholesale_currency: "USD".to_owned(),
        reference_retail_price: None,
        stock_kind: StockKind::OnDemand,
        stock_quantity: None,
        duration_value: None,
        duration_unit: None,
        warranty_kind: None,
        warranty_days: None,
        warranty_summary: None,
        activation_mode: ActivationMode::TokenTopup,
        delivery_mode: Some("token_topup".to_owned()),
        min_quantity,
        max_quantity,
        price_per: 1,
        promotions_json: None,
        requirements_json: Some(
            json!({
                "requires_invite_code": svc.get("requires_invite_code").and_then(|v| v.as_bool()).unwrap_or(true),
                "unit": svc.get("unit").and_then(|v| v.as_str()).unwrap_or("billion_tokens"),
            })
            .to_string(),
        ),
        raw_metadata_json: Some(svc.to_string()),
        is_available: available,
        is_excluded: false,
        exclusion_reason: None,
    })
}
