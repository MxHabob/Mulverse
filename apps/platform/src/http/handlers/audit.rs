use axum::extract::{Path, Query, State};
use axum::response::IntoResponse;
use axum::Json;
use serde::Deserialize;
use uuid::Uuid;

use crate::error::Result;
use crate::http::state::AppState;

#[derive(Debug, Deserialize, utoipa::ToSchema, utoipa::IntoParams)]
pub struct AuditQuery {
    pub limit: Option<i64>,
    pub offset: Option<i64>,
}

pub async fn list_recent_audit(
    State(state): State<AppState>,
    Query(query): Query<AuditQuery>,
) -> Result<impl IntoResponse> {
    let events = state.audit_service.list_recent(query.limit, query.offset).await?;
    Ok(Json(events))
}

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
