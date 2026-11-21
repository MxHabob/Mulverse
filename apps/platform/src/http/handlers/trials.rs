use axum::Json;
use axum::extract::{Path, Query, State};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::application::trials::{
    RefreshTrialRequest, RegisterTrialRequest, TrialChallengeDto, TrialDeviceDto,
    TrialRegistrationResponse, UpdateTrialCustomerRequest, UpdateTrialStatusRequest,
};
use crate::error::{AppError, Result};
use crate::http::middleware::auth::AuthUser;
use crate::http::state::AppState;

#[derive(Serialize, utoipa::ToSchema)]
pub struct TrialDevicesResponse {
    pub devices: Vec<TrialDeviceDto>,
}

#[derive(Debug, Deserialize, utoipa::IntoParams)]
#[into_params(parameter_in = Query)]
pub struct TrialDevicesQuery {
    pub application_id: Option<Uuid>,
}

#[utoipa::path(
    post,
    path = "/api/v1/public/trials/challenge",
    tag = "public",
    responses((status = 200, description = "Short-lived, single-use trial challenge", body = TrialChallengeDto))
)]
pub async fn create_trial_challenge(
    State(state): State<AppState>,
) -> Result<Json<TrialChallengeDto>> {
    Ok(Json(state.trial_service.issue_challenge().await?))
}

#[utoipa::path(
    post,
    path = "/api/v1/public/trials/register",
    tag = "public",
    request_body = RegisterTrialRequest,
    responses(
        (status = 201, description = "Trial registered", body = TrialRegistrationResponse),
        (status = 403, description = "Device trial is revoked or device proof is invalid"),
        (status = 409, description = "Device already used its trial for another customer")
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
    params(TrialDevicesQuery),
    responses((status = 200, description = "Registered trial devices", body = TrialDevicesResponse))
)]
pub async fn list_trial_devices(
    auth: AuthUser,
    State(state): State<AppState>,
    Query(query): Query<TrialDevicesQuery>,
) -> Result<Json<TrialDevicesResponse>> {
    require_trial_admin(&state, &auth).await?;
    Ok(Json(TrialDevicesResponse {
        devices: state.trial_service.list(query.application_id).await?,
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
    auth: AuthUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<Json<TrialDeviceDto>> {
    require_trial_admin(&state, &auth).await?;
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
    auth: AuthUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(request): Json<UpdateTrialStatusRequest>,
) -> Result<Json<TrialDeviceDto>> {
    require_trial_admin(&state, &auth).await?;
    Ok(Json(
        state.trial_service.set_status(id, &request.status).await?,
    ))
}

#[utoipa::path(
    put,
    path = "/api/v1/admin/trials/{id}/customer",
    tag = "trials",
    params(("id" = Uuid, Path, description = "Trial device ID")),
    request_body = UpdateTrialCustomerRequest,
    responses((status = 200, description = "Trial customer assignment updated", body = TrialDeviceDto))
)]
pub async fn update_trial_device_customer(
    auth: AuthUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(request): Json<UpdateTrialCustomerRequest>,
) -> Result<Json<TrialDeviceDto>> {
    require_trial_admin(&state, &auth).await?;
    Ok(Json(
        state
            .trial_service
            .set_customer(id, request.customer_id)
            .await?,
    ))
}

async fn require_trial_admin(state: &AppState, auth: &AuthUser) -> Result<()> {
    if state
        .rbac_service
        .user_can_manage_platform_trials(auth.user.id)
        .await?
    {
        Ok(())
    } else {
        Err(AppError::forbidden(
            "The rbac:manage permission is required to administer trial devices",
        ))
    }
}
