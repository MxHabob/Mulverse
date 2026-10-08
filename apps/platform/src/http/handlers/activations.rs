use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::response::IntoResponse;
use axum::Json;
use uuid::Uuid;

use crate::application::activations::{ActivateRequest, ActivationResponse, DeactivateRequest, VerifyOrRefreshRequest};
use crate::domain::activations::Activation;
use crate::error::Result;
use crate::http::state::AppState;

pub async fn activate_client(
    State(state): State<AppState>,
    Json(req): Json<ActivateRequest>,
) -> Result<impl IntoResponse> {
    let resp = state.activation_service.activate(req).await?;
    Ok((StatusCode::CREATED, Json(resp)))
}

pub async fn deactivate_client(
    State(state): State<AppState>,
    Json(req): Json<DeactivateRequest>,
) -> Result<impl IntoResponse> {
    let act = state.activation_service.deactivate(req).await?;
    Ok(Json(act))
}

pub async fn refresh_activation(
    State(state): State<AppState>,
    Json(req): Json<VerifyOrRefreshRequest>,
) -> Result<impl IntoResponse> {
    let resp = state.activation_service.verify_or_refresh(req).await?;
    Ok(Json(resp))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/licenses/{id}/activations",
    tag = "activations",
    params(
        ("id" = Uuid, Path, description = "License ID")
    ),
    responses(
        (status = 200, description = "List activations for license", body = Vec<Activation>)
    )
)]
pub async fn list_activations_by_license(
    State(state): State<AppState>,
    Path(license_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let acts = state.activation_service.list_by_license(license_id).await?;
    Ok(Json(acts))
}
