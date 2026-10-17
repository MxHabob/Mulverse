use axum::Json;
use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::response::IntoResponse;
use uuid::Uuid;

use crate::application::organizations::{
    AttachProductRequest, CreateOrganizationRequest, UpdateOrganizationRequest,
};
use crate::domain::organizations::{Organization, ProductOrganization};
use crate::error::Result;
use crate::http::state::AppState;

#[utoipa::path(
    get,
    path = "/api/v1/admin/organizations",
    tag = "organizations",
    responses(
        (status = 200, description = "List registered organizations", body = Vec<Organization>)
    )
)]
pub async fn list_organizations(State(state): State<AppState>) -> Result<impl IntoResponse> {
    let orgs = state.org_service.list_organizations().await?;
    Ok(Json(orgs))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/organizations/{id}",
    tag = "organizations",
    params(
        ("id" = Uuid, Path, description = "Organization ID")
    ),
    responses(
        (status = 200, description = "Organization details", body = Organization),
        (status = 404, description = "Organization not found")
    )
)]
pub async fn get_organization(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let org = state.org_service.get_organization(id).await?;
    Ok(Json(org))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/organizations",
    tag = "organizations",
    request_body = CreateOrganizationRequest,
    responses(
        (status = 201, description = "Organization created", body = Organization),
        (status = 409, description = "Organization slug already exists")
    )
)]
pub async fn create_organization(
    State(state): State<AppState>,
    Json(req): Json<CreateOrganizationRequest>,
) -> Result<impl IntoResponse> {
    let org = state.org_service.create_organization(req).await?;
    Ok((StatusCode::CREATED, Json(org)))
}

#[utoipa::path(
    put,
    path = "/api/v1/admin/organizations/{id}",
    tag = "organizations",
    params(
        ("id" = Uuid, Path, description = "Organization ID")
    ),
    request_body = UpdateOrganizationRequest,
    responses(
        (status = 200, description = "Organization updated", body = Organization),
        (status = 404, description = "Organization not found"),
        (status = 409, description = "Organization slug already exists")
    )
)]
pub async fn update_organization(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<UpdateOrganizationRequest>,
) -> Result<impl IntoResponse> {
    let org = state.org_service.update_organization(id, req).await?;
    Ok(Json(org))
}

#[utoipa::path(
    delete,
    path = "/api/v1/admin/organizations/{id}",
    tag = "organizations",
    params(("id" = Uuid, Path, description = "Organization ID")),
    responses(
        (status = 200, description = "Organization and its organization-scoped data permanently deleted; audit history retained", body = Organization),
        (status = 404, description = "Organization not found")
    )
)]
pub async fn delete_organization(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let org = state.org_service.delete_organization(id).await?;
    Ok(Json(org))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/organizations/{id}/products",
    tag = "organizations",
    params(
        ("id" = Uuid, Path, description = "Organization ID")
    ),
    request_body = AttachProductRequest,
    responses(
        (status = 201, description = "Product attached to organization", body = ProductOrganization)
    )
)]
pub async fn attach_product_to_org(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<AttachProductRequest>,
) -> Result<impl IntoResponse> {
    let po = state.org_service.attach_product(id, req).await?;
    Ok((StatusCode::CREATED, Json(po)))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/organizations/{id}/products",
    tag = "organizations",
    params(
        ("id" = Uuid, Path, description = "Organization ID")
    ),
    responses(
        (status = 200, description = "List organization product attachments", body = Vec<ProductOrganization>)
    )
)]
pub async fn list_org_products(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let pos = state
        .org_service
        .list_product_organizations_for_org(id)
        .await?;
    Ok(Json(pos))
}
