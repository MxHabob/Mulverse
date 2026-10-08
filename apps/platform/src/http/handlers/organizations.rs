use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::response::IntoResponse;
use axum::Json;
use uuid::Uuid;

use crate::application::organizations::{
    AttachProductRequest, CreateOrganizationRequest, UpdateOrganizationRequest,
};
use crate::error::Result;
use crate::http::state::AppState;

pub async fn list_organizations(State(state): State<AppState>) -> Result<impl IntoResponse> {
    let orgs = state.org_service.list_organizations().await?;
    Ok(Json(orgs))
}

pub async fn get_organization(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let org = state.org_service.get_organization(id).await?;
    Ok(Json(org))
}

pub async fn create_organization(
    State(state): State<AppState>,
    Json(req): Json<CreateOrganizationRequest>,
) -> Result<impl IntoResponse> {
    let org = state.org_service.create_organization(req).await?;
    Ok((StatusCode::CREATED, Json(org)))
}

pub async fn update_organization(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<UpdateOrganizationRequest>,
) -> Result<impl IntoResponse> {
    let org = state.org_service.update_organization(id, req).await?;
    Ok(Json(org))
}

pub async fn attach_product_to_org(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<AttachProductRequest>,
) -> Result<impl IntoResponse> {
    let po = state.org_service.attach_product(id, req).await?;
    Ok((StatusCode::CREATED, Json(po)))
}

pub async fn list_org_products(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let pos = state.org_service.list_product_organizations_for_org(id).await?;
    Ok(Json(pos))
}
