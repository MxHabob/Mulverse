use serde_json::{Value, json};

use crate::domain::commerce::{
    ActivationMode, NormalizedSupplierOffer, StockKind, SupplierBalanceSnapshot,
    SupplierCatalogFetch, SupplierKind,
};
use crate::error::{AppError, Result};
use crate::infrastructure::suppliers::normalize::{
    classify_product_kind, decimal_string_from_value, duration_from_value, extract_localized_text,
    normalize_currency_code,
};
use crate::infrastructure::suppliers::transport::{SupplierHttpTransport, SupplierRequestContext};
use crate::infrastructure::suppliers::{
    JsonGetOutcome, SupplierAdapter, SupplierFetchOutcome, get_json,
    is_fatal_auth_or_security_error,
};

pub struct CanbosoAdapter;

#[async_trait::async_trait]
impl SupplierAdapter for CanbosoAdapter {
    fn kind(&self) -> SupplierKind {
        SupplierKind::Canboso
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

        match get_json(transport, ctx, "/api/v2/telegram-buyer/balance", &[], None).await {
            Ok(JsonGetOutcome::Ok { json, headers, .. }) => {
                rate_limit = headers.rate_limit;
                balance = parse_canboso_balance(&json);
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

        let products_res =
            get_json(transport, ctx, "/api/v2/telegram-buyer/products", &[], None).await?;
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

        let wallet_currency = json
            .get("walletCurrency")
            .and_then(|v| v.as_str())
            .map(|s| normalize_currency_code(Some(s), "USD"))
            .or_else(|| balance.as_ref().map(|b| b.currency.clone()))
            .unwrap_or_else(|| "VND".to_owned());

        let lang = json
            .get("lang")
            .and_then(|v| v.as_str())
            .map(ToOwned::to_owned);

        let items = extract_canboso_items(&json).ok_or_else(|| {
            AppError::validation("Canboso /products response missing products array")
        })?;

        let mut offers = Vec::with_capacity(items.len());
        for raw in items {
            offers.push(normalize_canboso_product(raw, &wallet_currency)?);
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
            pages_fetched: 1,
            metadata_json: Some(
                json!({
                    "wallet_currency": wallet_currency,
                    "lang": lang,
                })
                .to_string(),
            ),
        }))
    }
}

fn parse_canboso_balance(json: &Value) -> Option<SupplierBalanceSnapshot> {
    let amount = json.get("balance").and_then(decimal_string_from_value)?;
    let currency = normalize_currency_code(json.get("currency").and_then(|v| v.as_str()), "VND");
    Some(SupplierBalanceSnapshot {
        amount,
        currency,
        reserved_amount: None,
        account_identifier: json
            .get("lang")
            .and_then(|v| v.as_str())
            .map(|l| format!("lang:{l}")),
        tier: None,
    })
}

fn extract_canboso_items(payload: &Value) -> Option<&Vec<Value>> {
    if let Some(arr) = payload.as_array() {
        return Some(arr);
    }
    if let Some(arr) = payload.get("products").and_then(|v| v.as_array()) {
        return Some(arr);
    }
    if let Some(arr) = payload.get("items").and_then(|v| v.as_array()) {
        return Some(arr);
    }
    if let Some(data) = payload.get("data") {
        if let Some(arr) = data.as_array() {
            return Some(arr);
        }
        if let Some(arr) = data.get("products").and_then(|v| v.as_array()) {
            return Some(arr);
        }
        if let Some(arr) = data.get("items").and_then(|v| v.as_array()) {
            return Some(arr);
        }
    }
    None
}

fn normalize_canboso_product(
    raw: &Value,
    fallback_currency: &str,
) -> Result<NormalizedSupplierOffer> {
    let external_id = raw
        .get("productId")
        .or_else(|| raw.get("id"))
        .or_else(|| raw.get("_id"))
        .or_else(|| raw.get("sku"))
        .and_then(|v| match v {
            Value::String(s) => Some(s.trim().to_owned()),
            Value::Number(n) => Some(n.to_string()),
            _ => None,
        })
        .filter(|s| !s.is_empty())
        .ok_or_else(|| AppError::validation("Canboso product missing productId"))?;

    let name =
        extract_localized_text(raw.get("name").or_else(|| raw.get("title"))).ok_or_else(|| {
            AppError::validation(format!("Canboso product {external_id} missing name"))
        })?;

    let description = extract_localized_text(raw.get("description"));

    let (wholesale_cost, wholesale_currency) = if let Some(price_obj) =
        raw.get("price").and_then(|v| v.as_object())
    {
        let cost = price_obj
            .get("amount")
            .and_then(decimal_string_from_value)
            .ok_or_else(|| {
                AppError::validation(format!(
                    "Canboso product {external_id} missing price.amount"
                ))
            })?;
        let cur = normalize_currency_code(
            price_obj.get("currency").and_then(|v| v.as_str()),
            fallback_currency,
        );
        (cost, cur)
    } else {
        let cost = raw
            .get("price")
            .or_else(|| raw.get("cost"))
            .or_else(|| raw.get("amount"))
            .and_then(decimal_string_from_value)
            .ok_or_else(|| {
                AppError::validation(format!("Canboso product {external_id} missing valid price"))
            })?;
        let cur = normalize_currency_code(
            raw.get("currency").and_then(|v| v.as_str()),
            fallback_currency,
        );
        (cost, cur)
    };

    let (stock_kind, stock_quantity, is_available) =
        if let Some(avail) = raw.get("availability").and_then(|v| v.as_object()) {
            if let Some(count) = avail.get("available").and_then(|v| v.as_i64()) {
                let qty = i32::try_from(count.max(0)).unwrap_or(i32::MAX);
                (StockKind::Finite, Some(qty), qty > 0)
            } else {
                // Null availability.available on slot / upgrade products denotes non-counted on-demand supply.
                (StockKind::OnDemand, None, true)
            }
        } else if let Some(in_stock) = raw.get("inStock").and_then(|v| v.as_bool()) {
            (StockKind::OnDemand, None, in_stock)
        } else {
            (StockKind::OnDemand, None, true)
        };

    let product_type = raw
        .get("productType")
        .and_then(|v| v.as_str())
        .map(str::trim);
    let activation_mode = match product_type {
        Some("slot") => ActivationMode::Slot,
        Some("upgrade_account") => ActivationMode::AccountUpgrade,
        Some("account") => ActivationMode::Account,
        _ => ActivationMode::Unspecified,
    };

    let reqs = raw.get("purchaseRequirements");
    let min_quantity = reqs
        .and_then(|r| r.get("quantityFixed"))
        .and_then(|v| v.as_i64())
        .and_then(|n| i32::try_from(n).ok())
        .filter(|n| *n >= 1)
        .unwrap_or(1);
    let max_quantity = reqs
        .and_then(|r| r.get("quantityFixed"))
        .and_then(|v| v.as_i64())
        .and_then(|n| i32::try_from(n).ok())
        .filter(|n| *n >= min_quantity);

    let (duration_value, duration_unit) = duration_from_value(raw.get("duration"));
    let warranty_summary = raw
        .get("warranty")
        .and_then(|v| v.as_str())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(ToOwned::to_owned);

    let promotions_json = raw
        .get("promotions")
        .filter(|v| v.is_array() && !v.as_array().is_some_and(Vec::is_empty))
        .map(|v| v.to_string());
    let requirements_json = reqs
        .filter(|v| v.is_object() && !v.as_object().is_some_and(|m| m.is_empty()))
        .map(|v| v.to_string());

    let category_hint = raw
        .get("category")
        .and_then(|v| {
            v.as_str().map(ToOwned::to_owned).or_else(|| {
                v.get("name")
                    .and_then(|n| n.as_str())
                    .map(ToOwned::to_owned)
            })
        })
        .or_else(|| product_type.map(ToOwned::to_owned));

    let product_classification = classify_product_kind(
        false,
        product_type,
        &name,
        description.as_deref(),
        category_hint.as_deref(),
    );

    Ok(NormalizedSupplierOffer {
        external_product_id: external_id,
        name,
        description,
        category_hint,
        product_classification,
        wholesale_cost,
        wholesale_currency,
        reference_retail_price: None,
        stock_kind,
        stock_quantity,
        duration_value,
        duration_unit,
        warranty_kind: warranty_summary.as_ref().map(|_| "summary".to_owned()),
        warranty_days: None,
        warranty_summary,
        activation_mode,
        delivery_mode: product_type.map(ToOwned::to_owned),
        min_quantity,
        max_quantity,
        price_per: 1,
        promotions_json,
        requirements_json,
        raw_metadata_json: Some(raw.to_string()),
        is_available,
        is_excluded: false,
        exclusion_reason: None,
    })
}
