use axum::Json;
use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::response::IntoResponse;
use uuid::Uuid;

use crate::application::application_keys::{
    ClaimApplicationKeyRequest, ClaimApplicationKeyResponse, GenerateKeyRequest,
    GenerateKeysBatchRequest, GeneratedKeyResponse, RevokeKeyRequest, UpdateApplicationKeyRequest,
};
use crate::domain::application_keys::ApplicationKeyView;
use crate::error::Result;
use crate::http::state::AppState;

#[utoipa::path(
    post,
    path = "/api/v1/public/keys/claim",
    tag = "public",
    request_body = ClaimApplicationKeyRequest,
    responses(
        (status = 200, description = "Application key claimed for the customer", body = ClaimApplicationKeyResponse),
        (status = 404, description = "Application key not found"),
        (status = 409, description = "Application key has already been assigned")
    )
)]
pub async fn claim_key(
    State(state): State<AppState>,
    Json(req): Json<ClaimApplicationKeyRequest>,
) -> Result<impl IntoResponse> {
    Ok(Json(state.application_key_service.claim_key(req).await?))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/applications/{application_id}/keys",
    tag = "keys",
    params(
        ("application_id" = Uuid, Path, description = "Application ID")
    ),
    request_body = GenerateKeyRequest,
    responses(
        (status = 201, description = "Generated application key and secret", body = GeneratedKeyResponse)
    )
)]
pub async fn generate_key(
    State(state): State<AppState>,
    Path(application_id): Path<Uuid>,
    Json(req): Json<GenerateKeyRequest>,
) -> Result<impl IntoResponse> {
    let key_resp = state
        .application_key_service
        .generate_key(application_id, req)
        .await?;
    Ok((StatusCode::CREATED, Json(key_resp)))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/applications/{application_id}/keys/batch",
    operation_id = "generate_keys_batch",
    tag = "keys",
    params(
        ("application_id" = Uuid, Path, description = "Application ID")
    ),
    request_body = GenerateKeysBatchRequest,
    responses(
        (status = 201, description = "Batch of application keys generated", body = Vec<GeneratedKeyResponse>)
    )
)]
pub async fn generate_keys_batch(
    State(state): State<AppState>,
    Path(application_id): Path<Uuid>,
    Json(req): Json<GenerateKeysBatchRequest>,
) -> Result<impl IntoResponse> {
    let resp = state
        .application_key_service
        .generate_keys_batch(application_id, req)
        .await?;
    Ok((StatusCode::CREATED, Json(resp)))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/keys/{id}",
    tag = "keys",
    params(
        ("id" = Uuid, Path, description = "Key ID")
    ),
    responses(
        (status = 200, description = "Application key metadata", body = ApplicationKeyView),
        (status = 404, description = "Key not found")
    )
)]
pub async fn get_key(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let key = state.application_key_service.get_key_by_id(id).await?;
    Ok(Json(ApplicationKeyView::from(key)))
}

#[utoipa::path(
    put,
    path = "/api/v1/admin/keys/{id}",
    tag = "keys",
    params(("id" = Uuid, Path, description = "Key ID")),
    request_body = UpdateApplicationKeyRequest,
    responses(
        (status = 200, description = "Application key updated", body = ApplicationKeyView),
        (status = 409, description = "Activated keys cannot be edited")
    )
)]
pub async fn update_key(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<UpdateApplicationKeyRequest>,
) -> Result<impl IntoResponse> {
    Ok(Json(ApplicationKeyView::from(
        state.application_key_service.update_key(id, req).await?,
    )))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/keys/{id}/revoke",
    tag = "keys",
    params(
        ("id" = Uuid, Path, description = "Key ID")
    ),
    request_body = RevokeKeyRequest,
    responses(
        (status = 200, description = "Key revoked", body = ApplicationKeyView)
    )
)]
pub async fn revoke_key(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<RevokeKeyRequest>,
) -> Result<impl IntoResponse> {
    let key = state.application_key_service.revoke_key(id, req).await?;
    Ok(Json(ApplicationKeyView::from(key)))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/applications/{application_id}/keys",
    tag = "keys",
    params(
        ("application_id" = Uuid, Path, description = "Application ID")
    ),
    responses(
        (status = 200, description = "List application keys for application", body = Vec<ApplicationKeyView>)
    )
)]
pub async fn list_keys_by_application(
    State(state): State<AppState>,
    Path(application_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let keys = state
        .application_key_service
        .list_by_application(application_id)
        .await?;
    Ok(Json(keys))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/customers/{id}/keys",
    tag = "keys",
    params(
        ("id" = Uuid, Path, description = "Customer ID")
    ),
    responses(
        (status = 200, description = "List application keys for customer", body = Vec<ApplicationKeyView>)
    )
)]
pub async fn list_keys_by_customer(
    State(state): State<AppState>,
    Path(customer_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let keys = state
        .application_key_service
        .list_by_customer(customer_id)
        .await?;
    Ok(Json(
        keys.into_iter()
            .map(ApplicationKeyView::from)
            .collect::<Vec<_>>(),
    ))
}
