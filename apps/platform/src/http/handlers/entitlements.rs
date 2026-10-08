use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::response::IntoResponse;
use axum::Json;
use uuid::Uuid;

use crate::application::entitlements::{
    CreateEntitlementRequest, CreateLimitRequest, UpdateEntitlementRequest, UpdateLimitRequest,
};
use crate::error::Result;
use crate::http::state::AppState;

pub async fn list_entitlements(
    State(state): State<AppState>,
    Path(product_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let ents = state.entitlement_service.list_entitlements(product_id).await?;
    Ok(Json(ents))
}

pub async fn create_entitlement(
    State(state): State<AppState>,
    Path(product_id): Path<Uuid>,
    Json(req): Json<CreateEntitlementRequest>,
) -> Result<impl IntoResponse> {
    let ent = state.entitlement_service.create_entitlement(product_id, req).await?;
    Ok((StatusCode::CREATED, Json(ent)))
}

pub async fn get_entitlement(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let ent = state.entitlement_service.get_entitlement(id).await?;
    Ok(Json(ent))
}

pub async fn update_entitlement(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<UpdateEntitlementRequest>,
) -> Result<impl IntoResponse> {
    let ent = state.entitlement_service.update_entitlement(id, req).await?;
    Ok(Json(ent))
}

pub async fn list_limits(
    State(state): State<AppState>,
    Path(product_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let limits = state.entitlement_service.list_limits(product_id).await?;
    Ok(Json(limits))
}

pub async fn create_limit(
    State(state): State<AppState>,
    Path(product_id): Path<Uuid>,
    Json(req): Json<CreateLimitRequest>,
) -> Result<impl IntoResponse> {
    let limit = state.entitlement_service.create_limit(product_id, req).await?;
    Ok((StatusCode::CREATED, Json(limit)))
}

pub async fn get_limit(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let limit = state.entitlement_service.get_limit(id).await?;
    Ok(Json(limit))
}

pub async fn update_limit(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<UpdateLimitRequest>,
) -> Result<impl IntoResponse> {
    let limit = state.entitlement_service.update_limit(id, req).await?;
    Ok(Json(limit))
}
