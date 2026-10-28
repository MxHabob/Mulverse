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
    path = "/api/v1/admin/audit/applications/{application_id}",
    tag = "audit",
    params(
        ("application_id" = Uuid, Path, description = "Application ID"),
        AuditQuery
    ),
    responses(
        (status = 200, description = "Audit trail for application", body = Vec<AuditEvent>)
    )
)]
pub async fn list_application_audit(
    State(state): State<AppState>,
    Path(application_id): Path<Uuid>,
    Query(query): Query<AuditQuery>,
) -> Result<impl IntoResponse> {
    let events = state
        .audit_service
        .list_by_application(application_id, query.limit, query.offset)
        .await?;
    Ok(Json(events))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/audit/customers/{customer_id}",
    tag = "audit",
    params(
        ("customer_id" = Uuid, Path, description = "Customer ID"),
        AuditQuery
    ),
    responses(
        (status = 200, description = "Audit trail for customer", body = Vec<AuditEvent>)
    )
)]
pub async fn list_org_audit(
    State(state): State<AppState>,
    Path(customer_id): Path<Uuid>,
    Query(query): Query<AuditQuery>,
) -> Result<impl IntoResponse> {
    let events = state
        .audit_service
        .list_by_customer(customer_id, query.limit, query.offset)
        .await?;
    Ok(Json(events))
}
