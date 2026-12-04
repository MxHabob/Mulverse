use std::collections::HashMap;

use axum::Json;
use axum::extract::{Path, Query, State};
use axum::http::StatusCode;
use axum::response::IntoResponse;
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::application::commerce::{
    CreateSupplierAccountInput, RotateSupplierSecretInput, UpdateSupplierAccountInput,
};
use crate::domain::audit::AuditEvent;
use crate::domain::brand_catalog::{CatalogRegistryResponse, suggest_brand_for_offer};
use crate::domain::commerce::{
    AttachSupplierOfferInput, CanonicalPackageRecord, CanonicalProductRecord, CommercePermission,
    CreateCanonicalPackageInput, CreateCanonicalProductInput, FxRateHistoryRecord, FxRateRecord,
    ImportStorefrontCatalogResult, MapOfferToCatalogInput, MapOfferToCatalogResult,
    OfferClassification, OfferMappingSuggestionsDto, PackageSupplierLinkRecord,
    PriceCalculationBreakdown, PriceSimulationInput, PricingImpactComparisonInput,
    PricingImpactComparisonResult, PricingRuleRecord, PublishPreviewResult,
    PublishedSnapshotRecord, PublishedStoreCatalogDto, SupplierAccountSummary, SupplierAuthMode,
    SupplierConnectionStatus, SupplierKind, SupplierOfferChangeRecord, SupplierOfferRecord,
    SyncAccountResult, SyncCanonicalFieldsResult, TestSupplierConnectionInput,
    TestSupplierConnectionResult, UpdateCanonicalPackageInput, UpdateCanonicalProductInput,
    UpdateSupplierLinkInput, UpsertFxRateInput, UpsertPricingRuleInput, WorkspaceProductDto,
};
use crate::error::Result;
use crate::http::middleware::auth::{AuthUser, verify_commerce_access};
use crate::http::state::AppState;

// ─── Handler-Specific DTOs & Queries ─────────────────────────────────────────

#[derive(Debug, Serialize, utoipa::ToSchema)]
pub struct CommerceOverviewDto {
    pub vault_configured: bool,
    pub mfa_required: bool,
    pub user_mfa_enabled: bool,
    pub sync_scheduler_enabled: bool,
    pub total_accounts: usize,
    pub enabled_accounts: usize,
    pub healthy_accounts: usize,
    pub failing_accounts: usize,
    pub rate_limited_accounts: usize,
    pub total_offers: usize,
    pub available_offers: usize,
    pub excluded_offers: usize,
    pub total_products: usize,
    pub total_packages: usize,
    pub active_fx_rates: usize,
    pub active_pricing_rules: usize,
    pub published_version: Option<i64>,
    pub published_at: Option<DateTime<Utc>>,
    pub recent_changes_count: usize,
}

#[derive(Debug, Serialize, utoipa::ToSchema)]
pub struct SupplierKindMetaDto {
    pub supplier_kind: SupplierKind,
    pub display_name: &'static str,
    pub default_base_url: &'static str,
    pub default_auth_mode: SupplierAuthMode,
}

#[derive(Debug, Serialize, utoipa::ToSchema)]
pub struct SupplierSnapshotSummaryDto {
    pub id: Uuid,
    pub supplier_account_id: Uuid,
    pub is_last_good: bool,
    pub product_count: i32,
    pub prices_updated_at: Option<DateTime<Utc>>,
    pub fetched_at: DateTime<Utc>,
    pub latency_ms: Option<i32>,
    pub status: String,
    pub error_message: Option<String>,
    pub payload_bytes: usize,
}

#[derive(Debug, Serialize, utoipa::ToSchema)]
pub struct SupplierOfferAdminDto {
    pub offer: SupplierOfferRecord,
    pub supplier_kind: SupplierKind,
    pub supplier_account_label: String,
    pub suggested_brand_slug: Option<String>,
}

#[derive(Debug, Deserialize, utoipa::IntoParams)]
#[into_params(parameter_in = Query)]
pub struct LimitQuery {
    pub limit: Option<u64>,
}

#[derive(Debug, Deserialize, utoipa::IntoParams)]
#[into_params(parameter_in = Query)]
pub struct SyncTriggerQuery {
    pub force: Option<bool>,
}

#[derive(Debug, Deserialize, utoipa::IntoParams)]
#[into_params(parameter_in = Query)]
pub struct CurrencyQuery {
    pub display_currency: Option<String>,
}

#[derive(Debug, Deserialize, utoipa::IntoParams)]
#[into_params(parameter_in = Query)]
pub struct OfferFilterQuery {
    pub account_id: Option<Uuid>,
    pub include_excluded: Option<bool>,
    pub classification: Option<OfferClassification>,
    pub search: Option<String>,
    pub limit: Option<u64>,
}

#[derive(Debug, Deserialize, utoipa::IntoParams)]
#[into_params(parameter_in = Query)]
pub struct OfferChangesQuery {
    pub account_id: Option<Uuid>,
    pub limit: Option<u64>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct PublishCatalogRequest {
    pub display_currency: Option<String>,
    pub notes: Option<String>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct RollbackCatalogRequest {
    pub version: i64,
    pub notes: Option<String>,
}

// ─── Public Sanitized Storefront Endpoint ────────────────────────────────────

/// Fail-closed customer storefront catalog endpoint exposing ONLY published sanitized packages.
#[utoipa::path(
    get,
    path = "/api/v1/public/store/catalog",
    tag = "commerce",
    responses(
        (status = 200, description = "Published sanitized customer storefront catalog", body = PublishedStoreCatalogDto)
    )
)]
pub async fn public_get_store_catalog(State(state): State<AppState>) -> Result<impl IntoResponse> {
    let catalog = state
        .commerce_catalog_service
        .get_public_store_catalog()
        .await?;
    Ok(Json(catalog))
}

// ─── Overview, Security Posture, Audit & Safe Maintenance ────────────────────

#[utoipa::path(
    get,
    path = "/api/v1/admin/commerce/overview",
    tag = "commerce",
    security(("sessionBearer" = [])),
    responses(
        (status = 200, description = "Commerce Console operational and catalog overview", body = CommerceOverviewDto),
        (status = 403, description = "Commerce access denied or MFA required")
    )
)]
pub async fn get_commerce_overview(
    State(state): State<AppState>,
    auth: AuthUser,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Read,
    )
    .await?;

    let accounts = state.commerce_service.list_supplier_accounts().await?;
    let offers = state.commerce_service.list_offers(None, true, 5000).await?;
    let workspace = state
        .commerce_catalog_service
        .list_workspace_catalog("YER")
        .await?;
    let fx_rates = state.commerce_pricing_engine.list_fx_rates().await?;
    let rules = state.commerce_pricing_engine.list_pricing_rules().await?;
    let snapshots = state
        .commerce_catalog_service
        .list_published_snapshots(1)
        .await?;
    let changes = state.commerce_service.list_offer_changes(None, 50).await?;

    let active_snapshot = snapshots.into_iter().find(|s| s.is_active);
    let total_packages: usize = workspace.iter().map(|p| p.packages.len()).sum();

    Ok(Json(CommerceOverviewDto {
        vault_configured: state.commerce_service.vault_configured(),
        mfa_required: state.commerce_require_mfa,
        user_mfa_enabled: auth.user.mfa_enabled,
        sync_scheduler_enabled: state.commerce_sync_enabled,
        total_accounts: accounts.len(),
        enabled_accounts: accounts.iter().filter(|a| a.enabled).count(),
        healthy_accounts: accounts
            .iter()
            .filter(|a| a.connection_status == SupplierConnectionStatus::Healthy)
            .count(),
        failing_accounts: accounts
            .iter()
            .filter(|a| {
                matches!(
                    a.connection_status,
                    SupplierConnectionStatus::Error | SupplierConnectionStatus::Degraded
                )
            })
            .count(),
        rate_limited_accounts: accounts
            .iter()
            .filter(|a| a.connection_status == SupplierConnectionStatus::RateLimited)
            .count(),
        total_offers: offers.len(),
        available_offers: offers
            .iter()
            .filter(|o| o.is_available && !o.is_excluded)
            .count(),
        excluded_offers: offers.iter().filter(|o| o.is_excluded).count(),
        total_products: workspace.len(),
        total_packages,
        active_fx_rates: fx_rates.iter().filter(|f| f.is_active).count(),
        active_pricing_rules: rules.iter().filter(|r| r.enabled).count(),
        published_version: active_snapshot.as_ref().map(|s| s.version),
        published_at: active_snapshot.map(|s| s.published_at),
        recent_changes_count: changes.len(),
    }))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/commerce/audit",
    tag = "commerce",
    security(("sessionBearer" = [])),
    params(LimitQuery),
    responses(
        (status = 200, description = "Recent Commerce Console audit events", body = Vec<AuditEvent>),
        (status = 403, description = "Commerce read permission denied")
    )
)]
pub async fn list_commerce_audit(
    State(state): State<AppState>,
    auth: AuthUser,
    Query(query): Query<LimitQuery>,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Read,
    )
    .await?;

    let limit = query.limit.unwrap_or(50).clamp(1, 200) as usize;
    let recent = state.audit_service.list_recent(Some(200), Some(0)).await?;
    let filtered: Vec<AuditEvent> = recent
        .into_iter()
        .filter(|e| e.event_type.starts_with("commerce."))
        .take(limit)
        .collect();
    Ok(Json(filtered))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/commerce/maintenance/retry-failed",
    tag = "commerce",
    security(("sessionBearer" = [])),
    responses(
        (status = 200, description = "Results of retrying enabled non-healthy supplier accounts", body = Vec<SyncAccountResult>),
        (status = 403, description = "Commerce write permission denied")
    )
)]
pub async fn retry_failed_syncs(
    State(state): State<AppState>,
    auth: AuthUser,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Write,
    )
    .await?;

    let now = Utc::now();
    let accounts = state.commerce_service.list_supplier_accounts().await?;
    let mut results = Vec::new();
    for acc in accounts {
        let needs_retry = acc.enabled
            && acc.has_api_key
            && matches!(
                acc.connection_status,
                SupplierConnectionStatus::Error
                    | SupplierConnectionStatus::Degraded
                    | SupplierConnectionStatus::Unconfigured
                    | SupplierConnectionStatus::RateLimited
            )
            && acc.rate_limit_until.is_none_or(|until| until <= now);

        if needs_retry {
            results.push(
                state
                    .supplier_sync_service
                    .sync_account(Some(auth.user.id), acc.id, true)
                    .await?,
            );
        }
    }
    Ok(Json(results))
}

// ─── Suppliers, Accounts, Secrets & Synchronization ──────────────────────────

#[utoipa::path(
    get,
    path = "/api/v1/admin/commerce/suppliers/kinds",
    tag = "commerce",
    security(("sessionBearer" = [])),
    responses(
        (status = 200, description = "Supported documented supplier adapter kinds", body = Vec<SupplierKindMetaDto>),
        (status = 403, description = "Commerce read permission denied")
    )
)]
pub async fn list_supplier_kinds(
    State(state): State<AppState>,
    auth: AuthUser,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Read,
    )
    .await?;

    let list: Vec<SupplierKindMetaDto> = SupplierKind::all()
        .iter()
        .copied()
        .map(|k| SupplierKindMetaDto {
            supplier_kind: k,
            display_name: k.display_name(),
            default_base_url: k.default_base_url(),
            default_auth_mode: k.default_auth_mode(),
        })
        .collect();
    Ok(Json(list))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/commerce/accounts",
    tag = "commerce",
    security(("sessionBearer" = [])),
    responses(
        (status = 200, description = "Configured supplier accounts (secrets omitted)", body = Vec<SupplierAccountSummary>),
        (status = 403, description = "Commerce read permission denied")
    )
)]
pub async fn list_supplier_accounts(
    State(state): State<AppState>,
    auth: AuthUser,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Read,
    )
    .await?;
    Ok(Json(state.commerce_service.list_supplier_accounts().await?))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/commerce/accounts/test-connection",
    tag = "commerce",
    security(("sessionBearer" = [])),
    request_body = TestSupplierConnectionInput,
    responses(
        (status = 200, description = "Non-persistent GET-only supplier connection test result", body = TestSupplierConnectionResult),
        (status = 400, description = "Invalid supplier configuration or SSRF violation"),
        (status = 403, description = "Commerce write permission denied")
    )
)]
pub async fn test_supplier_connection(
    State(state): State<AppState>,
    auth: AuthUser,
    Json(req): Json<TestSupplierConnectionInput>,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Write,
    )
    .await?;
    let res = state
        .supplier_sync_service
        .test_connection(auth.user.id, req)
        .await?;
    Ok(Json(res))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/commerce/accounts",
    tag = "commerce",
    security(("sessionBearer" = [])),
    request_body = CreateSupplierAccountInput,
    responses(
        (status = 201, description = "Supplier account created", body = SupplierAccountSummary),
        (status = 400, description = "Invalid supplier configuration or SSRF violation"),
        (status = 403, description = "Commerce write permission denied")
    )
)]
pub async fn create_supplier_account(
    State(state): State<AppState>,
    auth: AuthUser,
    Json(req): Json<CreateSupplierAccountInput>,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Write,
    )
    .await?;
    let created = state
        .commerce_service
        .create_supplier_account(auth.user.id, req)
        .await?;
    Ok((StatusCode::CREATED, Json(created)))
}

#[utoipa::path(
    put,
    path = "/api/v1/admin/commerce/accounts/{id}",
    tag = "commerce",
    security(("sessionBearer" = [])),
    params(("id" = Uuid, Path, description = "Supplier account ID")),
    request_body = UpdateSupplierAccountInput,
    responses(
        (status = 200, description = "Supplier account updated", body = SupplierAccountSummary),
        (status = 403, description = "Commerce write permission denied"),
        (status = 404, description = "Supplier account not found")
    )
)]
pub async fn update_supplier_account(
    State(state): State<AppState>,
    auth: AuthUser,
    Path(id): Path<Uuid>,
    Json(req): Json<UpdateSupplierAccountInput>,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Write,
    )
    .await?;
    Ok(Json(
        state
            .commerce_service
            .update_supplier_account(auth.user.id, id, req)
            .await?,
    ))
}

#[utoipa::path(
    delete,
    path = "/api/v1/admin/commerce/accounts/{id}",
    tag = "commerce",
    security(("sessionBearer" = [])),
    params(("id" = Uuid, Path, description = "Supplier account ID")),
    responses(
        (status = 204, description = "Supplier account deleted"),
        (status = 403, description = "Commerce write permission denied"),
        (status = 409, description = "Account has linked packages")
    )
)]
pub async fn delete_supplier_account(
    State(state): State<AppState>,
    auth: AuthUser,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Write,
    )
    .await?;
    state
        .commerce_service
        .delete_supplier_account(auth.user.id, id)
        .await?;
    Ok(StatusCode::NO_CONTENT)
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/commerce/accounts/{id}/rotate-key",
    tag = "commerce",
    security(("sessionBearer" = [])),
    params(("id" = Uuid, Path, description = "Supplier account ID")),
    request_body = RotateSupplierSecretInput,
    responses(
        (status = 200, description = "Supplier API key encrypted and rotated", body = SupplierAccountSummary),
        (status = 403, description = "Commerce write permission denied")
    )
)]
pub async fn rotate_supplier_key(
    State(state): State<AppState>,
    auth: AuthUser,
    Path(id): Path<Uuid>,
    Json(req): Json<RotateSupplierSecretInput>,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Write,
    )
    .await?;
    Ok(Json(
        state
            .commerce_service
            .rotate_supplier_secret(auth.user.id, id, req)
            .await?,
    ))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/commerce/accounts/{id}/revoke-key",
    tag = "commerce",
    security(("sessionBearer" = [])),
    params(("id" = Uuid, Path, description = "Supplier account ID")),
    responses(
        (status = 200, description = "Supplier API key revoked", body = SupplierAccountSummary),
        (status = 403, description = "Commerce write permission denied")
    )
)]
pub async fn revoke_supplier_key(
    State(state): State<AppState>,
    auth: AuthUser,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Write,
    )
    .await?;
    Ok(Json(
        state
            .commerce_service
            .revoke_supplier_secret(auth.user.id, id)
            .await?,
    ))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/commerce/accounts/{id}/reset-cooldown",
    tag = "commerce",
    security(("sessionBearer" = [])),
    params(("id" = Uuid, Path, description = "Supplier account ID")),
    responses(
        (status = 200, description = "Supplier rate limit cooldown cleared", body = SupplierAccountSummary),
        (status = 403, description = "Commerce write permission denied")
    )
)]
pub async fn reset_supplier_cooldown(
    State(state): State<AppState>,
    auth: AuthUser,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Write,
    )
    .await?;
    Ok(Json(
        state
            .commerce_service
            .reset_supplier_cooldown(auth.user.id, id)
            .await?,
    ))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/commerce/accounts/{id}/sync",
    tag = "commerce",
    security(("sessionBearer" = [])),
    params(
        ("id" = Uuid, Path, description = "Supplier account ID"),
        SyncTriggerQuery
    ),
    responses(
        (status = 200, description = "Read-only catalog & balance sync executed", body = SyncAccountResult),
        (status = 403, description = "Commerce write permission denied")
    )
)]
pub async fn sync_supplier_account(
    State(state): State<AppState>,
    auth: AuthUser,
    Path(id): Path<Uuid>,
    Query(query): Query<SyncTriggerQuery>,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Write,
    )
    .await?;
    let force = query.force.unwrap_or(true);
    let result = state
        .supplier_sync_service
        .sync_account(Some(auth.user.id), id, force)
        .await?;
    Ok(Json(result))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/commerce/accounts/sync-all",
    tag = "commerce",
    security(("sessionBearer" = [])),
    params(SyncTriggerQuery),
    responses(
        (status = 200, description = "Read-only catalog sync across all enabled supplier accounts", body = Vec<SyncAccountResult>),
        (status = 403, description = "Commerce write permission denied")
    )
)]
pub async fn sync_all_supplier_accounts(
    State(state): State<AppState>,
    auth: AuthUser,
    Query(query): Query<SyncTriggerQuery>,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Write,
    )
    .await?;
    let force = query.force.unwrap_or(true);
    let results = state
        .supplier_sync_service
        .sync_all_enabled(Some(auth.user.id), force)
        .await?;
    Ok(Json(results))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/commerce/accounts/{id}/snapshots",
    tag = "commerce",
    security(("sessionBearer" = [])),
    params(
        ("id" = Uuid, Path, description = "Supplier account ID"),
        LimitQuery
    ),
    responses(
        (status = 200, description = "Recent immutable sync snapshot summaries", body = Vec<SupplierSnapshotSummaryDto>),
        (status = 403, description = "Commerce read permission denied")
    )
)]
pub async fn list_account_snapshots(
    State(state): State<AppState>,
    auth: AuthUser,
    Path(id): Path<Uuid>,
    Query(query): Query<LimitQuery>,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Read,
    )
    .await?;
    let snaps = state
        .commerce_service
        .list_snapshots_by_account(id, query.limit.unwrap_or(15))
        .await?;
    let summaries: Vec<SupplierSnapshotSummaryDto> = snaps
        .into_iter()
        .map(|s| SupplierSnapshotSummaryDto {
            id: s.id,
            supplier_account_id: s.supplier_account_id,
            is_last_good: s.is_last_good,
            product_count: s.product_count,
            prices_updated_at: s.prices_updated_at,
            fetched_at: s.fetched_at,
            latency_ms: s.latency_ms,
            status: s.status,
            error_message: s.error_message,
            payload_bytes: s.raw_payload_json.len(),
        })
        .collect();
    Ok(Json(summaries))
}

// ─── Offers Explorer, Change Deltas & Brand Registry ─────────────────────────

#[utoipa::path(
    get,
    path = "/api/v1/admin/commerce/offers",
    tag = "commerce",
    security(("sessionBearer" = [])),
    params(OfferFilterQuery),
    responses(
        (status = 200, description = "Normalized supplier offers with brand suggestions", body = Vec<SupplierOfferAdminDto>),
        (status = 403, description = "Commerce read permission denied")
    )
)]
pub async fn list_offers(
    State(state): State<AppState>,
    auth: AuthUser,
    Query(query): Query<OfferFilterQuery>,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Read,
    )
    .await?;

    let accounts = state.commerce_service.list_supplier_accounts().await?;
    let account_map: HashMap<Uuid, SupplierAccountSummary> =
        accounts.into_iter().map(|a| (a.id, a)).collect();

    let include_excluded = query.include_excluded.unwrap_or(true);
    let raw_offers = state
        .commerce_service
        .list_offers(
            query.account_id,
            include_excluded,
            query.limit.unwrap_or(1000),
        )
        .await?;

    let search = query
        .search
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(|s| s.to_ascii_lowercase());

    let enriched: Vec<SupplierOfferAdminDto> = raw_offers
        .into_iter()
        .filter(|o| {
            query
                .classification
                .is_none_or(|c| o.product_classification == c)
        })
        .filter(|o| match search.as_deref() {
            Some(q) => {
                o.name.to_ascii_lowercase().contains(q)
                    || o.external_product_id.to_ascii_lowercase().contains(q)
                    || o.description
                        .as_deref()
                        .unwrap_or_default()
                        .to_ascii_lowercase()
                        .contains(q)
            }
            None => true,
        })
        .filter_map(|offer| {
            let acc = account_map.get(&offer.supplier_account_id)?;
            let suggested_brand_slug = suggest_brand_for_offer(
                &offer.name,
                offer.description.as_deref(),
                offer.product_classification,
            )
            .map(|b| b.slug.to_string());
            Some(SupplierOfferAdminDto {
                offer,
                supplier_kind: acc.supplier_kind,
                supplier_account_label: acc.account_label.clone(),
                suggested_brand_slug,
            })
        })
        .collect();

    Ok(Json(enriched))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/commerce/offer-changes",
    tag = "commerce",
    security(("sessionBearer" = [])),
    params(OfferChangesQuery),
    responses(
        (status = 200, description = "Historical supplier price and availability change feed", body = Vec<SupplierOfferChangeRecord>),
        (status = 403, description = "Commerce read permission denied")
    )
)]
pub async fn list_offer_changes(
    State(state): State<AppState>,
    auth: AuthUser,
    Query(query): Query<OfferChangesQuery>,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Read,
    )
    .await?;
    Ok(Json(
        state
            .commerce_service
            .list_offer_changes(query.account_id, query.limit.unwrap_or(100))
            .await?,
    ))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/commerce/brands",
    tag = "commerce",
    security(("sessionBearer" = [])),
    responses(
        (status = 200, description = "Verified Mulverse category and brand registry", body = CatalogRegistryResponse),
        (status = 403, description = "Commerce read permission denied")
    )
)]
pub async fn get_brand_registry(
    State(state): State<AppState>,
    auth: AuthUser,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Read,
    )
    .await?;
    Ok(Json(state.commerce_catalog_service.get_brand_registry()))
}

// ─── FX Rates & Hierarchical Pricing Engine ──────────────────────────────────

#[utoipa::path(
    get,
    path = "/api/v1/admin/commerce/fx-rates",
    tag = "commerce",
    security(("sessionBearer" = [])),
    responses(
        (status = 200, description = "Configured FX conversion rates", body = Vec<FxRateRecord>),
        (status = 403, description = "Commerce read permission denied")
    )
)]
pub async fn list_fx_rates(
    State(state): State<AppState>,
    auth: AuthUser,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Read,
    )
    .await?;
    Ok(Json(state.commerce_pricing_engine.list_fx_rates().await?))
}

#[utoipa::path(
    put,
    path = "/api/v1/admin/commerce/fx-rates",
    tag = "commerce",
    security(("sessionBearer" = [])),
    request_body = UpsertFxRateInput,
    responses(
        (status = 200, description = "FX rate created or updated", body = FxRateRecord),
        (status = 403, description = "Commerce write permission denied")
    )
)]
pub async fn upsert_fx_rate(
    State(state): State<AppState>,
    auth: AuthUser,
    Json(req): Json<UpsertFxRateInput>,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Write,
    )
    .await?;
    Ok(Json(
        state
            .commerce_pricing_engine
            .upsert_fx_rate(auth.user.id, req)
            .await?,
    ))
}

#[utoipa::path(
    delete,
    path = "/api/v1/admin/commerce/fx-rates/{id}",
    tag = "commerce",
    security(("sessionBearer" = [])),
    params(("id" = Uuid, Path, description = "FX rate ID")),
    responses(
        (status = 204, description = "FX rate removed"),
        (status = 403, description = "Commerce write permission denied")
    )
)]
pub async fn delete_fx_rate(
    State(state): State<AppState>,
    auth: AuthUser,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Write,
    )
    .await?;
    state
        .commerce_pricing_engine
        .delete_fx_rate(auth.user.id, id)
        .await?;
    Ok(StatusCode::NO_CONTENT)
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/commerce/pricing-rules",
    tag = "commerce",
    security(("sessionBearer" = [])),
    responses(
        (status = 200, description = "Hierarchical pricing rules", body = Vec<PricingRuleRecord>),
        (status = 403, description = "Commerce read permission denied")
    )
)]
pub async fn list_pricing_rules(
    State(state): State<AppState>,
    auth: AuthUser,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Read,
    )
    .await?;
    Ok(Json(
        state.commerce_pricing_engine.list_pricing_rules().await?,
    ))
}

#[utoipa::path(
    put,
    path = "/api/v1/admin/commerce/pricing-rules",
    tag = "commerce",
    security(("sessionBearer" = [])),
    request_body = UpsertPricingRuleInput,
    responses(
        (status = 200, description = "Pricing rule created or updated", body = PricingRuleRecord),
        (status = 403, description = "Commerce write permission denied")
    )
)]
pub async fn upsert_pricing_rule(
    State(state): State<AppState>,
    auth: AuthUser,
    Json(req): Json<UpsertPricingRuleInput>,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Write,
    )
    .await?;
    Ok(Json(
        state
            .commerce_pricing_engine
            .upsert_pricing_rule(auth.user.id, req)
            .await?,
    ))
}

#[utoipa::path(
    delete,
    path = "/api/v1/admin/commerce/pricing-rules/{id}",
    tag = "commerce",
    security(("sessionBearer" = [])),
    params(("id" = Uuid, Path, description = "Pricing rule ID")),
    responses(
        (status = 204, description = "Pricing rule removed"),
        (status = 403, description = "Commerce write permission denied")
    )
)]
pub async fn delete_pricing_rule(
    State(state): State<AppState>,
    auth: AuthUser,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Write,
    )
    .await?;
    state
        .commerce_pricing_engine
        .delete_pricing_rule(auth.user.id, id)
        .await?;
    Ok(StatusCode::NO_CONTENT)
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/commerce/pricing/simulate",
    tag = "commerce",
    security(("sessionBearer" = [])),
    request_body = PriceSimulationInput,
    responses(
        (status = 200, description = "Detailed decimal pricing breakdown", body = PriceCalculationBreakdown),
        (status = 400, description = "Missing FX rate or pricing rule"),
        (status = 403, description = "Commerce read permission denied")
    )
)]
pub async fn simulate_price(
    State(state): State<AppState>,
    auth: AuthUser,
    Json(req): Json<PriceSimulationInput>,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Read,
    )
    .await?;
    Ok(Json(
        state.commerce_pricing_engine.simulate_price(req).await?,
    ))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/commerce/fx-rates/history",
    tag = "commerce",
    security(("sessionBearer" = [])),
    params(LimitQuery),
    responses(
        (status = 200, description = "Historical FX rate change log with effective timestamps", body = Vec<FxRateHistoryRecord>),
        (status = 403, description = "Commerce read permission denied")
    )
)]
pub async fn list_fx_rate_history(
    State(state): State<AppState>,
    auth: AuthUser,
    Query(query): Query<LimitQuery>,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Read,
    )
    .await?;
    Ok(Json(
        state
            .commerce_pricing_engine
            .list_fx_rate_history(query.limit.unwrap_or(100))
            .await?,
    ))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/commerce/pricing/compare",
    tag = "commerce",
    security(("sessionBearer" = [])),
    request_body = PricingImpactComparisonInput,
    responses(
        (status = 200, description = "Before/after catalog pricing impact preview", body = PricingImpactComparisonResult),
        (status = 403, description = "Commerce read permission denied")
    )
)]
pub async fn compare_pricing_impact(
    State(state): State<AppState>,
    auth: AuthUser,
    Json(req): Json<PricingImpactComparisonInput>,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Read,
    )
    .await?;
    Ok(Json(
        state
            .commerce_catalog_service
            .compare_pricing_impact(req)
            .await?,
    ))
}

// ─── Canonical Catalog Workspace & Primary/Backup Links ──────────────────────

#[utoipa::path(
    post,
    path = "/api/v1/admin/commerce/catalog/import-storefront",
    tag = "commerce",
    security(("sessionBearer" = [])),
    responses(
        (status = 200, description = "Idempotently imports existing Mulverse storefront products without overwriting edits", body = ImportStorefrontCatalogResult),
        (status = 403, description = "Commerce write permission denied")
    )
)]
pub async fn import_storefront_catalog(
    State(state): State<AppState>,
    auth: AuthUser,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Write,
    )
    .await?;
    Ok(Json(
        state
            .commerce_catalog_service
            .import_storefront_catalog(auth.user.id)
            .await?,
    ))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/commerce/offers/{id}/mapping-suggestions",
    tag = "commerce",
    security(("sessionBearer" = [])),
    params(("id" = Uuid, Path, description = "Supplier offer ID")),
    responses(
        (status = 200, description = "Duplicate-safe mapping suggestions against existing Mulverse products", body = OfferMappingSuggestionsDto),
        (status = 403, description = "Commerce read permission denied")
    )
)]
pub async fn get_offer_mapping_suggestions(
    State(state): State<AppState>,
    auth: AuthUser,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Read,
    )
    .await?;
    Ok(Json(
        state
            .commerce_catalog_service
            .suggest_mapping_for_offer(id)
            .await?,
    ))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/commerce/catalog/map-offer",
    tag = "commerce",
    security(("sessionBearer" = [])),
    request_body = MapOfferToCatalogInput,
    responses(
        (status = 201, description = "Supplier offer reviewed and mapped into canonical catalog", body = MapOfferToCatalogResult),
        (status = 400, description = "Duplicate product or incompatible package mapping"),
        (status = 403, description = "Commerce write permission denied")
    )
)]
pub async fn map_offer_to_catalog(
    State(state): State<AppState>,
    auth: AuthUser,
    Json(req): Json<MapOfferToCatalogInput>,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Write,
    )
    .await?;
    let res = state
        .commerce_catalog_service
        .map_offer_to_catalog(auth.user.id, req)
        .await?;
    Ok((StatusCode::CREATED, Json(res)))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/commerce/packages/{id}/sync-fields",
    tag = "commerce",
    security(("sessionBearer" = [])),
    params(("id" = Uuid, Path, description = "Canonical package ID")),
    responses(
        (status = 200, description = "Reconciled supplier-managed fields while preserving manual locks", body = SyncCanonicalFieldsResult),
        (status = 403, description = "Commerce write permission denied")
    )
)]
pub async fn sync_package_fields(
    State(state): State<AppState>,
    auth: AuthUser,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Write,
    )
    .await?;
    Ok(Json(
        state
            .commerce_catalog_service
            .sync_package_fields(auth.user.id, id)
            .await?,
    ))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/commerce/workspace",
    tag = "commerce",
    security(("sessionBearer" = [])),
    params(CurrencyQuery),
    responses(
        (status = 200, description = "Canonical products, packages, linked offers, and pricing preview", body = Vec<WorkspaceProductDto>),
        (status = 403, description = "Commerce read permission denied")
    )
)]
pub async fn get_workspace_catalog(
    State(state): State<AppState>,
    auth: AuthUser,
    Query(query): Query<CurrencyQuery>,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Read,
    )
    .await?;
    let currency = query.display_currency.as_deref().unwrap_or("YER");
    Ok(Json(
        state
            .commerce_catalog_service
            .list_workspace_catalog(currency)
            .await?,
    ))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/commerce/products",
    tag = "commerce",
    security(("sessionBearer" = [])),
    request_body = CreateCanonicalProductInput,
    responses(
        (status = 201, description = "Canonical product created in staging", body = CanonicalProductRecord),
        (status = 403, description = "Commerce write permission denied")
    )
)]
pub async fn create_product(
    State(state): State<AppState>,
    auth: AuthUser,
    Json(req): Json<CreateCanonicalProductInput>,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Write,
    )
    .await?;
    let created = state
        .commerce_catalog_service
        .create_product(auth.user.id, req)
        .await?;
    Ok((StatusCode::CREATED, Json(created)))
}

#[utoipa::path(
    put,
    path = "/api/v1/admin/commerce/products/{id}",
    tag = "commerce",
    security(("sessionBearer" = [])),
    params(("id" = Uuid, Path, description = "Canonical product ID")),
    request_body = UpdateCanonicalProductInput,
    responses(
        (status = 200, description = "Canonical product updated", body = CanonicalProductRecord),
        (status = 403, description = "Commerce write permission denied")
    )
)]
pub async fn update_product(
    State(state): State<AppState>,
    auth: AuthUser,
    Path(id): Path<Uuid>,
    Json(req): Json<UpdateCanonicalProductInput>,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Write,
    )
    .await?;
    Ok(Json(
        state
            .commerce_catalog_service
            .update_product(auth.user.id, id, req)
            .await?,
    ))
}

#[utoipa::path(
    delete,
    path = "/api/v1/admin/commerce/products/{id}",
    tag = "commerce",
    security(("sessionBearer" = [])),
    params(("id" = Uuid, Path, description = "Canonical product ID")),
    responses(
        (status = 204, description = "Canonical product deleted"),
        (status = 403, description = "Commerce write permission denied")
    )
)]
pub async fn delete_product(
    State(state): State<AppState>,
    auth: AuthUser,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Write,
    )
    .await?;
    state
        .commerce_catalog_service
        .delete_product(auth.user.id, id)
        .await?;
    Ok(StatusCode::NO_CONTENT)
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/commerce/packages",
    tag = "commerce",
    security(("sessionBearer" = [])),
    request_body = CreateCanonicalPackageInput,
    responses(
        (status = 201, description = "Canonical package created", body = CanonicalPackageRecord),
        (status = 403, description = "Commerce write permission denied")
    )
)]
pub async fn create_package(
    State(state): State<AppState>,
    auth: AuthUser,
    Json(req): Json<CreateCanonicalPackageInput>,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Write,
    )
    .await?;
    let created = state
        .commerce_catalog_service
        .create_package(auth.user.id, req)
        .await?;
    Ok((StatusCode::CREATED, Json(created)))
}

#[utoipa::path(
    put,
    path = "/api/v1/admin/commerce/packages/{id}",
    tag = "commerce",
    security(("sessionBearer" = [])),
    params(("id" = Uuid, Path, description = "Canonical package ID")),
    request_body = UpdateCanonicalPackageInput,
    responses(
        (status = 200, description = "Canonical package updated", body = CanonicalPackageRecord),
        (status = 403, description = "Commerce write permission denied")
    )
)]
pub async fn update_package(
    State(state): State<AppState>,
    auth: AuthUser,
    Path(id): Path<Uuid>,
    Json(req): Json<UpdateCanonicalPackageInput>,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Write,
    )
    .await?;
    Ok(Json(
        state
            .commerce_catalog_service
            .update_package(auth.user.id, id, req)
            .await?,
    ))
}

#[utoipa::path(
    delete,
    path = "/api/v1/admin/commerce/packages/{id}",
    tag = "commerce",
    security(("sessionBearer" = [])),
    params(("id" = Uuid, Path, description = "Canonical package ID")),
    responses(
        (status = 204, description = "Canonical package deleted"),
        (status = 403, description = "Commerce write permission denied")
    )
)]
pub async fn delete_package(
    State(state): State<AppState>,
    auth: AuthUser,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Write,
    )
    .await?;
    state
        .commerce_catalog_service
        .delete_package(auth.user.id, id)
        .await?;
    Ok(StatusCode::NO_CONTENT)
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/commerce/packages/{id}/links",
    tag = "commerce",
    security(("sessionBearer" = [])),
    params(("id" = Uuid, Path, description = "Canonical package ID")),
    request_body = AttachSupplierOfferInput,
    responses(
        (status = 201, description = "Supplier offer linked to package with compatibility verified", body = PackageSupplierLinkRecord),
        (status = 400, description = "Compatibility guard rejected offer"),
        (status = 403, description = "Commerce write permission denied")
    )
)]
pub async fn attach_supplier_offer(
    State(state): State<AppState>,
    auth: AuthUser,
    Path(id): Path<Uuid>,
    Json(req): Json<AttachSupplierOfferInput>,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Write,
    )
    .await?;
    let linked = state
        .commerce_catalog_service
        .attach_supplier_offer(auth.user.id, id, req)
        .await?;
    Ok((StatusCode::CREATED, Json(linked)))
}

#[utoipa::path(
    put,
    path = "/api/v1/admin/commerce/links/{id}",
    tag = "commerce",
    security(("sessionBearer" = [])),
    params(("id" = Uuid, Path, description = "Package supplier link ID")),
    request_body = UpdateSupplierLinkInput,
    responses(
        (status = 200, description = "Package supplier link role or priority updated", body = PackageSupplierLinkRecord),
        (status = 403, description = "Commerce write permission denied")
    )
)]
pub async fn update_supplier_link(
    State(state): State<AppState>,
    auth: AuthUser,
    Path(id): Path<Uuid>,
    Json(req): Json<UpdateSupplierLinkInput>,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Write,
    )
    .await?;
    Ok(Json(
        state
            .commerce_catalog_service
            .update_supplier_link(auth.user.id, id, req)
            .await?,
    ))
}

#[utoipa::path(
    delete,
    path = "/api/v1/admin/commerce/links/{id}",
    tag = "commerce",
    security(("sessionBearer" = [])),
    params(("id" = Uuid, Path, description = "Package supplier link ID")),
    responses(
        (status = 204, description = "Supplier link removed"),
        (status = 403, description = "Commerce write permission denied")
    )
)]
pub async fn detach_supplier_link(
    State(state): State<AppState>,
    auth: AuthUser,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Write,
    )
    .await?;
    state
        .commerce_catalog_service
        .detach_supplier_link(auth.user.id, id)
        .await?;
    Ok(StatusCode::NO_CONTENT)
}

// ─── Publish Preview, Explicit Approval & Versioned Rollback ─────────────────

#[utoipa::path(
    get,
    path = "/api/v1/admin/commerce/publish/preview",
    tag = "commerce",
    security(("sessionBearer" = [])),
    params(CurrencyQuery),
    responses(
        (status = 200, description = "Non-destructive staged vs active catalog diff and blocked diagnostics", body = PublishPreviewResult),
        (status = 403, description = "Commerce read permission denied")
    )
)]
pub async fn preview_publish_diff(
    State(state): State<AppState>,
    auth: AuthUser,
    Query(query): Query<CurrencyQuery>,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Read,
    )
    .await?;
    let currency = query.display_currency.as_deref().unwrap_or("YER");
    Ok(Json(
        state
            .commerce_catalog_service
            .preview_publish_diff(currency)
            .await?,
    ))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/commerce/publish/history",
    tag = "commerce",
    security(("sessionBearer" = [])),
    params(LimitQuery),
    responses(
        (status = 200, description = "Immutable storefront publish snapshot versions", body = Vec<PublishedSnapshotRecord>),
        (status = 403, description = "Commerce read permission denied")
    )
)]
pub async fn list_publish_history(
    State(state): State<AppState>,
    auth: AuthUser,
    Query(query): Query<LimitQuery>,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Read,
    )
    .await?;
    Ok(Json(
        state
            .commerce_catalog_service
            .list_published_snapshots(query.limit.unwrap_or(20))
            .await?,
    ))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/commerce/publish",
    tag = "commerce",
    security(("sessionBearer" = [])),
    request_body = PublishCatalogRequest,
    responses(
        (status = 201, description = "Approved snapshot published live", body = PublishedSnapshotRecord),
        (status = 400, description = "Catalog empty or failed publish readiness checks"),
        (status = 403, description = "Commerce publish permission or MFA required")
    )
)]
pub async fn publish_catalog(
    State(state): State<AppState>,
    auth: AuthUser,
    Json(req): Json<PublishCatalogRequest>,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Publish,
    )
    .await?;
    let currency = req.display_currency.as_deref().unwrap_or("YER");
    let snap = state
        .commerce_catalog_service
        .publish_catalog(auth.user.id, currency, req.notes)
        .await?;
    Ok((StatusCode::CREATED, Json(snap)))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/commerce/rollback",
    tag = "commerce",
    security(("sessionBearer" = [])),
    request_body = RollbackCatalogRequest,
    responses(
        (status = 200, description = "New snapshot created from prior immutable version", body = PublishedSnapshotRecord),
        (status = 403, description = "Commerce publish permission or MFA required"),
        (status = 404, description = "Target snapshot version not found")
    )
)]
pub async fn rollback_catalog(
    State(state): State<AppState>,
    auth: AuthUser,
    Json(req): Json<RollbackCatalogRequest>,
) -> Result<impl IntoResponse> {
    verify_commerce_access(
        &state.rbac_service,
        &auth.user,
        state.commerce_require_mfa,
        CommercePermission::Publish,
    )
    .await?;
    Ok(Json(
        state
            .commerce_catalog_service
            .rollback_catalog(auth.user.id, req.version, req.notes)
            .await?,
    ))
}

#[cfg(test)]
mod tests {
    use crate::http::openapi::ApiDoc;
    use utoipa::OpenApi;

    #[test]
    fn openapi_contains_all_commerce_paths_and_sanitized_public_contract() {
        let doc = ApiDoc::openapi();
        let json = serde_json::to_value(&doc).unwrap();
        let paths = json["paths"].as_object().unwrap();

        assert!(paths.contains_key("/api/v1/public/store/catalog"));
        assert!(paths.contains_key("/api/v1/admin/commerce/overview"));
        assert!(paths.contains_key("/api/v1/admin/commerce/accounts"));
        assert!(paths.contains_key("/api/v1/admin/commerce/accounts/test-connection"));
        assert!(paths.contains_key("/api/v1/admin/commerce/fx-rates/history"));
        assert!(paths.contains_key("/api/v1/admin/commerce/pricing/simulate"));
        assert!(paths.contains_key("/api/v1/admin/commerce/pricing/compare"));
        assert!(paths.contains_key("/api/v1/admin/commerce/catalog/import-storefront"));
        assert!(paths.contains_key("/api/v1/admin/commerce/catalog/map-offer"));
        assert!(paths.contains_key("/api/v1/admin/commerce/offers/{id}/mapping-suggestions"));
        assert!(paths.contains_key("/api/v1/admin/commerce/packages/{id}/sync-fields"));
        assert!(paths.contains_key("/api/v1/admin/commerce/publish"));
        assert!(paths.contains_key("/api/v1/admin/commerce/rollback"));

        // Ensure public store package schema never exposes supplier or financial internals
        let schemas = json["components"]["schemas"].as_object().unwrap();
        let public_pkg = schemas["PublicStorePackageDto"]["properties"]
            .as_object()
            .unwrap();
        assert!(!public_pkg.contains_key("wholesale_cost"));
        assert!(!public_pkg.contains_key("supplier_kind"));
        assert!(!public_pkg.contains_key("net_profit"));
        assert!(!public_pkg.contains_key("fx_rate_used"));
        assert!(!public_pkg.contains_key("pricing_snapshot_json"));
        assert!(!public_pkg.contains_key("api_key_ciphertext"));
    }
}
