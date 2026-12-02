use axum::Json;
use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::response::IntoResponse;
use uuid::Uuid;

use crate::application::entitlements::{
    CreateEntitlementRequest, CreateLimitRequest, UpdateEntitlementRequest, UpdateLimitRequest,
};
use crate::domain::entitlements::{EntitlementDefinition, LimitDefinition};
use crate::error::Result;
use crate::http::state::AppState;

#[utoipa::path(
    get,
    path = "/api/v1/admin/applications/{application_id}/entitlements",
    tag = "entitlements",
    params(
        ("application_id" = Uuid, Path, description = "Application ID")
    ),
    responses(
        (status = 200, description = "List entitlement definitions for application", body = Vec<EntitlementDefinition>)
    )
)]
pub async fn list_entitlements(
    State(state): State<AppState>,
    Path(application_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let ents = state
        .entitlement_service
        .list_entitlements(application_id)
        .await?;
    Ok(Json(ents))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/applications/{application_id}/entitlements",
    tag = "entitlements",
    params(
        ("application_id" = Uuid, Path, description = "Application ID")
    ),
    request_body = CreateEntitlementRequest,
    responses(
        (status = 201, description = "Entitlement definition created", body = EntitlementDefinition)
    )
)]
pub async fn create_entitlement(
    State(state): State<AppState>,
    Path(application_id): Path<Uuid>,
    Json(req): Json<CreateEntitlementRequest>,
) -> Result<impl IntoResponse> {
    let ent = state
        .entitlement_service
        .create_entitlement(application_id, req)
        .await?;
    Ok((StatusCode::CREATED, Json(ent)))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/entitlements/{id}",
    tag = "entitlements",
    params(
        ("id" = Uuid, Path, description = "Entitlement ID")
    ),
    responses(
        (status = 200, description = "Entitlement definition details", body = EntitlementDefinition),
        (status = 404, description = "Entitlement not found")
    )
)]
pub async fn get_entitlement(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let ent = state.entitlement_service.get_entitlement(id).await?;
    Ok(Json(ent))
}

#[utoipa::path(
    put,
    path = "/api/v1/admin/entitlements/{id}",
    tag = "entitlements",
    params(
        ("id" = Uuid, Path, description = "Entitlement ID")
    ),
    request_body = UpdateEntitlementRequest,
    responses(
        (status = 200, description = "Entitlement definition updated", body = EntitlementDefinition)
    )
)]
pub async fn update_entitlement(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<UpdateEntitlementRequest>,
) -> Result<impl IntoResponse> {
    let ent = state
        .entitlement_service
        .update_entitlement(id, req)
        .await?;
    Ok(Json(ent))
}

#[utoipa::path(
    delete,
    path = "/api/v1/admin/entitlements/{id}",
    tag = "entitlements",
    params(
        ("id" = Uuid, Path, description = "Entitlement ID")
    ),
    responses(
        (status = 204, description = "Entitlement deleted"),
        (status = 404, description = "Entitlement not found"),
        (status = 409, description = "Entitlement is assigned to existing licenses")
    )
)]
pub async fn delete_entitlement(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    state.entitlement_service.delete_entitlement(id).await?;
    Ok(StatusCode::NO_CONTENT)
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/applications/{application_id}/limits",
    tag = "entitlements",
    params(
        ("application_id" = Uuid, Path, description = "Application ID")
    ),
    responses(
        (status = 200, description = "List limit definitions for application", body = Vec<LimitDefinition>)
    )
)]
pub async fn list_limits(
    State(state): State<AppState>,
    Path(application_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let limits = state
        .entitlement_service
        .list_limits(application_id)
        .await?;
    Ok(Json(limits))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/applications/{application_id}/limits",
    tag = "entitlements",
    params(
        ("application_id" = Uuid, Path, description = "Application ID")
    ),
    request_body = CreateLimitRequest,
    responses(
        (status = 201, description = "Limit definition created", body = LimitDefinition)
    )
)]
pub async fn create_limit(
    State(state): State<AppState>,
    Path(application_id): Path<Uuid>,
    Json(req): Json<CreateLimitRequest>,
) -> Result<impl IntoResponse> {
    let limit = state
        .entitlement_service
        .create_limit(application_id, req)
        .await?;
    Ok((StatusCode::CREATED, Json(limit)))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/limits/{id}",
    tag = "entitlements",
    params(
        ("id" = Uuid, Path, description = "Limit ID")
    ),
    responses(
        (status = 200, description = "Limit definition details", body = LimitDefinition),
        (status = 404, description = "Limit not found")
    )
)]
pub async fn get_limit(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let limit = state.entitlement_service.get_limit(id).await?;
    Ok(Json(limit))
}

#[utoipa::path(
    put,
    path = "/api/v1/admin/limits/{id}",
    tag = "entitlements",
    params(
        ("id" = Uuid, Path, description = "Limit ID")
    ),
    request_body = UpdateLimitRequest,
    responses(
        (status = 200, description = "Limit definition updated", body = LimitDefinition)
    )
)]
pub async fn update_limit(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<UpdateLimitRequest>,
) -> Result<impl IntoResponse> {
    let limit = state.entitlement_service.update_limit(id, req).await?;
    Ok(Json(limit))
}

#[utoipa::path(
    delete,
    path = "/api/v1/admin/limits/{id}",
    tag = "entitlements",
    params(
        ("id" = Uuid, Path, description = "Limit ID")
    ),
    responses(
        (status = 204, description = "Limit deleted"),
        (status = 404, description = "Limit not found"),
        (status = 409, description = "Limit is assigned to existing licenses or plans")
    )
)]
pub async fn delete_limit(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    state.entitlement_service.delete_limit(id).await?;
    Ok(StatusCode::NO_CONTENT)
}
