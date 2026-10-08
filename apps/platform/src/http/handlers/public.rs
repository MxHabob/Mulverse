use axum::extract::{Query, State};
use axum::http::StatusCode;
use axum::response::IntoResponse;
use axum::Json;
use serde::Serialize;

use crate::application::activations::{ActivateRequest, DeactivateRequest, VerifyOrRefreshRequest};
use crate::application::releases::CheckUpdateRequest;
use crate::error::Result;
use crate::http::state::AppState;

#[derive(Serialize, utoipa::ToSchema)]
pub struct PublicKeyResponse {
    pub kid: String,
    pub algorithm: String,
    pub public_key_b64: String,
}

pub async fn get_active_public_key(State(state): State<AppState>) -> Result<impl IntoResponse> {
    let (kid, public_key_b64) = state.signing_service.get_active_public_key().await?;
    Ok(Json(PublicKeyResponse {
        kid,
        algorithm: "Ed25519".to_string(),
        public_key_b64,
    }))
}

pub async fn public_activate(
    State(state): State<AppState>,
    Json(req): Json<ActivateRequest>,
) -> Result<impl IntoResponse> {
    let resp = state.activation_service.activate(req).await?;
    Ok((StatusCode::CREATED, Json(resp)))
}

pub async fn public_refresh(
    State(state): State<AppState>,
    Json(req): Json<VerifyOrRefreshRequest>,
) -> Result<impl IntoResponse> {
    let resp = state.activation_service.verify_or_refresh(req).await?;
    Ok(Json(resp))
}

pub async fn public_deactivate(
    State(state): State<AppState>,
    Json(req): Json<DeactivateRequest>,
) -> Result<impl IntoResponse> {
    let resp = state.activation_service.deactivate(req).await?;
    Ok(Json(resp))
}

pub async fn public_check_updates(
    State(state): State<AppState>,
    Query(req): Query<CheckUpdateRequest>,
) -> Result<impl IntoResponse> {
    let resp = state.release_service.check_for_updates(req).await?;
    Ok(Json(resp))
}
