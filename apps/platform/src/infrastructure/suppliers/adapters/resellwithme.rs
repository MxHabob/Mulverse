use std::collections::{HashMap, HashSet};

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
    JsonGetOutcome, MAX_PAGINATION_PAGES, SupplierAdapter, SupplierFetchOutcome,
    combine_page_payloads, get_json, is_fatal_auth_or_security_error,
};

pub struct ResellWithMeAdapter;

#[async_trait::async_trait]
impl SupplierAdapter for ResellWithMeAdapter {
    fn kind(&self) -> SupplierKind {
        SupplierKind::ResellWithMe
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
                balance = parse_rwm_me(&json);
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

        // Best-effort category name lookup via documented GET /categories.
        let mut category_names = HashMap::new();
        let mut pages_fetched = 0usize;
        if let Ok(JsonGetOutcome::Ok { json, .. }) =
            get_json(transport, ctx, "/categories", &[], None).await
        {
            pages_fetched += 1;
            if let Some(cats) = json.get("data").and_then(|v| v.as_array()) {
                for cat in cats {
                    if let (Some(slug), Some(name)) = (
                        cat.get("slug").and_then(|v| v.as_str()),
                        cat.get("name").and_then(|v| v.as_str()),
                    ) {
                        category_names.insert(slug.trim().to_owned(), name.trim().to_owned());
                    }
                }
            }
        }

        let mut all_offers = Vec::new();
        let mut page_payloads = Vec::new();
        let mut seen_cursors = HashSet::new();
        let mut cursor: Option<String> = None;
        let mut prod_pages = 0usize;
        let mut last_rate_limit = Default::default();
        let mut last_etag = None;

        loop {
            prod_pages += 1;
            if prod_pages > MAX_PAGINATION_PAGES {
                return Err(AppError::validation(
                    "ResellWithMe pagination exceeded safety limit",
                ));
            }

            let mut query: Vec<(&str, &str)> = vec![("include", "description"), ("limit", "500")];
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

                    let items = json.get("data").and_then(|v| v.as_array()).ok_or_else(|| {
                        AppError::validation("ResellWithMe /products response missing data array")
                    })?;

                    for raw in items {
                        all_offers.push(normalize_rwm_product(raw, &category_names)?);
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
                                    "ResellWithMe pagination repeated cursor; aborting",
                                ));
                            }
                            cursor = Some(c);
                        }
                        None => break,
                    }
                }
            }
        }

        pages_fetched += prod_pages;

        Ok(SupplierFetchOutcome::Catalog(SupplierCatalogFetch {
            balance,
            balance_error,
            offers: all_offers,
            etag: last_etag,
            not_modified: false,
            prices_updated_at: None,
            rate_limit: last_rate_limit,
            raw_payload_json: combine_page_payloads(page_payloads),
            pages_fetched,
            metadata_json: None,
        }))
    }
}

fn parse_rwm_me(json: &Value) -> Option<SupplierBalanceSnapshot> {
    let amount = json.get("balance").and_then(decimal_string_from_value)?;
    let identifier = json
        .get("account_id")
        .and_then(|v| v.as_str())
        .map(ToOwned::to_owned);
    let tier = json
        .get("tier")
        .and_then(|v| v.as_str())
        .map(ToOwned::to_owned);
    Some(SupplierBalanceSnapshot {
        amount,
        currency: "USD".to_owned(),
        reserved_amount: None,
        account_identifier: identifier,
        tier,
    })
}

fn normalize_rwm_product(
    raw: &Value,
    category_names: &HashMap<String, String>,
) -> Result<NormalizedSupplierOffer> {
    let id = raw
        .get("id")
        .and_then(|v| match v {
            Value::Number(n) => Some(n.to_string()),
            Value::String(s) => Some(s.trim().to_owned()),
            _ => None,
        })
        .filter(|s| !s.is_empty())
        .ok_or_else(|| AppError::validation("ResellWithMe product missing id"))?;

    let name = raw
        .get("name")
        .and_then(|v| v.as_str())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .ok_or_else(|| AppError::validation(format!("ResellWithMe product {id} missing name")))?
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
        .ok_or_else(|| AppError::validation(format!("ResellWithMe product {id} missing price")))?;

    let category_slug = raw
        .get("category")
        .and_then(|v| v.as_str())
        .map(str::trim)
        .filter(|s| !s.is_empty());
    let category_hint = category_slug
        .and_then(|slug| category_names.get(slug).cloned())
        .or_else(|| category_slug.map(ToOwned::to_owned));

    let product_type = raw.get("type").and_then(|v| v.as_str()).map(str::trim);

    let (stock_kind, stock_quantity, is_available) = match raw.get("stock") {
        Some(Value::Null) => {
            let max_qty = raw.get("max_qty").and_then(|v| v.as_i64()).unwrap_or(1);
            (StockKind::Unlimited, None, max_qty > 0)
        }
        Some(Value::Number(n)) => {
            let qty = n
                .as_i64()
                .and_then(|q| i32::try_from(q.max(0)).ok())
                .unwrap_or(0);
            (StockKind::Finite, Some(qty), qty > 0)
        }
        _ => (StockKind::OnDemand, None, false),
    };

    let min_quantity = raw
        .get("min_qty")
        .and_then(|v| v.as_i64())
        .and_then(|n| i32::try_from(n).ok())
        .filter(|n| *n >= 1)
        .unwrap_or(1);
    let max_quantity = raw
        .get("max_qty")
        .and_then(|v| v.as_i64())
        .and_then(|n| i32::try_from(n).ok())
        .filter(|n| *n >= 1);

    let delivery_type = raw
        .get("delivery")
        .and_then(|d| d.get("type"))
        .and_then(|v| v.as_str())
        .map(str::trim);
    let activation_mode = match (product_type, delivery_type) {
        (Some("voucher"), _) => ActivationMode::LicenseKey,
        (_, Some("instant")) => ActivationMode::InstantCode,
        (_, Some("standard")) => ActivationMode::Manual,
        _ => ActivationMode::Unspecified,
    };

    let requirements_json = raw
        .get("fields")
        .filter(|v| v.is_array() && !v.as_array().is_some_and(Vec::is_empty))
        .map(|f| json!({ "fields": f, "quantity_unit": raw.get("quantity_unit") }).to_string());

    let product_classification = classify_product_kind(
        false,
        delivery_type,
        &name,
        description.as_deref(),
        product_type.or(category_hint.as_deref()),
    );

    Ok(NormalizedSupplierOffer {
        external_product_id: id,
        name,
        description,
        category_hint,
        product_classification,
        wholesale_cost,
        wholesale_currency: "USD".to_owned(),
        reference_retail_price: None,
        stock_kind,
        stock_quantity,
        duration_value: None,
        duration_unit: None,
        warranty_kind: None,
        warranty_days: None,
        warranty_summary: None,
        activation_mode,
        delivery_mode: delivery_type.map(ToOwned::to_owned),
        min_quantity,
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
