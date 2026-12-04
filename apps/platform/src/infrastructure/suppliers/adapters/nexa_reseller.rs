use serde_json::{Value, json};

use crate::domain::commerce::{
    ActivationMode, NormalizedSupplierOffer, OfferClassification, StockKind,
    SupplierBalanceSnapshot, SupplierCatalogFetch, SupplierKind,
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

/// Parameterized adapter shared by Sajid Official & P-AI World (`Reseller API v1.0.0`).
pub struct NexaResellerAdapter {
    kind: SupplierKind,
}

impl NexaResellerAdapter {
    pub fn new(kind: SupplierKind) -> Self {
        Self { kind }
    }
}

#[async_trait::async_trait]
impl SupplierAdapter for NexaResellerAdapter {
    fn kind(&self) -> SupplierKind {
        self.kind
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

        match get_json(transport, ctx, "/api/v1/me", &[], None).await {
            Ok(JsonGetOutcome::Ok { json, headers, .. }) => {
                rate_limit = headers.rate_limit;
                balance = parse_nexa_me(&json);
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

        let products_res = get_json(transport, ctx, "/api/v1/products", &[], None).await?;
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

        let catalog_currency =
            normalize_currency_code(json.get("currency").and_then(|v| v.as_str()), "USD");
        let rate_note = json
            .get("rate")
            .and_then(|v| v.as_str())
            .map(ToOwned::to_owned);

        let products = json
            .get("products")
            .and_then(|v| v.as_array())
            .ok_or_else(|| {
                AppError::validation(format!(
                    "{} /api/v1/products response missing products array",
                    self.kind.as_str()
                ))
            })?;

        let mut offers = Vec::with_capacity(products.len());
        for raw in products {
            offers.push(normalize_nexa_product(self.kind, raw, &catalog_currency)?);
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
                    "rate": rate_note,
                    "currency": catalog_currency,
                })
                .to_string(),
            ),
        }))
    }
}

fn parse_nexa_me(json: &Value) -> Option<SupplierBalanceSnapshot> {
    let amount = json.get("balance").and_then(decimal_string_from_value)?;
    let currency = normalize_currency_code(json.get("currency").and_then(|v| v.as_str()), "USD");
    let identifier = json
        .get("name")
        .and_then(|v| v.as_str())
        .map(ToOwned::to_owned);
    let tier = json
        .get("mode")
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

fn normalize_nexa_product(
    kind: SupplierKind,
    raw: &Value,
    fallback_currency: &str,
) -> Result<NormalizedSupplierOffer> {
    let service_id = raw
        .get("service_id")
        .and_then(|v| match v {
            Value::String(s) => Some(s.trim().to_owned()),
            Value::Number(n) => Some(n.to_string()),
            _ => None,
        })
        .filter(|s| !s.is_empty())
        .ok_or_else(|| {
            AppError::validation(format!("{} product missing service_id", kind.as_str()))
        })?;

    let name = raw
        .get("name")
        .and_then(|v| v.as_str())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .ok_or_else(|| {
            AppError::validation(format!(
                "{} product {service_id} missing name",
                kind.as_str()
            ))
        })?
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
        .ok_or_else(|| {
            AppError::validation(format!(
                "{} product {service_id} missing valid unit_price",
                kind.as_str()
            ))
        })?;

    let input_type = raw
        .get("input_type")
        .and_then(|v| v.as_str())
        .map(str::trim);
    let is_link_boost = input_type == Some("link");

    let stock_qty = raw
        .get("stock")
        .and_then(|v| v.as_i64())
        .and_then(|n| i32::try_from(n.max(0)).ok());
    let (stock_kind, stock_quantity, is_available) = match stock_qty {
        Some(qty) => (StockKind::Finite, Some(qty), qty > 0 && !is_link_boost),
        None => (StockKind::OnDemand, None, !is_link_boost),
    };

    let price_per = raw
        .get("price_per")
        .and_then(|v| v.as_i64())
        .and_then(|n| i32::try_from(n).ok())
        .filter(|n| *n >= 1)
        .unwrap_or(1);

    let min_quantity = raw
        .get("min_quantity")
        .and_then(|v| v.as_i64())
        .and_then(|n| i32::try_from(n).ok())
        .filter(|n| *n >= 1)
        .unwrap_or(1);

    let max_quantity = raw
        .get("max_quantity")
        .and_then(|v| v.as_i64())
        .and_then(|n| i32::try_from(n).ok())
        .filter(|n| *n >= min_quantity);

    let activation_mode = match input_type {
        Some("accounts") => ActivationMode::AccountUpgrade,
        Some("quantity") => ActivationMode::InstantCode,
        Some("link") => ActivationMode::Manual,
        _ => ActivationMode::Unspecified,
    };

    let promotions_json = {
        let tiers = raw.get("pricing_tiers").and_then(|v| v.as_array());
        let bulk = raw.get("bulk_discounts").and_then(|v| v.as_array());
        if tiers.is_some_and(|t| !t.is_empty()) || bulk.is_some_and(|b| !b.is_empty()) {
            Some(
                json!({
                    "pricing_tiers": raw.get("pricing_tiers"),
                    "bulk_discounts": raw.get("bulk_discounts"),
                    "custom_pricing": raw.get("custom_pricing"),
                })
                .to_string(),
            )
        } else {
            None
        }
    };

    let requirements_json = raw
        .get("input_hint")
        .and_then(|v| v.as_str())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(|hint| {
            json!({
                "input_type": input_type,
                "input_hint": hint,
            })
            .to_string()
        });

    let (product_classification, is_excluded, exclusion_reason) = if is_link_boost {
        (
            OfferClassification::ExcludedSocialBoost,
            true,
            Some("social_media_boost_input_type_link".to_owned()),
        )
    } else {
        (
            classify_product_kind(false, input_type, &name, description.as_deref(), None),
            false,
            None,
        )
    };

    Ok(NormalizedSupplierOffer {
        external_product_id: service_id,
        name,
        description,
        category_hint: input_type.map(ToOwned::to_owned),
        product_classification,
        wholesale_cost,
        wholesale_currency: fallback_currency.to_owned(),
        reference_retail_price: None,
        stock_kind,
        stock_quantity,
        duration_value: None,
        duration_unit: None,
        warranty_kind: None,
        warranty_days: None,
        warranty_summary: None,
        activation_mode,
        delivery_mode: input_type.map(ToOwned::to_owned),
        min_quantity,
        max_quantity,
        price_per,
        promotions_json,
        requirements_json,
        raw_metadata_json: Some(raw.to_string()),
        is_available,
        is_excluded,
        exclusion_reason,
    })
}
