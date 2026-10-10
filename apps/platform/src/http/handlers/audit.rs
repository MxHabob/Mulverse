use axum::Json;
use axum::extract::{Path, Query, State};
use axum::response::IntoResponse;
use serde::Deserialize;
use uuid::Uuid;

use crate::domain::audit::AuditEvent;
use crate::error::Result;
use crate::http::state::AppState;

#[derive(Debug, Deserialize, utoipa::ToSchema, utoipa::IntoParams)]
#[into_params(parameter_in = Query)]
pub struct AuditQuery {
    pub limit: Option<i64>,
    pub offset: Option<i64>,
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/audit",
    tag = "audit",
    params(AuditQuery),
    responses(
        (status = 200, description = "Recent platform audit events", body = Vec<AuditEvent>)
    )
)]
pub async fn list_recent_audit(
    State(state): State<AppState>,
    Query(query): Query<AuditQuery>,
) -> Result<impl IntoResponse> {
    let events = state
        .audit_service
        .list_recent(query.limit, query.offset)
        .await?;
    Ok(Json(events))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/audit/products/{product_id}",
    tag = "audit",
    params(
        ("product_id" = Uuid, Path, description = "Product ID"),
        AuditQuery
    ),
    responses(
        (status = 200, description = "Audit trail for product", body = Vec<AuditEvent>)
    )
)]
pub async fn list_product_audit(
    State(state): State<AppState>,
    Path(product_id): Path<Uuid>,
    Query(query): Query<AuditQuery>,
) -> Result<impl IntoResponse> {
    let events = state
        .audit_service
        .list_by_product(product_id, query.limit, query.offset)
        .await?;
    Ok(Json(events))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/audit/organizations/{org_id}",
    tag = "audit",
    params(
        ("org_id" = Uuid, Path, description = "Organization ID"),
        AuditQuery
    ),
    responses(
        (status = 200, description = "Audit trail for organization", body = Vec<AuditEvent>)
    )
)]
pub async fn list_org_audit(
    State(state): State<AppState>,
    Path(org_id): Path<Uuid>,
    Query(query): Query<AuditQuery>,
) -> Result<impl IntoResponse> {
    let events = state
        .audit_service
        .list_by_organization(org_id, query.limit, query.offset)
        .await?;
    Ok(Json(events))
}
