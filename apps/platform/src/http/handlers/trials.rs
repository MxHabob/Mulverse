use axum::Json;
use axum::extract::{Path, State};
use serde::Serialize;
use uuid::Uuid;

use crate::application::trials::{
    BindTrialOrganizationRequest, RefreshTrialRequest, RegisterTrialRequest, TrialDeviceDto,
    TrialRegistrationResponse, UpdateTrialStatusRequest,
};
use crate::error::Result;
use crate::http::middleware::auth::AuthUser;
use crate::http::state::AppState;

#[derive(Serialize, utoipa::ToSchema)]
pub struct TrialDevicesResponse {
    pub devices: Vec<TrialDeviceDto>,
}

#[utoipa::path(
    post,
    path = "/api/v1/public/trials/register",
    tag = "public",
    request_body = RegisterTrialRequest,
    responses(
        (status = 201, description = "Trial registered", body = TrialRegistrationResponse),
        (status = 403, description = "Device trial is revoked or device proof is invalid"),
        (status = 409, description = "Device already used its trial for another organization")
    )
)]
pub async fn register_trial(
    State(state): State<AppState>,
    Json(request): Json<RegisterTrialRequest>,
) -> Result<impl axum::response::IntoResponse> {
    let response = state.trial_service.register(request).await?;
    Ok((axum::http::StatusCode::CREATED, Json(response)))
}

#[utoipa::path(
    post,
    path = "/api/v1/public/trials/refresh",
    tag = "public",
    request_body = RefreshTrialRequest,
    responses(
        (status = 200, description = "Trial refreshed", body = TrialRegistrationResponse),
        (status = 403, description = "Trial is revoked or expired")
    )
)]
pub async fn refresh_trial(
    State(state): State<AppState>,
    Json(request): Json<RefreshTrialRequest>,
) -> Result<Json<TrialRegistrationResponse>> {
    Ok(Json(state.trial_service.refresh(request).await?))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/trials",
    tag = "trials",
    responses((status = 200, description = "Registered trial devices", body = TrialDevicesResponse))
)]
pub async fn list_trial_devices(
    _auth: AuthUser,
    State(state): State<AppState>,
) -> Result<Json<TrialDevicesResponse>> {
    Ok(Json(TrialDevicesResponse {
        devices: state.trial_service.list().await?,
    }))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/trials/{id}/revoke",
    tag = "trials",
    params(("id" = Uuid, Path, description = "Trial device ID")),
    responses((status = 200, description = "Trial device revoked", body = TrialDeviceDto))
)]
pub async fn revoke_trial_device(
    _auth: AuthUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<Json<TrialDeviceDto>> {
    Ok(Json(state.trial_service.revoke(id).await?))
}

#[utoipa::path(
    put,
    path = "/api/v1/admin/trials/{id}/status",
    tag = "trials",
    params(("id" = Uuid, Path, description = "Trial device ID")),
    request_body = UpdateTrialStatusRequest,
    responses((status = 200, description = "Trial device status updated", body = TrialDeviceDto))
)]
pub async fn update_trial_device_status(
    _auth: AuthUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(request): Json<UpdateTrialStatusRequest>,
) -> Result<Json<TrialDeviceDto>> {
    Ok(Json(
        state.trial_service.set_status(id, &request.status).await?,
    ))
}

#[utoipa::path(
    put,
    path = "/api/v1/admin/trials/{id}/organization",
    tag = "trials",
    params(("id" = Uuid, Path, description = "Trial device ID")),
    request_body = BindTrialOrganizationRequest,
    responses((status = 200, description = "Trial device organization assigned", body = TrialDeviceDto))
)]
pub async fn bind_trial_device_organization(
    _auth: AuthUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(request): Json<BindTrialOrganizationRequest>,
) -> Result<Json<TrialDeviceDto>> {
    Ok(Json(
        state
            .trial_service
            .bind_organization(id, request.organization_id)
            .await?,
    ))
}
