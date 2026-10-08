use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::response::IntoResponse;
use axum::Json;
use uuid::Uuid;

use crate::application::employees::{
    CreateDepartmentRequest, CreateEmployeeRequest,
};
use crate::error::Result;
use crate::http::state::AppState;

pub async fn list_departments(
    State(state): State<AppState>,
    Path(org_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let depts = state.employee_service.list_departments(org_id).await?;
    Ok(Json(depts))
}

pub async fn create_department(
    State(state): State<AppState>,
    Path(org_id): Path<Uuid>,
    Json(req): Json<CreateDepartmentRequest>,
) -> Result<impl IntoResponse> {
    let dept = state.employee_service.create_department(org_id, req).await?;
    Ok((StatusCode::CREATED, Json(dept)))
}

pub async fn list_employees(
    State(state): State<AppState>,
    Path(org_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let emps = state.employee_service.list_employees(org_id).await?;
    Ok(Json(emps))
}

pub async fn create_employee(
    State(state): State<AppState>,
    Path(org_id): Path<Uuid>,
    Json(req): Json<CreateEmployeeRequest>,
) -> Result<impl IntoResponse> {
    let emp = state.employee_service.create_employee(org_id, req).await?;
    Ok((StatusCode::CREATED, Json(emp)))
}

pub async fn get_employee(
    State(state): State<AppState>,
    Path((_org_id, emp_id)): Path<(Uuid, Uuid)>,
) -> Result<impl IntoResponse> {
    let emp = state.employee_service.get_employee(emp_id).await?;
    Ok(Json(emp))
}
