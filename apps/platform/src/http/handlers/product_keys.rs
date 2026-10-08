use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::response::IntoResponse;
use axum::Json;
use uuid::Uuid;

use crate::application::product_keys::{GenerateKeyRequest, RevokeKeyRequest};
use crate::error::Result;
use crate::http::state::AppState;

pub async fn generate_key(
    State(state): State<AppState>,
    Path(product_id): Path<Uuid>,
    Json(req): Json<GenerateKeyRequest>,
) -> Result<impl IntoResponse> {
    let key_resp = state.product_key_service.generate_key(product_id, req).await?;
    Ok((StatusCode::CREATED, Json(key_resp)))
}

pub async fn get_key(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let key = state.product_key_service.get_key_by_id(id).await?;
    Ok(Json(key))
}

pub async fn revoke_key(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<RevokeKeyRequest>,
) -> Result<impl IntoResponse> {
    let key = state.product_key_service.revoke_key(id, req).await?;
    Ok(Json(key))
}

pub async fn list_keys_by_product(
    State(state): State<AppState>,
    Path(product_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let keys = state.product_key_service.list_by_product(product_id).await?;
    Ok(Json(keys))
}

pub async fn list_keys_by_org(
    State(state): State<AppState>,
    Path(org_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let keys = state.product_key_service.list_by_organization(org_id).await?;
    Ok(Json(keys))
}
