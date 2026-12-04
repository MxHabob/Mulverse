use std::collections::HashSet;

use chrono::{DateTime, Utc};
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
    JsonGetOutcome, MAX_PAGINATION_PAGES, SupplierAdapter, SupplierFetchOutcome,
    combine_page_payloads, get_json, is_fatal_auth_or_security_error,
};

pub struct NoBlokAdapter;

#[async_trait::async_trait]
impl SupplierAdapter for NoBlokAdapter {
    fn kind(&self) -> SupplierKind {
        SupplierKind::NoBlok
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
                balance = parse_noblok_balance(&json);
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

        let mut all_offers = Vec::new();
        let mut page_payloads = Vec::new();
        let mut seen_cursors = HashSet::new();
        let mut cursor: Option<String> = None;
        let mut pages_fetched = 0usize;
        let mut prices_updated_at: Option<DateTime<Utc>> = None;
        let mut last_rate_limit = Default::default();
        let mut last_etag = None;

        loop {
            pages_fetched += 1;
            if pages_fetched > MAX_PAGINATION_PAGES {
                return Err(AppError::validation(
                    "NoBlok pagination exceeded safety limit",
                ));
            }

            let mut query: Vec<(&str, &str)> = vec![("limit", "100")];
            if let Some(ref c) = cursor {
                query.push(("cursor", c.as_str()));
            }

            match get_json(transport, ctx, "/products", &query, None).await? {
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
                JsonGetOutcome::NotModified { .. } => break,
                JsonGetOutcome::Ok {
                    json,
                    raw_text,
                    headers,
                    ..
                } => {
                    last_rate_limit = headers.rate_limit;
                    last_etag = headers.etag;
                    page_payloads.push(raw_text);

                    if prices_updated_at.is_none() {
                        prices_updated_at = json
                            .get("prices_updated_at")
                            .and_then(|v| v.as_str())
                            .and_then(|s| DateTime::parse_from_rfc3339(s).ok())
                            .map(|dt| dt.with_timezone(&Utc));
                    }

                    let items = json
                        .get("items")
                        .and_then(|v| v.as_array())
                        .ok_or_else(|| {
                            AppError::validation("NoBlok /products response missing items array")
                        })?;

                    for raw in items {
                        all_offers.push(normalize_noblok_product(raw)?);
                    }

                    let next = json
                        .get("next_cursor")
                        .and_then(|v| v.as_str())
                        .map(str::trim)
                        .filter(|s| !s.is_empty())
                        .map(ToOwned::to_owned);
                    match next {
                        Some(c) => {
                            if !seen_cursors.insert(c.clone()) {
                                return Err(AppError::validation(
                                    "NoBlok pagination repeated cursor; aborting",
                                ));
                            }
                            cursor = Some(c);
                        }
                        None => break,
                    }
                }
            }
        }

        Ok(SupplierFetchOutcome::Catalog(SupplierCatalogFetch {
            balance,
            balance_error,
            offers: all_offers,
            etag: last_etag,
            not_modified: false,
            prices_updated_at,
            rate_limit: last_rate_limit,
            raw_payload_json: combine_page_payloads(page_payloads),
            pages_fetched,
            metadata_json: None,
        }))
    }
}

fn parse_noblok_balance(json: &Value) -> Option<SupplierBalanceSnapshot> {
    let amount = json
        .get("available_balance")
        .and_then(decimal_string_from_value)?;
    let reserved = json
        .get("reserved_balance")
        .and_then(decimal_string_from_value);
    let currency = normalize_currency_code(json.get("currency").and_then(|v| v.as_str()), "RUB");
    let client_id = json
        .get("client_id")
        .and_then(|v| v.as_str())
        .map(ToOwned::to_owned);
    Some(SupplierBalanceSnapshot {
        amount,
        currency,
        reserved_amount: reserved,
        account_identifier: client_id,
        tier: None,
    })
}

fn normalize_noblok_product(raw: &Value) -> Result<NormalizedSupplierOffer> {
    let id = raw
        .get("id")
        .and_then(|v| v.as_str())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .ok_or_else(|| AppError::validation("NoBlok product missing id"))?
        .to_owned();
    let name = raw
        .get("name")
        .and_then(|v| v.as_str())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .ok_or_else(|| AppError::validation(format!("NoBlok product {id} missing name")))?
        .to_owned();
    let description = raw
        .get("description")
        .and_then(|v| v.as_str())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(ToOwned::to_owned);

    let wholesale_cost = raw
        .get("unit_price")
        .and_then(decimal_string_from_value)
        .ok_or_else(|| AppError::validation(format!("NoBlok product {id} missing unit_price")))?;
    let reference_retail_price = raw.get("retail_price").and_then(decimal_string_from_value);
    let currency = normalize_currency_code(raw.get("currency").and_then(|v| v.as_str()), "RUB");

    let available_stock = raw
        .get("available_stock")
        .and_then(|v| v.as_i64())
        .and_then(|n| i32::try_from(n.max(0)).ok());
    let in_stock = raw
        .get("in_stock")
        .and_then(|v| v.as_bool())
        .unwrap_or(false);
    let (stock_kind, stock_quantity) = match available_stock {
        Some(q) => (StockKind::Finite, Some(q)),
        None => (StockKind::OnDemand, None),
    };

    let min_quantity = raw
        .get("minimum_quantity")
        .and_then(|v| v.as_i64())
        .and_then(|n| i32::try_from(n).ok())
        .filter(|n| *n >= 1)
        .unwrap_or(1);
    let max_quantity = raw
        .get("maximum_quantity")
        .and_then(|v| v.as_i64())
        .and_then(|n| i32::try_from(n).ok())
        .filter(|n| *n >= min_quantity);

    let delivery = raw.get("delivery").and_then(|v| v.as_str()).map(str::trim);
    let activation_mode = match delivery {
        Some("instant") => ActivationMode::InstantCode,
        Some("manual") => ActivationMode::Manual,
        _ => ActivationMode::Unspecified,
    };

    let instructions = raw
        .get("instructions")
        .and_then(|v| v.as_str())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(ToOwned::to_owned);
    let requirements_json = instructions.map(|ins| json!({ "instructions": ins }).to_string());

    let product_classification =
        classify_product_kind(false, delivery, &name, description.as_deref(), None);

    Ok(NormalizedSupplierOffer {
        external_product_id: id,
        name,
        description,
        category_hint: None,
        product_classification,
        wholesale_cost,
        wholesale_currency: currency,
        reference_retail_price,
        stock_kind,
        stock_quantity,
        duration_value: None,
        duration_unit: None,
        warranty_kind: None,
        warranty_days: None,
        warranty_summary: None,
        activation_mode,
        delivery_mode: delivery.map(ToOwned::to_owned),
        min_quantity,
        max_quantity,
        price_per: 1,
        promotions_json: None,
        requirements_json,
        raw_metadata_json: Some(raw.to_string()),
        is_available: in_stock,
        is_excluded: false,
        exclusion_reason: None,
    })
}
