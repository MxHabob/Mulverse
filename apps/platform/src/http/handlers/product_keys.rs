use axum::Json;
use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::response::IntoResponse;
use uuid::Uuid;

use crate::application::product_keys::{
    ClaimProductKeyRequest, ClaimProductKeyResponse, GenerateKeyRequest, GeneratedKeyResponse,
    RevokeKeyRequest, UpdateProductKeyRequest,
};
use crate::domain::product_keys::ProductKey;
use crate::error::Result;
use crate::http::state::AppState;

#[utoipa::path(
    post,
    path = "/api/v1/public/keys/claim",
    tag = "public",
    request_body = ClaimProductKeyRequest,
    responses(
        (status = 200, description = "Product key claimed for the organization", body = ClaimProductKeyResponse),
        (status = 404, description = "Product key not found"),
        (status = 409, description = "Product key has already been assigned")
    )
)]
pub async fn claim_key(
    State(state): State<AppState>,
    Json(req): Json<ClaimProductKeyRequest>,
) -> Result<impl IntoResponse> {
    Ok(Json(state.product_key_service.claim_key(req).await?))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/products/{product_id}/keys",
    tag = "keys",
    params(
        ("product_id" = Uuid, Path, description = "Product ID")
    ),
    request_body = GenerateKeyRequest,
    responses(
        (status = 201, description = "Generated product key and secret", body = GeneratedKeyResponse)
    )
)]
pub async fn generate_key(
    State(state): State<AppState>,
    Path(product_id): Path<Uuid>,
    Json(req): Json<GenerateKeyRequest>,
) -> Result<impl IntoResponse> {
    let key_resp = state
        .product_key_service
        .generate_key(product_id, req)
        .await?;
    Ok((StatusCode::CREATED, Json(key_resp)))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/keys/{id}",
    tag = "keys",
    params(
        ("id" = Uuid, Path, description = "Key ID")
    ),
    responses(
        (status = 200, description = "Product key metadata", body = ProductKey),
        (status = 404, description = "Key not found")
    )
)]
pub async fn get_key(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let key = state.product_key_service.get_key_by_id(id).await?;
    Ok(Json(key))
}

#[utoipa::path(
    put,
    path = "/api/v1/admin/keys/{id}",
    tag = "keys",
    params(("id" = Uuid, Path, description = "Key ID")),
    request_body = UpdateProductKeyRequest,
    responses(
        (status = 200, description = "Product key updated", body = ProductKey),
        (status = 409, description = "Activated keys cannot be edited")
    )
)]
pub async fn update_key(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<UpdateProductKeyRequest>,
) -> Result<impl IntoResponse> {
    Ok(Json(state.product_key_service.update_key(id, req).await?))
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
        (status = 200, description = "Key revoked", body = ProductKey)
    )
)]
pub async fn revoke_key(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<RevokeKeyRequest>,
) -> Result<impl IntoResponse> {
    let key = state.product_key_service.revoke_key(id, req).await?;
    Ok(Json(key))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/products/{product_id}/keys",
    tag = "keys",
    params(
        ("product_id" = Uuid, Path, description = "Product ID")
    ),
    responses(
        (status = 200, description = "List product keys for product", body = Vec<ProductKey>)
    )
)]
pub async fn list_keys_by_product(
    State(state): State<AppState>,
    Path(product_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let keys = state
        .product_key_service
        .list_by_product(product_id)
        .await?;
    Ok(Json(keys))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/organizations/{id}/keys",
    tag = "keys",
    params(
        ("id" = Uuid, Path, description = "Organization ID")
    ),
    responses(
        (status = 200, description = "List product keys for organization", body = Vec<ProductKey>)
    )
)]
pub async fn list_keys_by_org(
    State(state): State<AppState>,
    Path(org_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let keys = state
        .product_key_service
        .list_by_organization(org_id)
        .await?;
    Ok(Json(keys))
}
