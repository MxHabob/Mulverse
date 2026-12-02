use axum::Json;
use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::response::IntoResponse;
use uuid::Uuid;

use crate::application::licenses::{
    CreateLicenseRequest, LicenseDetails, RenewLicenseRequest, RevokeLicenseRequest,
    UpdateLicenseRequest,
};
use crate::domain::licenses::License;
use crate::error::Result;
use crate::http::state::AppState;

#[utoipa::path(
    post,
    path = "/api/v1/admin/licenses",
    tag = "licenses",
    request_body = CreateLicenseRequest,
    responses(
        (status = 201, description = "Commercial license created", body = LicenseDetails)
    )
)]
pub async fn create_license(
    State(state): State<AppState>,
    Json(req): Json<CreateLicenseRequest>,
) -> Result<impl IntoResponse> {
    let details = state.license_service.create_license(req).await?;
    Ok((StatusCode::CREATED, Json(details)))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/licenses/{id}",
    tag = "licenses",
    params(
        ("id" = Uuid, Path, description = "License ID")
    ),
    responses(
        (status = 200, description = "License details and entitlement grants", body = LicenseDetails),
        (status = 404, description = "License not found")
    )
)]
pub async fn get_license_details(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let details = state.license_service.get_license_details(id).await?;
    Ok(Json(details))
}

#[utoipa::path(
    put,
    path = "/api/v1/admin/licenses/{id}",
    tag = "licenses",
    params(
        ("id" = Uuid, Path, description = "License ID")
    ),
    request_body = UpdateLicenseRequest,
    responses(
        (status = 200, description = "Updated license and entitlement grants", body = LicenseDetails),
        (status = 404, description = "License not found")
    )
)]
pub async fn update_license(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<UpdateLicenseRequest>,
) -> Result<impl IntoResponse> {
    let details = state.license_service.update_license(id, req).await?;
    Ok(Json(details))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/licenses/{id}/revoke",
    tag = "licenses",
    params(
        ("id" = Uuid, Path, description = "License ID")
    ),
    request_body = RevokeLicenseRequest,
    responses(
        (status = 200, description = "License revoked", body = License)
    )
)]
pub async fn revoke_license(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<RevokeLicenseRequest>,
) -> Result<impl IntoResponse> {
    let license = state.license_service.revoke_license(id, req).await?;
    Ok(Json(license))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/licenses/{id}/suspend",
    tag = "licenses",
    params(
        ("id" = Uuid, Path, description = "License ID")
    ),
    responses(
        (status = 200, description = "License suspended", body = License)
    )
)]
pub async fn suspend_license(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let license = state.license_service.suspend_license(id, None).await?;
    Ok(Json(license))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/licenses/{id}/reactivate",
    operation_id = "reactivate_license",
    tag = "licenses",
    params(
        ("id" = Uuid, Path, description = "License ID")
    ),
    responses(
        (status = 200, description = "License reactivated", body = License)
    )
)]
pub async fn reactivate_license(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let license = state.license_service.reactivate_license(id).await?;
    Ok(Json(license))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/licenses/{id}/renew",
    tag = "licenses",
    params(
        ("id" = Uuid, Path, description = "License ID")
    ),
    request_body = RenewLicenseRequest,
    responses(
        (status = 200, description = "License renewed", body = License)
    )
)]
pub async fn renew_license(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<RenewLicenseRequest>,
) -> Result<impl IntoResponse> {
    let license = state.license_service.renew_license(id, req).await?;
    Ok(Json(license))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/applications/{application_id}/licenses",
    tag = "licenses",
    params(
        ("application_id" = Uuid, Path, description = "Application ID")
    ),
    responses(
        (status = 200, description = "List licenses for application", body = Vec<License>)
    )
)]
pub async fn list_licenses_by_application(
    State(state): State<AppState>,
    Path(application_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let licenses = state
        .license_service
        .list_by_application(application_id)
        .await?;
    Ok(Json(licenses))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/customers/{id}/licenses",
    tag = "licenses",
    params(
        ("id" = Uuid, Path, description = "Customer ID")
    ),
    responses(
        (status = 200, description = "List licenses for customer", body = Vec<License>)
    )
)]
pub async fn list_licenses_by_customer(
    State(state): State<AppState>,
    Path(customer_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let licenses = state.license_service.list_by_customer(customer_id).await?;
    Ok(Json(licenses))
}
