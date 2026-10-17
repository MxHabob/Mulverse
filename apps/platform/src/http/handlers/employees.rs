use axum::Json;
use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::response::IntoResponse;
use uuid::Uuid;

use crate::application::employees::{CreateDepartmentRequest, CreateEmployeeRequest};
use crate::domain::employees::{Department, Employee};
use crate::error::Result;
use crate::http::state::AppState;

#[utoipa::path(
    get,
    path = "/api/v1/admin/organizations/{id}/departments",
    operation_id = "list_organization_departments",
    tag = "employees",
    params(
        ("id" = Uuid, Path, description = "Organization ID")
    ),
    responses(
        (status = 200, description = "List departments", body = Vec<Department>)
    )
)]
pub async fn list_departments(
    State(state): State<AppState>,
    Path(org_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let depts = state.employee_service.list_departments(org_id).await?;
    Ok(Json(depts))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/organizations/{id}/departments",
    operation_id = "create_organization_department",
    tag = "employees",
    params(
        ("id" = Uuid, Path, description = "Organization ID")
    ),
    request_body = CreateDepartmentRequest,
    responses(
        (status = 201, description = "Department created", body = Department)
    )
)]
pub async fn create_department(
    State(state): State<AppState>,
    Path(org_id): Path<Uuid>,
    Json(req): Json<CreateDepartmentRequest>,
) -> Result<impl IntoResponse> {
    let dept = state
        .employee_service
        .create_department(org_id, req)
        .await?;
    Ok((StatusCode::CREATED, Json(dept)))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/organizations/{id}/employees",
    operation_id = "list_organization_employees",
    tag = "employees",
    params(
        ("id" = Uuid, Path, description = "Organization ID")
    ),
    responses(
        (status = 200, description = "List organization employees", body = Vec<Employee>)
    )
)]
pub async fn list_employees(
    State(state): State<AppState>,
    Path(org_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let emps = state.employee_service.list_employees(org_id).await?;
    Ok(Json(emps))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/organizations/{id}/employees",
    operation_id = "create_organization_employee",
    tag = "employees",
    params(
        ("id" = Uuid, Path, description = "Organization ID")
    ),
    request_body = CreateEmployeeRequest,
    responses(
        (status = 201, description = "Employee record created", body = Employee)
    )
)]
pub async fn create_employee(
    State(state): State<AppState>,
    Path(org_id): Path<Uuid>,
    Json(req): Json<CreateEmployeeRequest>,
) -> Result<impl IntoResponse> {
    let emp = state.employee_service.create_employee(org_id, req).await?;
    Ok((StatusCode::CREATED, Json(emp)))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/organizations/{org_id}/employees/{emp_id}",
    tag = "employees",
    params(
        ("org_id" = Uuid, Path, description = "Organization ID"),
        ("emp_id" = Uuid, Path, description = "Employee ID")
    ),
    responses(
        (status = 200, description = "Employee details", body = Employee),
        (status = 404, description = "Employee not found")
    )
)]
pub async fn get_employee(
    State(state): State<AppState>,
    Path((_org_id, emp_id)): Path<(Uuid, Uuid)>,
) -> Result<impl IntoResponse> {
    let emp = state.employee_service.get_employee(emp_id).await?;
    Ok(Json(emp))
}
