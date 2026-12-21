use std::net::Ipv4Addr;

use axum::{Json, extract::State, http::StatusCode, response::IntoResponse};
use base64::Engine;
use chrono::Utc;
use ed25519_dalek::{Signature, Verifier, VerifyingKey};
use serde::{Deserialize, Serialize};
use utoipa::ToSchema;
use uuid::Uuid;

use crate::application::activations::VerifyOrRefreshRequest;
use crate::domain::deployments::{DeploymentStatus, EndpointStatus};
use crate::error::{AppError, Result};
use crate::http::state::AppState;

#[derive(Debug, Deserialize, ToSchema)]
pub struct RegisterOrbisLanDnsRequest {
    pub license_id: Uuid,
    pub installation_id: String,
    pub lan_ip: String,
    pub port: Option<u16>,
    pub custom_domain: Option<String>,
    pub device_public_key: Option<String>,
    pub timestamp: Option<i64>,
    pub device_signature: Option<String>,
}

#[derive(Debug, Serialize, ToSchema)]
pub struct RegisterOrbisLanDnsResponse {
    pub fqdn: String,
    pub base_domain: String,
    pub slug: String,
    pub lan_ip: String,
    pub custom_domain: bool,
}

#[derive(Debug, Deserialize, ToSchema)]
pub struct AcmeChallengeRequest {
    pub license_id: Uuid,
    pub installation_id: String,
    pub fqdn: String,
    pub txt_value: Option<String>,
    pub device_public_key: Option<String>,
    pub timestamp: Option<i64>,
    pub device_signature: Option<String>,
}

fn verify_lan_dns_pop(
    action: &str,
    license_id: Uuid,
    installation_id: &str,
    target: &str,
    device_public_key: Option<&str>,
    timestamp: Option<i64>,
    device_signature: Option<&str>,
) -> Result<()> {
    let require_pop = matches!(
        std::env::var("MULVERSE_REQUIRE_LAN_DNS_POP")
            .ok()
            .as_deref(),
        Some("1" | "true" | "TRUE" | "yes")
    );

    let (Some(pub_b64), Some(ts), Some(sig_b64)) = (device_public_key, timestamp, device_signature)
    else {
        if require_pop {
            return Err(AppError::forbidden(
                "Ed25519 device proof-of-possession is required for LAN DNS operations",
            ));
        }
        return Ok(());
    };

    let now = Utc::now().timestamp();
    if (now - ts).abs() > 300 {
        return Err(AppError::forbidden(
            "LAN DNS proof-of-possession timestamp is expired or too far in the future",
        ));
    }

    let pub_bytes = base64::engine::general_purpose::STANDARD
        .decode(pub_b64.trim())
        .map_err(|_| AppError::validation("Invalid device_public_key encoding"))?;
    let pub_arr: [u8; 32] = pub_bytes
        .try_into()
        .map_err(|_| AppError::validation("device_public_key must be 32 bytes"))?;
    let verifying_key = VerifyingKey::from_bytes(&pub_arr)
        .map_err(|_| AppError::validation("Invalid Ed25519 device_public_key"))?;

    let sig_bytes = base64::engine::general_purpose::STANDARD
        .decode(sig_b64.trim())
        .map_err(|_| AppError::validation("Invalid device_signature encoding"))?;
    let sig_arr: [u8; 64] = sig_bytes
        .try_into()
        .map_err(|_| AppError::validation("device_signature must be 64 bytes"))?;
    let signature = Signature::from_bytes(&sig_arr);

    let message = format!(
        "mulverse-lan-dns-v1\n{action}\n{license_id}\n{}\n{}\n{ts}",
        installation_id.trim(),
        target.trim()
    );
    verifying_key
        .verify(message.as_bytes(), &signature)
        .map_err(|_| AppError::forbidden("Invalid LAN DNS Ed25519 device signature"))?;

    Ok(())
}

fn validate_dns_slug(raw: &str) -> Result<String> {
    let slug = raw.trim().to_ascii_lowercase();
    if slug.is_empty() || slug.len() > 63 {
        return Err(AppError::validation(
            "Institution slug must be between 1 and 63 characters to generate a LAN domain",
        ));
    }
    if slug.starts_with('-') || slug.ends_with('-') {
        return Err(AppError::validation(
            "Institution slug cannot start or end with a hyphen",
        ));
    }
    if !slug
        .chars()
        .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '-')
    {
        return Err(AppError::validation(
            "Institution slug may only contain lowercase letters, digits, and hyphens",
        ));
    }
    Ok(slug)
}

fn validate_custom_domain(raw: &str) -> Result<String> {
    let host = raw
        .trim()
        .trim_start_matches("https://")
        .trim_start_matches("http://")
        .split('/')
        .next()
        .unwrap_or("")
        .split(':')
        .next()
        .unwrap_or("")
        .trim()
        .to_ascii_lowercase();

    if host.is_empty()
        || host.len() > 253
        || !host.contains('.')
        || host.ends_with(".local")
        || host.parse::<Ipv4Addr>().is_ok()
    {
        return Err(AppError::validation(
            "Custom domain must be a valid public DNS hostname (e.g. school.example.com)",
        ));
    }
    Ok(host)
}

async fn resolve_authorized_customer_slug(
    state: &AppState,
    license_id: Uuid,
    installation_id: &str,
) -> Result<(Uuid, String, Option<String>)> {
    let trimmed_install = installation_id.trim();
    if trimmed_install.is_empty() {
        return Err(AppError::validation("installation_id is required"));
    }

    state
        .activation_service
        .verify_or_refresh(VerifyOrRefreshRequest {
            license_id,
            installation_id: trimmed_install.to_string(),
            app_version: None,
            organization_profile: None,
        })
        .await?;

    let details = state
        .license_service
        .get_license_details(license_id)
        .await?;
    let customer = state
        .org_service
        .get_customer(details.license.customer_id)
        .await?;
    let slug = validate_dns_slug(&customer.slug)?;
    let profile_custom_domain = customer
        .profile
        .as_ref()
        .and_then(|p| p.custom_domain.clone())
        .filter(|s| !s.trim().is_empty());
    Ok((customer.id, slug, profile_custom_domain))
}

async fn find_existing_custom_domain(
    state: &AppState,
    customer_id: Uuid,
    base_domain: &str,
) -> Result<Option<String>> {
    let Ok(application) = state
        .application_service
        .get_application_by_key("ORBIS")
        .await
    else {
        return Ok(None);
    };
    let relationships = state
        .org_service
        .list_application_customers_for_application(application.id)
        .await?;
    let Some(relationship) = relationships
        .into_iter()
        .find(|item| item.customer_id == customer_id)
    else {
        return Ok(None);
    };
    let deployments = state
        .deployment_service
        .list_for_customer(customer_id, relationship.id)
        .await?;
    let base_suffix = format!(".{base_domain}");
    for deployment in deployments
        .into_iter()
        .filter(|d| d.status == DeploymentStatus::Active)
    {
        let endpoints = state
            .deployment_service
            .list_endpoints(deployment.id)
            .await?;
        for endpoint in endpoints
            .into_iter()
            .filter(|e| e.status == EndpointStatus::Active)
        {
            if let Ok(url) = url::Url::parse(&endpoint.url)
                && url.scheme() == "https"
                && let Some(host) = url.host_str()
            {
                let normalized = host.to_ascii_lowercase();
                if normalized != base_domain
                    && !normalized.ends_with(&base_suffix)
                    && !normalized.ends_with(".local")
                    && normalized.parse::<Ipv4Addr>().is_err()
                {
                    return Ok(Some(normalized));
                }
            }
        }
    }
    Ok(None)
}

#[utoipa::path(
    post,
    path = "/api/v1/public/orbis/lan-dns/register",
    request_body = RegisterOrbisLanDnsRequest,
    responses((status = 200, body = RegisterOrbisLanDnsResponse)),
    tag = "Orbis LAN TLS"
)]
pub async fn register_lan_dns(
    State(state): State<AppState>,
    Json(req): Json<RegisterOrbisLanDnsRequest>,
) -> Result<impl IntoResponse> {
    let parsed_ip: Ipv4Addr = req
        .lan_ip
        .trim()
        .parse()
        .map_err(|_| AppError::validation("lan_ip must be a valid IPv4 address"))?;
    if parsed_ip.is_unspecified() || parsed_ip.is_loopback() {
        return Err(AppError::validation(
            "lan_ip must be a reachable LAN or server IPv4 address",
        ));
    }
    let lan_ip = parsed_ip.to_string();

    let (customer_id, slug, profile_custom_domain) =
        resolve_authorized_customer_slug(&state, req.license_id, &req.installation_id).await?;

    verify_lan_dns_pop(
        "register",
        req.license_id,
        &req.installation_id,
        &lan_ip,
        req.device_public_key.as_deref(),
        req.timestamp,
        req.device_signature.as_deref(),
    )?;

    if let Some(raw_custom) = profile_custom_domain.as_deref() {
        let custom_host = validate_custom_domain(raw_custom)?;
        if let Some(req_custom) = req
            .custom_domain
            .as_deref()
            .filter(|s| !s.trim().is_empty())
            && validate_custom_domain(req_custom)? != custom_host
        {
            return Err(AppError::forbidden(
                "Requested custom_domain does not match the authorized customer profile domain",
            ));
        }
        return Ok((
            StatusCode::OK,
            Json(RegisterOrbisLanDnsResponse {
                fqdn: custom_host,
                base_domain: state.orbis_lan_base_domain.clone(),
                slug,
                lan_ip,
                custom_domain: true,
            }),
        ));
    }

    if let Some(existing_custom) =
        find_existing_custom_domain(&state, customer_id, &state.orbis_lan_base_domain).await?
    {
        return Ok((
            StatusCode::OK,
            Json(RegisterOrbisLanDnsResponse {
                fqdn: existing_custom,
                base_domain: state.orbis_lan_base_domain.clone(),
                slug,
                lan_ip,
                custom_domain: true,
            }),
        ));
    }

    let cf = state.cloudflare_dns.as_ref().ok_or_else(|| {
        AppError::internal(
            "Cloudflare LAN DNS is not configured (set CLOUDFLARE_API_TOKEN, CLOUDFLARE_ZONE_ID, ORBIS_LAN_BASE_DOMAIN)",
        )
    })?;

    let fqdn = format!("{slug}.{}", cf.base_domain());
    cf.upsert_a_record(&fqdn, &lan_ip).await?;

    Ok((
        StatusCode::OK,
        Json(RegisterOrbisLanDnsResponse {
            fqdn,
            base_domain: cf.base_domain().to_string(),
            slug,
            lan_ip,
            custom_domain: false,
        }),
    ))
}

#[utoipa::path(
    post,
    path = "/api/v1/public/orbis/lan-dns/acme-challenge",
    request_body = AcmeChallengeRequest,
    responses((status = 204)),
    tag = "Orbis LAN TLS"
)]
pub async fn upsert_acme_challenge(
    State(state): State<AppState>,
    Json(req): Json<AcmeChallengeRequest>,
) -> Result<impl IntoResponse> {
    let txt_value = req
        .txt_value
        .as_deref()
        .map(str::trim)
        .filter(|v| !v.is_empty())
        .ok_or_else(|| AppError::validation("txt_value is required"))?;

    let (_customer_id, slug, _) =
        resolve_authorized_customer_slug(&state, req.license_id, &req.installation_id).await?;

    verify_lan_dns_pop(
        "upsert-acme",
        req.license_id,
        &req.installation_id,
        &req.fqdn,
        req.device_public_key.as_deref(),
        req.timestamp,
        req.device_signature.as_deref(),
    )?;

    let cf = state.cloudflare_dns.as_ref().ok_or_else(|| {
        AppError::internal("Cloudflare LAN DNS is not configured on Mulverse Platform")
    })?;

    let expected_fqdn = format!("{slug}.{}", cf.base_domain());
    if req.fqdn.trim().to_ascii_lowercase() != expected_fqdn {
        return Err(AppError::forbidden(
            "Installation is only authorized to manage ACME challenges for its own institution domain",
        ));
    }

    let challenge_fqdn = format!("_acme-challenge.{expected_fqdn}");
    cf.upsert_txt_record(&challenge_fqdn, txt_value).await?;
    Ok(StatusCode::NO_CONTENT)
}

#[utoipa::path(
    delete,
    path = "/api/v1/public/orbis/lan-dns/acme-challenge",
    request_body = AcmeChallengeRequest,
    responses((status = 204)),
    tag = "Orbis LAN TLS"
)]
pub async fn delete_acme_challenge(
    State(state): State<AppState>,
    Json(req): Json<AcmeChallengeRequest>,
) -> Result<impl IntoResponse> {
    let (_customer_id, slug, _) =
        resolve_authorized_customer_slug(&state, req.license_id, &req.installation_id).await?;

    verify_lan_dns_pop(
        "delete-acme",
        req.license_id,
        &req.installation_id,
        &req.fqdn,
        req.device_public_key.as_deref(),
        req.timestamp,
        req.device_signature.as_deref(),
    )?;

    let cf = state.cloudflare_dns.as_ref().ok_or_else(|| {
        AppError::internal("Cloudflare LAN DNS is not configured on Mulverse Platform")
    })?;

    let expected_fqdn = format!("{slug}.{}", cf.base_domain());
    if req.fqdn.trim().to_ascii_lowercase() != expected_fqdn {
        return Err(AppError::forbidden(
            "Installation is only authorized to delete ACME challenges for its own institution domain",
        ));
    }

    let challenge_fqdn = format!("_acme-challenge.{expected_fqdn}");
    cf.delete_txt_records(&challenge_fqdn).await?;
    Ok(StatusCode::NO_CONTENT)
}
