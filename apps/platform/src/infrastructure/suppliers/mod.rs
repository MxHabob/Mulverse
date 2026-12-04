pub mod adapters;
pub mod normalize;
pub mod transport;

use chrono::{DateTime, Utc};
use serde_json::Value;

use crate::domain::commerce::{SupplierCatalogFetch, SupplierKind, SupplierRateLimitInfo};
use crate::error::{AppError, Result};
use crate::infrastructure::suppliers::transport::{
    SupplierGetOutcome, SupplierHttpHeaders, SupplierHttpTransport, SupplierRequestContext,
};

pub const MAX_PAGINATION_PAGES: usize = 100;

#[derive(Debug, Clone)]
pub enum SupplierFetchOutcome {
    Catalog(SupplierCatalogFetch),
    RateLimited {
        retry_at: DateTime<Utc>,
        message: String,
        latency_ms: i32,
        rate_limit: SupplierRateLimitInfo,
    },
}

#[async_trait::async_trait]
pub trait SupplierAdapter: Send + Sync {
    fn kind(&self) -> SupplierKind;

    async fn fetch_catalog(
        &self,
        transport: &SupplierHttpTransport,
        ctx: &SupplierRequestContext<'_>,
        previous_etag: Option<&str>,
    ) -> Result<SupplierFetchOutcome>;
}

pub enum JsonGetOutcome {
    Ok {
        json: Value,
        raw_text: String,
        headers: SupplierHttpHeaders,
        latency_ms: i32,
    },
    NotModified {
        headers: SupplierHttpHeaders,
        latency_ms: i32,
    },
    RateLimited {
        retry_at: DateTime<Utc>,
        message: String,
        latency_ms: i32,
        rate_limit: SupplierRateLimitInfo,
    },
}

pub async fn get_json(
    transport: &SupplierHttpTransport,
    ctx: &SupplierRequestContext<'_>,
    relative_path: &str,
    query: &[(&str, &str)],
    if_none_match: Option<&str>,
) -> Result<JsonGetOutcome> {
    match transport
        .get(ctx, relative_path, query, if_none_match)
        .await?
    {
        SupplierGetOutcome::NotModified {
            headers,
            latency_ms,
        } => Ok(JsonGetOutcome::NotModified {
            headers,
            latency_ms,
        }),
        SupplierGetOutcome::RateLimited {
            retry_at,
            headers,
            message,
            latency_ms,
            ..
        } => Ok(JsonGetOutcome::RateLimited {
            retry_at,
            message,
            latency_ms,
            rate_limit: headers.rate_limit,
        }),
        SupplierGetOutcome::Ok {
            body,
            headers,
            latency_ms,
            ..
        } => {
            let raw_text = String::from_utf8(body).map_err(|_| {
                AppError::validation(format!(
                    "{} {} returned non-UTF-8 response",
                    ctx.supplier_kind.as_str(),
                    relative_path
                ))
            })?;
            let json: Value = serde_json::from_str(&raw_text).map_err(|_| {
                AppError::validation(format!(
                    "{} {} returned invalid JSON payload",
                    ctx.supplier_kind.as_str(),
                    relative_path
                ))
            })?;

            if json.get("success").and_then(|v| v.as_bool()) == Some(false) {
                let err_msg = json
                    .get("message")
                    .or_else(|| json.get("error"))
                    .and_then(|v| v.as_str())
                    .unwrap_or("supplier returned success=false");
                return Err(AppError::validation(format!(
                    "{} {} rejected request: {}",
                    ctx.supplier_kind.as_str(),
                    relative_path,
                    err_msg
                )));
            }

            Ok(JsonGetOutcome::Ok {
                json,
                raw_text,
                headers,
                latency_ms,
            })
        }
    }
}

/// Combines raw JSON page strings cleanly into a single archival payload without double-encoding valid JSON.
pub fn combine_page_payloads(mut pages: Vec<String>) -> String {
    if pages.len() == 1 {
        return pages.remove(0);
    }
    let parsed_pages: Vec<Value> = pages
        .into_iter()
        .filter_map(|p| serde_json::from_str::<Value>(&p).ok())
        .collect();
    serde_json::json!({ "pages": parsed_pages }).to_string()
}

/// Checks whether a transport/HTTP error reflects invalid/denied credentials or an HTTP 429 condition
/// where continuing to secondary endpoints would trigger abuse strike escalation.
pub fn is_fatal_auth_or_security_error(err: &AppError) -> bool {
    let msg = err.to_string();
    matches!(err, AppError::Forbidden { .. })
        || msg.contains("Authentication failed")
        || msg.contains("HTTP 401")
        || msg.contains("HTTP 403")
        || msg.contains("redirect")
}

/// Registry resolving each supported `SupplierKind` to its documented read-only adapter.
pub struct SupplierAdapterRegistry {
    adapters: Vec<Box<dyn SupplierAdapter>>,
}

impl Default for SupplierAdapterRegistry {
    fn default() -> Self {
        Self::new()
    }
}

impl SupplierAdapterRegistry {
    pub fn new() -> Self {
        Self {
            adapters: adapters::all_adapters(),
        }
    }

    pub fn get(&self, kind: SupplierKind) -> Option<&dyn SupplierAdapter> {
        self.adapters
            .iter()
            .find(|adapter| adapter.kind() == kind)
            .map(|adapter| adapter.as_ref())
    }
}
