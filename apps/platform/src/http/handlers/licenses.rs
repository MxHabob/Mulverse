use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::response::IntoResponse;
use axum::Json;
use uuid::Uuid;

use crate::application::licenses::{
    CreateLicenseRequest, RenewLicenseRequest, RevokeLicenseRequest,
};
use crate::error::Result;
use crate::http::state::AppState;

pub async fn create_license(
    State(state): State<AppState>,
    Json(req): Json<CreateLicenseRequest>,
) -> Result<impl IntoResponse> {
    let details = state.license_service.create_license(req).await?;
    Ok((StatusCode::CREATED, Json(details)))
}

pub async fn get_license_details(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let details = state.license_service.get_license_details(id).await?;
    Ok(Json(details))
}

pub async fn revoke_license(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<RevokeLicenseRequest>,
) -> Result<impl IntoResponse> {
    let license = state.license_service.revoke_license(id, req).await?;
    Ok(Json(license))
}

pub async fn suspend_license(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let license = state.license_service.suspend_license(id, None).await?;
    Ok(Json(license))
}

pub async fn renew_license(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<RenewLicenseRequest>,
) -> Result<impl IntoResponse> {
    let license = state.license_service.renew_license(id, req).await?;
    Ok(Json(license))
}

pub async fn list_licenses_by_product(
    State(state): State<AppState>,
    Path(product_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let licenses = state.license_service.list_by_product(product_id).await?;
    Ok(Json(licenses))
}

pub async fn list_licenses_by_org(
    State(state): State<AppState>,
    Path(org_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let licenses = state.license_service.list_by_organization(org_id).await?;
    Ok(Json(licenses))
}
