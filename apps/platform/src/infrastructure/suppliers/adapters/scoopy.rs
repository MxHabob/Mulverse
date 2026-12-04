use std::collections::HashSet;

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
    JsonGetOutcome, MAX_PAGINATION_PAGES, SupplierAdapter, SupplierFetchOutcome, get_json,
    is_fatal_auth_or_security_error,
};

pub struct ScoopyAdapter;

#[async_trait::async_trait]
impl SupplierAdapter for ScoopyAdapter {
    fn kind(&self) -> SupplierKind {
        SupplierKind::Scoopy
    }

    async fn fetch_catalog(
        &self,
        transport: &SupplierHttpTransport,
        ctx: &SupplierRequestContext<'_>,
        previous_etag: Option<&str>,
    ) -> Result<SupplierFetchOutcome> {
        let mut balance: Option<SupplierBalanceSnapshot> = None;
        let mut balance_error: Option<String> = None;
        let mut rate_limit = Default::default();

        match get_json(transport, ctx, "/me", &[], None).await {
            Ok(JsonGetOutcome::Ok { json, headers, .. }) => {
                rate_limit = headers.rate_limit;
                balance = parse_scoopy_me(&json);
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

        // Documented fast conditional ETag check on GET /catalog/stock:
        // when `previous_etag` is present and unchanged, Scoopy responds HTTP 304 Not Modified.
        let mut stock_etag: Option<String> = None;
        let mut extra_calls = 0usize;
        if previous_etag.is_some() {
            match get_json(transport, ctx, "/catalog/stock", &[], previous_etag).await {
                Ok(JsonGetOutcome::NotModified { headers, .. }) => {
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
                Ok(JsonGetOutcome::Ok { headers, .. }) => {
                    extra_calls += 1;
                    stock_etag = headers.etag;
                }
                Err(err) => {
                    if is_fatal_auth_or_security_error(&err) {
                        return Err(err);
                    }
                }
            }
        }

        let mut all_offers = Vec::new();
        let mut page_payloads = Vec::new();
        let mut seen_cursors = HashSet::new();
        let mut cursor: Option<String> = None;
        let mut pages_fetched = 0usize;
        let mut last_etag = None;

        loop {
            pages_fetched += 1;
            if pages_fetched > MAX_PAGINATION_PAGES {
                return Err(AppError::validation(
                    "Scoopy pagination exceeded safety limit",
                ));
            }

            let mut query: Vec<(&str, &str)> = vec![("limit", "100")];
            if let Some(ref before) = cursor {
                query.push(("before", before.as_str()));
            }

            let res = get_json(transport, ctx, "/products", &query, None).await?;
            match res {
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
                    rate_limit = headers.rate_limit;
                    last_etag = headers.etag;
                    page_payloads.push(raw_text);

                    let data = json.get("data").unwrap_or(&json);
                    let items = data
                        .get("items")
                        .and_then(|v| v.as_array())
                        .ok_or_else(|| {
                            AppError::validation(
                                "Scoopy /products response missing data.items array",
                            )
                        })?;

                    for raw in items {
                        all_offers.push(normalize_scoopy_product(raw)?);
                    }

                    let next = data
                        .get("next_cursor")
                        .and_then(|v| v.as_str())
                        .map(str::trim)
                        .filter(|s| !s.is_empty())
                        .map(ToOwned::to_owned);

                    match next {
                        Some(c) => {
                            if !seen_cursors.insert(c.clone()) {
                                return Err(AppError::validation(
                                    "Scoopy pagination repeated cursor; aborting to preserve data integrity",
                                ));
                            }
                            cursor = Some(c);
                        }
                        None => break,
                    }
                }
            }
        }

        if stock_etag.is_none()
            && let Ok(JsonGetOutcome::Ok { headers, .. }) =
                get_json(transport, ctx, "/catalog/stock", &[], None).await
        {
            extra_calls += 1;
            stock_etag = headers.etag;
        }

        let raw_payload_json = if page_payloads.len() == 1 {
            page_payloads.remove(0)
        } else {
            json!({
                "pages": page_payloads
                    .iter()
                    .filter_map(|p| serde_json::from_str::<Value>(p).ok())
                    .collect::<Vec<_>>()
            })
            .to_string()
        };

        Ok(SupplierFetchOutcome::Catalog(SupplierCatalogFetch {
            balance,
            balance_error,
            offers: all_offers,
            etag: stock_etag.or(last_etag),
            not_modified: false,
            prices_updated_at: None,
            rate_limit,
            raw_payload_json,
            pages_fetched: pages_fetched + extra_calls,
            metadata_json: None,
        }))
    }
}

fn parse_scoopy_me(json: &Value) -> Option<SupplierBalanceSnapshot> {
    let data = json.get("data").unwrap_or(json);
    let amount = data
        .get("balance_vnd")
        .and_then(decimal_string_from_value)?;
    let currency = normalize_currency_code(data.get("currency").and_then(|v| v.as_str()), "VND");
    let tier = data
        .get("tier")
        .and_then(|v| v.as_str())
        .map(ToOwned::to_owned);
    let identifier = data
        .get("telegram_id")
        .and_then(|v| v.as_str())
        .map(ToOwned::to_owned);
    Some(SupplierBalanceSnapshot {
        amount,
        currency,
        reserved_amount: None,
        account_identifier: identifier,
        tier,
    })
}

fn normalize_scoopy_product(raw: &Value) -> Result<NormalizedSupplierOffer> {
    let id = raw
        .get("id")
        .and_then(|v| match v {
            Value::String(s) => Some(s.trim().to_owned()),
            Value::Number(n) => Some(n.to_string()),
            _ => None,
        })
        .filter(|s| !s.is_empty())
        .ok_or_else(|| AppError::validation("Scoopy product missing id"))?;

    let name = raw
        .get("name")
        .and_then(|v| v.as_str())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .ok_or_else(|| AppError::validation(format!("Scoopy product {id} missing name")))?
        .to_owned();

    let description = raw
        .get("description")
        .and_then(|v| v.as_str())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(ToOwned::to_owned);

    let category_hint = raw
        .get("group")
        .and_then(|v| v.as_str())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(ToOwned::to_owned);

    let wholesale_cost = raw
        .get("price_vnd")
        .and_then(decimal_string_from_value)
        .ok_or_else(|| AppError::validation(format!("Scoopy product {id} missing price_vnd")))?;

    let reference_retail_price = raw
        .get("retail_price_vnd")
        .and_then(decimal_string_from_value);
    let currency = normalize_currency_code(raw.get("currency").and_then(|v| v.as_str()), "VND");

    let stock_qty = raw
        .get("stock")
        .and_then(|v| v.as_i64())
        .and_then(|n| i32::try_from(n.max(0)).ok())
        .unwrap_or(0);
    let stock_status = raw
        .get("stock_status")
        .and_then(|v| v.as_str())
        .map(str::trim);
    let is_available = stock_qty > 0 && !matches!(stock_status, Some("sold_out" | "updating"));

    let delivery_mode = raw
        .get("delivery_mode")
        .and_then(|v| v.as_str())
        .map(str::trim);
    let activation_mode = match delivery_mode {
        Some("stock") => ActivationMode::InstantCode,
        Some("source_api") => ActivationMode::Account,
        Some("email_service") => ActivationMode::EmailService,
        Some("account_upgrade") => ActivationMode::AccountUpgrade,
        Some("code_service") => ActivationMode::TokenTopup,
        _ => ActivationMode::Unspecified,
    };

    let warranty = raw.get("warranty").and_then(|w| w.as_object());
    let warranty_kind = warranty
        .and_then(|w| w.get("mode"))
        .and_then(|v| v.as_str())
        .map(ToOwned::to_owned);
    let report_minutes = warranty
        .and_then(|w| w.get("report_minutes"))
        .and_then(|v| v.as_i64())
        .filter(|m| *m > 0);
    let term_minutes = warranty
        .and_then(|w| w.get("term_minutes"))
        .and_then(|v| v.as_i64())
        .filter(|m| *m > 0);
    // Preserve exact full warranty days only when explicitly an exact multiple of 24h; never guess.
    let warranty_days = term_minutes.and_then(|mins| {
        if mins % 1440 == 0 {
            i32::try_from(mins / 1440).ok()
        } else {
            None
        }
    });
    let warranty_summary = warranty
        .and_then(|w| w.get("summary"))
        .and_then(|v| v.as_str())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(ToOwned::to_owned)
        .or_else(|| {
            warranty.map(|_| {
                let mut parts = Vec::new();
                if let Some(ref k) = warranty_kind {
                    parts.push(k.clone());
                }
                if let Some(d) = warranty_days {
                    parts.push(format!("{d}d term"));
                } else if let Some(tm) = term_minutes {
                    parts.push(format!("{tm}m term"));
                }
                if let Some(rm) = report_minutes {
                    parts.push(format!("{rm}m initial report"));
                }
                parts.join(" · ")
            })
            .filter(|s| !s.is_empty())
        });

    let max_quantity = raw
        .get("max_quantity")
        .and_then(|v| v.as_i64())
        .and_then(|n| i32::try_from(n).ok())
        .filter(|n| *n >= 1);

    let requirements_json = if raw.get("requires_customer_input").and_then(|v| v.as_bool())
        == Some(true)
        || raw.get("input_fields").is_some()
        || raw.get("input_schema").is_some()
    {
        Some(
            json!({
                "requires_customer_input": raw.get("requires_customer_input"),
                "input_fields": raw.get("input_fields"),
                "input_schema": raw.get("input_schema"),
                "delivery_hint": raw.get("delivery_hint"),
            })
            .to_string(),
        )
    } else {
        None
    };

    let product_classification = classify_product_kind(
        delivery_mode == Some("code_service"),
        delivery_mode,
        &name,
        description.as_deref(),
        category_hint.as_deref(),
    );

    Ok(NormalizedSupplierOffer {
        external_product_id: id,
        name,
        description,
        category_hint,
        product_classification,
        wholesale_cost,
        wholesale_currency: currency,
        reference_retail_price,
        stock_kind: StockKind::Finite,
        stock_quantity: Some(stock_qty),
        duration_value: None,
        duration_unit: None,
        warranty_kind,
        warranty_days,
        warranty_summary,
        activation_mode,
        delivery_mode: delivery_mode.map(ToOwned::to_owned),
        min_quantity: 1,
        max_quantity,
        price_per: 1,
        promotions_json: None,
        requirements_json,
        raw_metadata_json: Some(raw.to_string()),
        is_available,
        is_excluded: false,
        exclusion_reason: None,
    })
}
