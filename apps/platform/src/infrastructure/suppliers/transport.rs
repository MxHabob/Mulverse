use std::net::{IpAddr, Ipv4Addr, Ipv6Addr, SocketAddr};
use std::time::{Duration, Instant};

use chrono::{DateTime, Duration as ChronoDuration, Utc};
use reqwest::header::{ACCEPT, AUTHORIZATION, HeaderMap, HeaderName, HeaderValue, IF_NONE_MATCH};
use url::Url;

use crate::domain::commerce::{
    SupplierAuthMode, SupplierKind, SupplierRateLimitInfo, SupplierSecretPlaintext,
};
use crate::error::{AppError, Result};
use crate::infrastructure::security::{redact_secrets, validate_supplier_base_url};

const MAX_SUPPLIER_RESPONSE_BYTES: usize = 32 * 1024 * 1024;
const FORBIDDEN_QUERY_PARAM_NAMES: &[&str] = &[
    "key",
    "api_key",
    "apikey",
    "buyer_key",
    "reseller_key",
    "token",
    "access_token",
    "secret",
    "password",
];

#[derive(Debug, Clone)]
pub struct SupplierRequestContext<'a> {
    pub supplier_kind: SupplierKind,
    pub base_url: &'a str,
    pub auth_mode: SupplierAuthMode,
    pub secret: &'a SupplierSecretPlaintext,
    pub timeout_ms: i32,
}

#[derive(Debug, Clone)]
pub struct SupplierHttpHeaders {
    pub etag: Option<String>,
    pub retry_after_at: Option<DateTime<Utc>>,
    pub rate_limit: SupplierRateLimitInfo,
}

#[derive(Debug, Clone)]
pub enum SupplierGetOutcome {
    Ok {
        status: u16,
        body: Vec<u8>,
        headers: SupplierHttpHeaders,
        latency_ms: i32,
    },
    NotModified {
        headers: SupplierHttpHeaders,
        latency_ms: i32,
    },
    RateLimited {
        status: u16,
        retry_at: DateTime<Utc>,
        headers: SupplierHttpHeaders,
        message: String,
        latency_ms: i32,
    },
}

/// Strictly read-only HTTP transport for supplier adapters.
/// Enforces GET-only requests, per-supplier read-only endpoint allowlists,
/// header-only authentication, zero redirects, DNS/IP SSRF blocking, and response size caps.
#[derive(Debug, Clone)]
pub struct SupplierHttpTransport {
    allow_loopback_hosts: bool,
    connect_timeout: Duration,
}

impl Default for SupplierHttpTransport {
    fn default() -> Self {
        Self::new(false)
    }
}

impl SupplierHttpTransport {
    pub fn new(allow_loopback_hosts: bool) -> Self {
        Self {
            allow_loopback_hosts,
            connect_timeout: Duration::from_secs(10),
        }
    }

    pub async fn get(
        &self,
        ctx: &SupplierRequestContext<'_>,
        relative_path: &str,
        query: &[(&str, &str)],
        if_none_match: Option<&str>,
    ) -> Result<SupplierGetOutcome> {
        let target_url =
            build_safe_read_only_url(ctx.supplier_kind, ctx.base_url, relative_path, query)?;
        let (host, verified_addrs) =
            resolve_and_verify_target(&target_url, self.allow_loopback_hosts).await?;

        let timeout = Duration::from_millis((ctx.timeout_ms.clamp(500, 60_000)) as u64);
        let client = reqwest::Client::builder()
            .redirect(reqwest::redirect::Policy::none())
            .no_proxy()
            .connect_timeout(self.connect_timeout.min(timeout))
            .timeout(timeout)
            .user_agent("Mulverse-Commerce-Sync/1.0 (+read-only)")
            .resolve_to_addrs(&host, &verified_addrs)
            .build()
            .map_err(|e| {
                AppError::internal(format!("Failed to build supplier HTTP client: {e}"))
            })?;

        let headers = build_auth_headers(ctx.auth_mode, ctx.secret, if_none_match)?;
        let started = Instant::now();
        let response = client
            .get(target_url)
            .headers(headers)
            .send()
            .await
            .map_err(|err| {
                let clean = redact_secrets(&err.to_string(), &[ctx.secret.expose()]);
                AppError::internal(format!(
                    "{} HTTP request failed on {}: {clean}",
                    ctx.supplier_kind.as_str(),
                    relative_path
                ))
            })?;

        let latency_ms = started.elapsed().as_millis().min(i32::MAX as u128) as i32;
        let status = response.status();
        let parsed_headers = extract_headers(response.headers());

        // Check 304 Not Modified before 3xx redirect blocking (304 lies in 300..400).
        if status == reqwest::StatusCode::NOT_MODIFIED {
            return Ok(SupplierGetOutcome::NotModified {
                headers: parsed_headers,
                latency_ms,
            });
        }

        // Never follow redirects when sending authenticated supplier headers.
        if status.is_redirection() {
            return Err(AppError::validation(format!(
                "{} returned HTTP {} redirect on {}; redirects are blocked for credential isolation",
                ctx.supplier_kind.as_str(),
                status.as_u16(),
                relative_path
            )));
        }

        let body_bytes = read_capped_body(response, ctx.secret.expose()).await?;

        if status == reqwest::StatusCode::TOO_MANY_REQUESTS
            || status == reqwest::StatusCode::SERVICE_UNAVAILABLE
        {
            let retry_at = parsed_headers
                .retry_after_at
                .or(parsed_headers.rate_limit.reset_at)
                .unwrap_or_else(|| Utc::now() + ChronoDuration::seconds(30));
            let snippet = sanitized_error_snippet(&body_bytes, ctx.secret.expose());
            return Ok(SupplierGetOutcome::RateLimited {
                status: status.as_u16(),
                retry_at,
                headers: parsed_headers,
                message: if snippet.is_empty() {
                    format!(
                        "HTTP {} rate limit / temporary unavailability",
                        status.as_u16()
                    )
                } else {
                    format!("HTTP {}: {snippet}", status.as_u16())
                },
                latency_ms,
            });
        }

        if !status.is_success() {
            let snippet = sanitized_error_snippet(&body_bytes, ctx.secret.expose());
            let detail = match status.as_u16() {
                401 | 403 => "Authentication failed or API permission denied".to_string(),
                _ => snippet,
            };
            let suffix = if detail.is_empty() {
                String::new()
            } else {
                format!(": {detail}")
            };
            return Err(AppError::validation(format!(
                "{} {} returned HTTP {}{suffix}",
                ctx.supplier_kind.as_str(),
                relative_path,
                status.as_u16()
            )));
        }

        Ok(SupplierGetOutcome::Ok {
            status: status.as_u16(),
            body: body_bytes,
            headers: parsed_headers,
            latency_ms,
        })
    }
}

pub fn build_safe_read_only_url(
    kind: SupplierKind,
    base_url_raw: &str,
    relative_path: &str,
    query: &[(&str, &str)],
) -> Result<Url> {
    let base_normalized = validate_supplier_base_url(base_url_raw)?;
    if !kind.is_allowed_read_only_path(relative_path) {
        return Err(AppError::forbidden(format!(
            "Endpoint '{relative_path}' is not in {} read-only allowlist",
            kind.as_str()
        )));
    }

    let base = Url::parse(&base_normalized)
        .map_err(|_| AppError::validation("Invalid supplier base URL"))?;
    let combined = format!("{base_normalized}{relative_path}");
    let mut url =
        Url::parse(&combined).map_err(|_| AppError::validation("Invalid supplier endpoint URL"))?;

    if url.scheme() != base.scheme()
        || url.host_str() != base.host_str()
        || url.port_or_known_default() != base.port_or_known_default()
        || !url.username().is_empty()
        || url.password().is_some()
        || url.fragment().is_some()
    {
        return Err(AppError::validation(
            "Resolved endpoint drifted outside configured supplier origin",
        ));
    }

    if !query.is_empty() {
        let mut pairs = url.query_pairs_mut();
        for (name, val) in query {
            let clean_name = name.trim();
            if clean_name.is_empty()
                || FORBIDDEN_QUERY_PARAM_NAMES
                    .iter()
                    .any(|forbidden| clean_name.eq_ignore_ascii_case(forbidden))
            {
                return Err(AppError::forbidden(format!(
                    "Forbidden query parameter '{clean_name}': credentials must never travel in URLs"
                )));
            }
            pairs.append_pair(clean_name, val);
        }
    }

    Ok(url)
}

async fn resolve_and_verify_target(
    url: &Url,
    allow_loopback_hosts: bool,
) -> Result<(String, Vec<SocketAddr>)> {
    let host = url
        .host_str()
        .ok_or_else(|| AppError::validation("Supplier URL must specify a host"))?
        .to_string();
    let port = url
        .port_or_known_default()
        .ok_or_else(|| AppError::validation("Supplier URL must have a valid port"))?;

    let host_is_explicit_loopback = is_explicit_loopback_hostname(&host);
    if host_is_explicit_loopback && !allow_loopback_hosts {
        return Err(AppError::forbidden(
            "Loopback supplier hosts are disabled in this runtime (enable MULVERSE_COMMERCE_ALLOW_LOOPBACK_SUPPLIERS for local mock testing)",
        ));
    }

    let host_trimmed = host.trim_start_matches('[').trim_end_matches(']');
    if let Ok(ip) = host_trimmed.parse::<IpAddr>() {
        validate_resolved_ip(ip, host_is_explicit_loopback, allow_loopback_hosts)?;
        return Ok((host, vec![SocketAddr::new(ip, port)]));
    }

    let addrs: Vec<SocketAddr> = tokio::net::lookup_host((host_trimmed, port))
        .await
        .map_err(|e| AppError::internal(format!("DNS resolution failed for {host}: {e}")))?
        .collect();

    if addrs.is_empty() {
        return Err(AppError::internal(format!(
            "DNS resolution returned no addresses for {host}"
        )));
    }

    for addr in &addrs {
        validate_resolved_ip(addr.ip(), host_is_explicit_loopback, allow_loopback_hosts)?;
    }

    Ok((host, addrs))
}

fn is_explicit_loopback_hostname(host: &str) -> bool {
    matches!(
        host.to_ascii_lowercase().as_str(),
        "localhost" | "127.0.0.1" | "::1" | "[::1]"
    )
}

fn validate_resolved_ip(
    ip: IpAddr,
    host_is_explicit_loopback: bool,
    allow_loopback_hosts: bool,
) -> Result<()> {
    let check_v4 = |v4: Ipv4Addr| -> Result<()> {
        if v4.is_loopback() {
            if allow_loopback_hosts && host_is_explicit_loopback {
                return Ok(());
            }
            return Err(AppError::forbidden(
                "SSRF guard blocked loopback IP resolution",
            ));
        }
        let octets = v4.octets();
        let is_cgnat = octets[0] == 100 && (octets[1] & 0b1100_0000) == 64;
        if v4.is_private()
            || v4.is_link_local()
            || v4.is_unspecified()
            || v4.is_broadcast()
            || v4.is_multicast()
            || v4.is_documentation()
            || is_cgnat
        {
            return Err(AppError::forbidden(
                "SSRF guard blocked private, link-local, metadata, or non-routable IPv4 target",
            ));
        }
        Ok(())
    };

    match ip {
        IpAddr::V4(v4) => check_v4(v4),
        IpAddr::V6(v6) => {
            if let Some(mapped_v4) = v6.to_ipv4_mapped() {
                return check_v4(mapped_v4);
            }
            if v6.is_loopback() {
                if allow_loopback_hosts && host_is_explicit_loopback {
                    return Ok(());
                }
                return Err(AppError::forbidden(
                    "SSRF guard blocked IPv6 loopback resolution",
                ));
            }
            if is_disallowed_ipv6(&v6) {
                return Err(AppError::forbidden(
                    "SSRF guard blocked private, link-local, or non-routable IPv6 target",
                ));
            }
            Ok(())
        }
    }
}

fn is_disallowed_ipv6(v6: &Ipv6Addr) -> bool {
    let segs = v6.segments();
    let is_ula = (segs[0] & 0xfe00) == 0xfc00; // fc00::/7
    let is_link_local = (segs[0] & 0xffc0) == 0xfe80; // fe80::/10
    v6.is_unspecified() || v6.is_multicast() || is_ula || is_link_local
}

fn build_auth_headers(
    auth_mode: SupplierAuthMode,
    secret: &SupplierSecretPlaintext,
    if_none_match: Option<&str>,
) -> Result<HeaderMap> {
    let mut headers = HeaderMap::new();
    headers.insert(ACCEPT, HeaderValue::from_static("application/json"));

    let raw = secret.expose();
    match auth_mode {
        SupplierAuthMode::HeaderXBuyerKey => {
            let val = HeaderValue::from_str(raw)
                .map_err(|_| AppError::validation("Invalid characters in supplier API key"))?;
            headers.insert(HeaderName::from_static("x-buyer-key"), val);
        }
        SupplierAuthMode::HeaderXResellerKey => {
            let val = HeaderValue::from_str(raw)
                .map_err(|_| AppError::validation("Invalid characters in supplier API key"))?;
            headers.insert(HeaderName::from_static("x-reseller-key"), val);
        }
        SupplierAuthMode::HeaderXApiKey => {
            let val = HeaderValue::from_str(raw)
                .map_err(|_| AppError::validation("Invalid characters in supplier API key"))?;
            headers.insert(HeaderName::from_static("x-api-key"), val);
        }
        SupplierAuthMode::HeaderBearer | SupplierAuthMode::HeaderBearerOrXApiKey => {
            let bearer = format!("Bearer {raw}");
            let val = HeaderValue::from_str(&bearer)
                .map_err(|_| AppError::validation("Invalid characters in supplier API key"))?;
            headers.insert(AUTHORIZATION, val);
        }
    }

    if let Some(etag) = if_none_match.map(str::trim).filter(|s| !s.is_empty())
        && let Ok(val) = HeaderValue::from_str(etag)
    {
        headers.insert(IF_NONE_MATCH, val);
    }

    Ok(headers)
}

async fn read_capped_body(mut response: reqwest::Response, secret: &str) -> Result<Vec<u8>> {
    if let Some(content_len) = response.content_length()
        && content_len as usize > MAX_SUPPLIER_RESPONSE_BYTES
    {
        return Err(AppError::validation(
            "Supplier response exceeds maximum safe payload size",
        ));
    }

    let mut buf = Vec::new();
    while let Some(chunk) = response.chunk().await.map_err(|e| {
        let clean = redact_secrets(&e.to_string(), &[secret]);
        AppError::internal(format!("Failed reading supplier response stream: {clean}"))
    })? {
        if buf.len().saturating_add(chunk.len()) > MAX_SUPPLIER_RESPONSE_BYTES {
            return Err(AppError::validation(
                "Supplier response stream exceeded maximum safe payload size",
            ));
        }
        buf.extend_from_slice(&chunk);
    }
    Ok(buf)
}

fn extract_headers(headers: &HeaderMap) -> SupplierHttpHeaders {
    let header_str = |name: &str| -> Option<String> {
        headers
            .get(name)
            .and_then(|v| v.to_str().ok())
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .map(ToOwned::to_owned)
    };

    let retry_after_raw = header_str("retry-after");
    let retry_after_secs = retry_after_raw
        .as_deref()
        .and_then(|v| v.parse::<u64>().ok())
        .map(|s| s.clamp(1, 86_400));
    let retry_after_at = retry_after_raw
        .as_deref()
        .and_then(parse_retry_after_timestamp);

    let limit = header_str("x-ratelimit-limit").and_then(|v| v.parse::<i32>().ok());
    let remaining = header_str("x-ratelimit-remaining").and_then(|v| v.parse::<i32>().ok());
    let reset_at = header_str("x-ratelimit-reset")
        .and_then(|v| v.parse::<i64>().ok())
        .and_then(|ts| DateTime::from_timestamp(ts, 0));

    SupplierHttpHeaders {
        etag: header_str("etag"),
        retry_after_at,
        rate_limit: SupplierRateLimitInfo {
            limit,
            remaining,
            reset_at,
            retry_after_secs,
            penalty_level: header_str("x-ratelimit-penalty-level"),
            scope: header_str("x-ratelimit-scope"),
        },
    }
}

pub fn parse_retry_after_timestamp(raw: &str) -> Option<DateTime<Utc>> {
    let trimmed = raw.trim();
    if let Ok(secs) = trimmed.parse::<u64>() {
        return Some(Utc::now() + ChronoDuration::seconds(secs.clamp(1, 86_400) as i64));
    }
    DateTime::parse_from_rfc2822(trimmed)
        .ok()
        .map(|dt| dt.with_timezone(&Utc))
}

fn sanitized_error_snippet(body: &[u8], secret: &str) -> String {
    let raw = String::from_utf8_lossy(&body[..body.len().min(300)]);
    let compact = raw.split_whitespace().collect::<Vec<_>>().join(" ");
    redact_secrets(&compact, &[secret])
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn allowlist_permits_read_only_and_blocks_purchase_paths() {
        assert!(SupplierKind::Canboso.is_allowed_read_only_path("/api/v2/telegram-buyer/products"));
        assert!(SupplierKind::Canboso.is_allowed_read_only_path("/api/v2/telegram-buyer/balance"));
        assert!(
            !SupplierKind::Canboso.is_allowed_read_only_path("/api/v2/telegram-buyer/purchase")
        );
        assert!(!SupplierKind::Canboso.is_allowed_read_only_path("/api/v2/telegram-buyer/orders"));

        assert!(!SupplierKind::StoreBat.is_allowed_read_only_path("/api/reseller/orders"));
        assert!(SupplierKind::StoreBat.is_allowed_read_only_path("/api/reseller/muse-buff"));

        assert!(SupplierKind::ProdSeller.is_allowed_read_only_path("/products/abc123"));
        assert!(!SupplierKind::ProdSeller.is_allowed_read_only_path("/orders"));
        assert!(!SupplierKind::Scoopy.is_allowed_read_only_path("/products/123/../orders"));
    }

    #[test]
    fn safe_url_builder_blocks_secret_query_parameters() {
        assert!(
            build_safe_read_only_url(
                SupplierKind::Canboso,
                "https://canboso.com",
                "/api/v2/telegram-buyer/products",
                &[("key", "secret_leaked")],
            )
            .is_err()
        );

        let valid = build_safe_read_only_url(
            SupplierKind::NoBlok,
            "https://noblok.mytunnel.org/api/v1",
            "/products",
            &[("limit", "100"), ("cursor", "abc")],
        )
        .unwrap();
        assert_eq!(
            valid.as_str(),
            "https://noblok.mytunnel.org/api/v1/products?limit=100&cursor=abc"
        );
    }

    #[test]
    fn ssrf_guard_rejects_metadata_private_and_dns_rebinding_loopback() {
        let meta = IpAddr::V4(Ipv4Addr::new(169, 254, 169, 254));
        assert!(validate_resolved_ip(meta, false, true).is_err());

        let rfc1918 = IpAddr::V4(Ipv4Addr::new(10, 0, 1, 5));
        assert!(validate_resolved_ip(rfc1918, false, true).is_err());

        let loopback = IpAddr::V4(Ipv4Addr::new(127, 0, 0, 1));
        // Public domain resolving to 127.0.0.1 via DNS rebinding is always blocked.
        assert!(validate_resolved_ip(loopback, false, true).is_err());
        // Explicit loopback host is blocked unless allow_loopback_hosts is enabled.
        assert!(validate_resolved_ip(loopback, true, false).is_err());
        assert!(validate_resolved_ip(loopback, true, true).is_ok());

        let public_ip = IpAddr::V4(Ipv4Addr::new(93, 184, 216, 34));
        assert!(validate_resolved_ip(public_ip, false, false).is_ok());
    }

    #[tokio::test]
    async fn transport_blocks_http_redirects_without_forwarding_credentials() {
        use axum::{Router, response::Redirect, routing::get};

        let app = Router::new().route(
            "/api/v2/telegram-buyer/products",
            get(|| async { Redirect::temporary("http://127.0.0.1:9/steal-key") }),
        );
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let addr = listener.local_addr().unwrap();
        tokio::spawn(async move {
            axum::serve(listener, app).await.unwrap();
        });

        let transport = SupplierHttpTransport::new(true);
        let secret = SupplierSecretPlaintext::new("super_secret_buyer_key");
        let base_url = format!("http://{addr}");
        let ctx = SupplierRequestContext {
            supplier_kind: SupplierKind::Canboso,
            base_url: &base_url,
            auth_mode: SupplierAuthMode::HeaderXBuyerKey,
            secret: &secret,
            timeout_ms: 5_000,
        };

        let err = transport
            .get(&ctx, "/api/v2/telegram-buyer/products", &[], None)
            .await
            .unwrap_err();
        let msg = err.to_string();
        assert!(msg.contains("redirect"));
        assert!(!msg.contains("super_secret_buyer_key"));
    }
}
