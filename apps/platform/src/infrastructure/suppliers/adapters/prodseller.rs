use serde_json::{Value, json};

use crate::domain::commerce::{
    ActivationMode, NormalizedSupplierOffer, StockKind, SupplierBalanceSnapshot,
    SupplierCatalogFetch, SupplierKind,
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

const MAX_PRODSELLER_DETAIL_LOOKUPS: usize = 60;

pub struct ProdSellerAdapter;

#[async_trait::async_trait]
impl SupplierAdapter for ProdSellerAdapter {
    fn kind(&self) -> SupplierKind {
        SupplierKind::ProdSeller
    }

    async fn fetch_catalog(
        &self,
        transport: &SupplierHttpTransport,
        ctx: &SupplierRequestContext<'_>,
        _previous_etag: Option<&str>,
    ) -> Result<SupplierFetchOutcome> {
        let mut balance: Option<SupplierBalanceSnapshot> = None;
        let mut balance_error: Option<String> = None;
        let mut rate_limit = Default::default();

        match get_json(transport, ctx, "/balance", &[], None).await {
            Ok(JsonGetOutcome::Ok { json, headers, .. }) => {
                rate_limit = headers.rate_limit;
                balance = parse_prodseller_balance(&json);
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
                AppError::validation("ProdSeller /products response missing products array")
            })?;

        let mut remaining_budget = headers.rate_limit.remaining.or(rate_limit.remaining);
        let mut detail_lookups = 0usize;
        let mut offers = Vec::with_capacity(items.len());

        for raw in items {
            let mut offer = normalize_prodseller_product(raw)?;

            // Documented GET /products/:id returns exact `stock` integer (list returns `inStock` bool only).
            // Enrich safely only when inStock=true and rate-limit budget has ample headroom.
            let has_headroom = remaining_budget.map(|r| r > 40).unwrap_or(true);
            if offer.is_available
                && has_headroom
                && detail_lookups < MAX_PRODSELLER_DETAIL_LOOKUPS
                && is_safe_path_segment(&offer.external_product_id)
            {
                let detail_path = format!("/products/{}", offer.external_product_id);
                if let Ok(JsonGetOutcome::Ok {
                    json: detail_json,
                    headers: detail_hdrs,
                    ..
                }) = get_json(transport, ctx, &detail_path, &[], None).await
                {
                    detail_lookups += 1;
                    if let Some(rem) = detail_hdrs.rate_limit.remaining {
                        remaining_budget = Some(rem);
                    }
                    if let Some(stock_num) = detail_json.get("stock").and_then(|v| v.as_i64()) {
                        let qty = i32::try_from(stock_num.max(0)).unwrap_or(i32::MAX);
                        offer.stock_kind = StockKind::Finite;
                        offer.stock_quantity = Some(qty);
                        offer.is_available = qty > 0;
                    }
                }
            }

            offers.push(offer);
        }

        let effective_rl =
            if headers.rate_limit.limit.is_some() || headers.rate_limit.remaining.is_some() {
                headers.rate_limit
            } else {
                rate_limit
            };

        Ok(SupplierFetchOutcome::Catalog(SupplierCatalogFetch {
            balance,
            balance_error,
            offers,
            etag: headers.etag,
            not_modified: false,
            prices_updated_at: None,
            rate_limit: effective_rl,
            raw_payload_json: raw_text,
            pages_fetched: 1 + detail_lookups,
            metadata_json: None,
        }))
    }
}

fn is_safe_path_segment(id: &str) -> bool {
    !id.is_empty()
        && id
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || matches!(c, '_' | '-'))
}

fn parse_prodseller_balance(json: &Value) -> Option<SupplierBalanceSnapshot> {
    let amount = json.get("balance").and_then(decimal_string_from_value)?;
    let identifier = json
        .get("username")
        .and_then(|v| v.as_str())
        .map(ToOwned::to_owned);
    let tier = json
        .get("membership")
        .and_then(|v| v.as_str())
        .map(ToOwned::to_owned);
    Some(SupplierBalanceSnapshot {
        amount,
        currency: "USDT".to_owned(),
        reserved_amount: None,
        account_identifier: identifier,
        tier,
    })
}

fn normalize_prodseller_product(raw: &Value) -> Result<NormalizedSupplierOffer> {
    let id = raw
        .get("id")
        .and_then(|v| match v {
            Value::String(s) => Some(s.trim().to_owned()),
            Value::Number(n) => Some(n.to_string()),
            _ => None,
        })
        .filter(|s| !s.is_empty())
        .ok_or_else(|| AppError::validation("ProdSeller product missing id"))?;

    let name = raw
        .get("name")
        .and_then(|v| v.as_str())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .ok_or_else(|| AppError::validation(format!("ProdSeller product {id} missing name")))?
        .to_owned();

    let description = raw
        .get("description")
        .and_then(|v| v.as_str())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(ToOwned::to_owned);

    let wholesale_cost = raw
        .get("price")
        .and_then(decimal_string_from_value)
        .ok_or_else(|| AppError::validation(format!("ProdSeller product {id} missing price")))?;
    let reference_retail_price = raw.get("publicPrice").and_then(decimal_string_from_value);

    let in_stock = raw
        .get("inStock")
        .and_then(|v| v.as_bool())
        .unwrap_or(false);
    let requires_email = raw
        .get("requiresEmailActivation")
        .and_then(|v| v.as_bool())
        .unwrap_or(false);
    let delivery_type = raw
        .get("delivery")
        .and_then(|d| d.get("type"))
        .and_then(|v| v.as_str())
        .map(str::trim);

    let activation_mode = if requires_email {
        ActivationMode::EmailService
    } else if delivery_type == Some("instant") {
        ActivationMode::InstantCode
    } else if delivery_type == Some("manual") {
        ActivationMode::Manual
    } else {
        ActivationMode::Unspecified
    };

    let requirements_json = if requires_email {
        Some(json!({ "requires_email_activation": true }).to_string())
    } else {
        None
    };

    let product_classification =
        classify_product_kind(false, delivery_type, &name, description.as_deref(), None);

    Ok(NormalizedSupplierOffer {
        external_product_id: id,
        name,
        description,
        category_hint: None,
        product_classification,
        wholesale_cost,
        wholesale_currency: "USDT".to_owned(),
        reference_retail_price,
        stock_kind: StockKind::OnDemand,
        stock_quantity: None,
        duration_value: None,
        duration_unit: None,
        warranty_kind: None,
        warranty_days: None,
        warranty_summary: None,
        activation_mode,
        delivery_mode: delivery_type.map(ToOwned::to_owned),
        min_quantity: 1,
        max_quantity: None,
        price_per: 1,
        promotions_json: None,
        requirements_json,
        raw_metadata_json: Some(raw.to_string()),
        is_available: in_stock,
        is_excluded: false,
        exclusion_reason: None,
    })
}
