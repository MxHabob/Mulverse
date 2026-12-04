use std::str::FromStr;

use rust_decimal::Decimal;
use serde_json::Value;

use crate::domain::commerce::{DurationUnit, OfferClassification};

/// Extracts a non-negative canonical decimal string from a JSON number or numeric string
/// without floating-point representation drift when stored as text or decimal.
pub fn decimal_string_from_value(val: &Value) -> Option<String> {
    match val {
        Value::String(s) => {
            let trimmed = s.trim();
            if trimmed.is_empty() {
                return None;
            }
            let d = Decimal::from_str(trimmed).ok()?;
            if d.is_sign_negative() {
                return None;
            }
            Some(d.normalize().to_string())
        }
        Value::Number(num) => {
            let raw = num.to_string();
            let d = Decimal::from_str(&raw)
                .ok()
                .or_else(|| Decimal::from_scientific(&raw).ok())?;
            if d.is_sign_negative() {
                return None;
            }
            Some(d.normalize().to_string())
        }
        _ => None,
    }
}

/// Extracts a clean UTF-8 string from either a JSON string or bilingual `{ en, ar }` object.
pub fn extract_localized_text(val: Option<&Value>) -> Option<String> {
    let val = val?;
    match val {
        Value::String(s) => {
            let t = s.trim();
            if t.is_empty() {
                None
            } else {
                Some(t.to_owned())
            }
        }
        Value::Object(map) => {
            let en = map
                .get("en")
                .and_then(|v| v.as_str())
                .map(str::trim)
                .filter(|s| !s.is_empty());
            let ar = map
                .get("ar")
                .and_then(|v| v.as_str())
                .map(str::trim)
                .filter(|s| !s.is_empty());
            en.or(ar).map(ToOwned::to_owned)
        }
        _ => None,
    }
}

pub fn normalize_currency_code(raw: Option<&str>, fallback: &str) -> String {
    let candidate = raw.unwrap_or(fallback).trim().to_ascii_uppercase();
    if (3..=6).contains(&candidate.len()) && candidate.chars().all(|c| c.is_ascii_alphabetic()) {
        candidate
    } else {
        fallback.trim().to_ascii_uppercase()
    }
}

/// Extracts explicit structured duration (never guesses or fabricates missing durations).
pub fn duration_from_value(val: Option<&Value>) -> (Option<i32>, Option<DurationUnit>) {
    let Some(val) = val else {
        return (None, None);
    };
    if val.is_null() {
        return (None, None);
    }
    if let Some(obj) = val.as_object() {
        let count = obj
            .get("value")
            .and_then(|v| v.as_i64())
            .and_then(|n| i32::try_from(n).ok())
            .filter(|n| *n > 0);
        let unit = obj
            .get("unit")
            .and_then(|v| v.as_str())
            .and_then(DurationUnit::from_str);
        return match (count, unit) {
            (Some(c), Some(u)) => (Some(c), Some(u)),
            _ => (None, None),
        };
    }
    (None, None)
}

/// Classifies digital products cleanly between intermediate API proxy/token services,
/// official credits, and regular digital packages without inventing undocumented facts.
pub fn classify_product_kind(
    explicit_proxy_service: bool,
    delivery_mode: Option<&str>,
    name: &str,
    description: Option<&str>,
    category_hint: Option<&str>,
) -> OfferClassification {
    if explicit_proxy_service || matches!(delivery_mode, Some("code_service" | "token_topup")) {
        return OfferClassification::ApiProxyService;
    }

    let haystack = format!(
        "{} {} {}",
        name.to_ascii_lowercase(),
        description.unwrap_or_default().to_ascii_lowercase(),
        category_hint.unwrap_or_default().to_ascii_lowercase()
    );

    // Distinguish intermediate API relay / token top-up offerings from official credits/cards.
    if haystack.contains("muse_buff")
        || haystack.contains("muse ai token")
        || haystack.contains("api proxy")
        || haystack.contains("proxy api")
        || haystack.contains("api key relay")
    {
        return OfferClassification::ApiProxyService;
    }

    if haystack.contains("gift card")
        || haystack.contains("wallet code")
        || haystack.contains("top-up voucher")
        || haystack.contains("official credit")
        || matches!(
            category_hint.map(str::to_ascii_lowercase).as_deref(),
            Some("voucher")
        )
    {
        return OfferClassification::OfficialCredit;
    }

    OfferClassification::StandardDigital
}
