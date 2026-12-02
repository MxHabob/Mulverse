use axum::Json;
use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::response::IntoResponse;
use uuid::Uuid;

use crate::application::employees::{
    CreateDepartmentRequest, CreateEmployeeRequest, UpdateDepartmentRequest, UpdateEmployeeRequest,
};
use crate::domain::employees::{Department, Employee};
use crate::error::Result;
use crate::http::state::AppState;

#[utoipa::path(
    get,
    path = "/api/v1/admin/customers/{id}/departments",
    operation_id = "list_customer_departments",
    tag = "employees",
    params(
        ("id" = Uuid, Path, description = "Customer ID")
    ),
    responses(
        (status = 200, description = "List departments", body = Vec<Department>)
    )
)]
pub async fn list_departments(
    State(state): State<AppState>,
    Path(customer_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let depts = state.employee_service.list_departments(customer_id).await?;
    Ok(Json(depts))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/customers/{id}/departments",
    operation_id = "create_customer_department",
    tag = "employees",
    params(
        ("id" = Uuid, Path, description = "Customer ID")
    ),
    request_body = CreateDepartmentRequest,
    responses(
        (status = 201, description = "Department created", body = Department)
    )
)]
pub async fn create_department(
    State(state): State<AppState>,
    Path(customer_id): Path<Uuid>,
    Json(req): Json<CreateDepartmentRequest>,
) -> Result<impl IntoResponse> {
    let dept = state
        .employee_service
        .create_department(customer_id, req)
        .await?;
    Ok((StatusCode::CREATED, Json(dept)))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/customers/{id}/employees",
    operation_id = "list_customer_employees",
    tag = "employees",
    params(
        ("id" = Uuid, Path, description = "Customer ID")
    ),
    responses(
        (status = 200, description = "List customer employees", body = Vec<Employee>)
    )
)]
pub async fn list_employees(
    State(state): State<AppState>,
    Path(customer_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let emps = state.employee_service.list_employees(customer_id).await?;
    Ok(Json(emps))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/customers/{id}/employees",
    operation_id = "create_customer_employee",
    tag = "employees",
    params(
        ("id" = Uuid, Path, description = "Customer ID")
    ),
    request_body = CreateEmployeeRequest,
    responses(
        (status = 201, description = "Employee record created", body = Employee)
    )
)]
pub async fn create_employee(
    State(state): State<AppState>,
    Path(customer_id): Path<Uuid>,
    Json(req): Json<CreateEmployeeRequest>,
) -> Result<impl IntoResponse> {
    let emp = state
        .employee_service
        .create_employee(customer_id, req)
        .await?;
    Ok((StatusCode::CREATED, Json(emp)))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/customers/{customer_id}/employees/{emp_id}",
    tag = "employees",
    params(
        ("customer_id" = Uuid, Path, description = "Customer ID"),
        ("emp_id" = Uuid, Path, description = "Employee ID")
    ),
    responses(
        (status = 200, description = "Employee details", body = Employee),
        (status = 404, description = "Employee not found")
    )
)]
pub async fn get_employee(
    State(state): State<AppState>,
    Path((_customer_id, emp_id)): Path<(Uuid, Uuid)>,
) -> Result<impl IntoResponse> {
    let emp = state.employee_service.get_employee(emp_id).await?;
    Ok(Json(emp))
}

#[utoipa::path(
    put,
    path = "/api/v1/admin/customers/{customer_id}/departments/{dept_id}",
    operation_id = "update_customer_department",
    tag = "employees",
    params(
        ("customer_id" = Uuid, Path, description = "Customer ID"),
        ("dept_id" = Uuid, Path, description = "Department ID")
    ),
    request_body = UpdateDepartmentRequest,
    responses(
        (status = 200, description = "Department updated", body = Department)
    )
)]
pub async fn update_department(
    State(state): State<AppState>,
    Path((customer_id, dept_id)): Path<(Uuid, Uuid)>,
    Json(req): Json<UpdateDepartmentRequest>,
) -> Result<impl IntoResponse> {
    let dept = state
        .employee_service
        .update_department(customer_id, dept_id, req)
        .await?;
    Ok(Json(dept))
}

#[utoipa::path(
    put,
    path = "/api/v1/admin/customers/{customer_id}/employees/{emp_id}",
    operation_id = "update_customer_employee",
    tag = "employees",
    params(
        ("customer_id" = Uuid, Path, description = "Customer ID"),
        ("emp_id" = Uuid, Path, description = "Employee ID")
    ),
    request_body = UpdateEmployeeRequest,
    responses(
        (status = 200, description = "Employee updated", body = Employee)
    )
)]
pub async fn update_employee(
    State(state): State<AppState>,
    Path((customer_id, emp_id)): Path<(Uuid, Uuid)>,
    Json(req): Json<UpdateEmployeeRequest>,
) -> Result<impl IntoResponse> {
    let emp = state
        .employee_service
        .update_employee(customer_id, emp_id, req)
        .await?;
    Ok(Json(emp))
}
