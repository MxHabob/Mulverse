use axum::Json;
use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::response::IntoResponse;
use uuid::Uuid;

use crate::application::customers::{
    AttachApplicationRequest, CreateCustomerRequest, UpdateCustomerRequest,
};
use crate::domain::customers::{ApplicationCustomer, Customer};
use crate::error::Result;
use crate::http::state::AppState;

#[utoipa::path(
    get,
    path = "/api/v1/admin/customers",
    tag = "customers",
    responses(
        (status = 200, description = "List registered customers", body = Vec<Customer>)
    )
)]
pub async fn list_customers(State(state): State<AppState>) -> Result<impl IntoResponse> {
    let orgs = state.org_service.list_customers().await?;
    Ok(Json(orgs))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/customers/{id}",
    tag = "customers",
    params(
        ("id" = Uuid, Path, description = "Customer ID")
    ),
    responses(
        (status = 200, description = "Customer details", body = Customer),
        (status = 404, description = "Customer not found")
    )
)]
pub async fn get_customer(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let org = state.org_service.get_customer(id).await?;
    Ok(Json(org))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/customers",
    tag = "customers",
    request_body = CreateCustomerRequest,
    responses(
        (status = 201, description = "Customer created", body = Customer),
        (status = 409, description = "Customer slug already exists")
    )
)]
pub async fn create_customer(
    State(state): State<AppState>,
    Json(req): Json<CreateCustomerRequest>,
) -> Result<impl IntoResponse> {
    let org = state.org_service.create_customer(req).await?;
    Ok((StatusCode::CREATED, Json(org)))
}

#[utoipa::path(
    put,
    path = "/api/v1/admin/customers/{id}",
    tag = "customers",
    params(
        ("id" = Uuid, Path, description = "Customer ID")
    ),
    request_body = UpdateCustomerRequest,
    responses(
        (status = 200, description = "Customer updated", body = Customer),
        (status = 404, description = "Customer not found"),
        (status = 409, description = "Customer slug already exists")
    )
)]
pub async fn update_customer(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<UpdateCustomerRequest>,
) -> Result<impl IntoResponse> {
    let org = state.org_service.update_customer(id, req).await?;
    Ok(Json(org))
}

#[utoipa::path(
    delete,
    path = "/api/v1/admin/customers/{id}",
    tag = "customers",
    params(("id" = Uuid, Path, description = "Customer ID")),
    responses(
        (status = 200, description = "Customer and its customer-scoped data permanently deleted; audit history retained", body = Customer),
        (status = 404, description = "Customer not found")
    )
)]
pub async fn delete_customer(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let org = state.org_service.delete_customer(id).await?;
    Ok(Json(org))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/customers/{id}/applications",
    tag = "customers",
    params(
        ("id" = Uuid, Path, description = "Customer ID")
    ),
    request_body = AttachApplicationRequest,
    responses(
        (status = 201, description = "Application attached to customer", body = ApplicationCustomer)
    )
)]
pub async fn attach_application_to_org(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(req): Json<AttachApplicationRequest>,
) -> Result<impl IntoResponse> {
    let po = state.org_service.attach_application(id, req).await?;
    Ok((StatusCode::CREATED, Json(po)))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/customers/{id}/applications",
    tag = "customers",
    params(
        ("id" = Uuid, Path, description = "Customer ID")
    ),
    responses(
        (status = 200, description = "List customer application attachments", body = Vec<ApplicationCustomer>)
    )
)]
pub async fn list_org_applications(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let pos = state
        .org_service
        .list_application_customers_for_customer(id)
        .await?;
    Ok(Json(pos))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/applications/{application_id}/customers",
    tag = "customers",
    params(("application_id" = Uuid, Path, description = "Application ID")),
    responses(
        (status = 200, description = "List customers attached to an application", body = Vec<ApplicationCustomer>),
        (status = 404, description = "Application not found")
    )
)]
pub async fn list_application_customers(
    State(state): State<AppState>,
    Path(application_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    state
        .application_service
        .get_application(application_id)
        .await?;
    let customers = state
        .org_service
        .list_application_customers_for_application(application_id)
        .await?;
    Ok(Json(customers))
}
