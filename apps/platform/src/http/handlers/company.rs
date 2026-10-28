use axum::Json;
use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::response::IntoResponse;
use serde::Deserialize;
use uuid::Uuid;

use crate::application::employees::{
    CreateDepartmentRequest, CreateEmployeeRequest, UpdateDepartmentResourcesRequest,
};
use crate::application::rbac::CreateRoleRequest;
use crate::domain::employees::{Department, DepartmentResources, Employee};
use crate::domain::rbac::Role;
use crate::error::{AppError, Result};
use crate::http::middleware::auth::AuthUser;
use crate::http::state::AppState;

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct CreateCompanyRoleRequest {
    pub department_id: Uuid,
    pub name: String,
    pub slug: String,
    pub description: Option<String>,
    pub permission_ids: Option<Vec<Uuid>>,
}

async fn require_company_admin(state: &AppState, auth: &AuthUser) -> Result<()> {
    if state
        .rbac_service
        .user_can_manage_platform_resource(auth.user.id, "company", "manage")
        .await?
    {
        Ok(())
    } else {
        Err(AppError::forbidden(
            "The company:manage permission is required to manage company teams",
        ))
    }
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/company/departments",
    operation_id = "list_company_departments",
    tag = "company",
    security(("sessionBearer" = [])),
    responses((status = 200, description = "Company departments", body = Vec<Department>))
)]
pub async fn list_departments(
    auth: AuthUser,
    State(state): State<AppState>,
) -> Result<Json<Vec<Department>>> {
    require_company_admin(&state, &auth).await?;
    Ok(Json(
        state.employee_service.list_company_departments().await?,
    ))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/company/departments",
    operation_id = "create_company_department",
    tag = "company",
    request_body = CreateDepartmentRequest,
    security(("sessionBearer" = [])),
    responses((status = 201, description = "Company department created", body = Department))
)]
pub async fn create_department(
    auth: AuthUser,
    State(state): State<AppState>,
    Json(request): Json<CreateDepartmentRequest>,
) -> Result<impl IntoResponse> {
    require_company_admin(&state, &auth).await?;
    let department = state
        .employee_service
        .create_company_department(request)
        .await?;
    Ok((StatusCode::CREATED, Json(department)))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/company/departments/{id}/resources",
    operation_id = "get_company_department_resources",
    tag = "company",
    params(("id" = Uuid, Path, description = "Company department ID")),
    security(("sessionBearer" = [])),
    responses((status = 200, description = "Department resource assignments", body = DepartmentResources))
)]
pub async fn get_department_resources(
    auth: AuthUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<Json<DepartmentResources>> {
    require_company_admin(&state, &auth).await?;
    Ok(Json(
        state
            .employee_service
            .get_company_department_resources(id)
            .await?,
    ))
}

#[utoipa::path(
    put,
    path = "/api/v1/admin/company/departments/{id}/resources",
    operation_id = "update_company_department_resources",
    tag = "company",
    params(("id" = Uuid, Path, description = "Company department ID")),
    request_body = UpdateDepartmentResourcesRequest,
    security(("sessionBearer" = [])),
    responses((status = 200, description = "Updated department resource assignments", body = DepartmentResources))
)]
pub async fn update_department_resources(
    auth: AuthUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(request): Json<UpdateDepartmentResourcesRequest>,
) -> Result<Json<DepartmentResources>> {
    require_company_admin(&state, &auth).await?;
    Ok(Json(
        state
            .employee_service
            .update_company_department_resources(id, request)
            .await?,
    ))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/company/employees",
    operation_id = "list_company_employees",
    tag = "company",
    security(("sessionBearer" = [])),
    responses((status = 200, description = "Company employees", body = Vec<Employee>))
)]
pub async fn list_employees(
    auth: AuthUser,
    State(state): State<AppState>,
) -> Result<Json<Vec<Employee>>> {
    require_company_admin(&state, &auth).await?;
    Ok(Json(state.employee_service.list_company_employees().await?))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/company/employees",
    operation_id = "create_company_employee",
    tag = "company",
    request_body = CreateEmployeeRequest,
    security(("sessionBearer" = [])),
    responses((status = 201, description = "Company employee created", body = Employee))
)]
pub async fn create_employee(
    auth: AuthUser,
    State(state): State<AppState>,
    Json(request): Json<CreateEmployeeRequest>,
) -> Result<impl IntoResponse> {
    require_company_admin(&state, &auth).await?;
    let employee = state
        .employee_service
        .create_company_employee(request)
        .await?;
    Ok((StatusCode::CREATED, Json(employee)))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/company/roles",
    operation_id = "list_company_roles",
    tag = "company",
    security(("sessionBearer" = [])),
    responses((status = 200, description = "Company department roles", body = Vec<Role>))
)]
pub async fn list_roles(auth: AuthUser, State(state): State<AppState>) -> Result<Json<Vec<Role>>> {
    require_company_admin(&state, &auth).await?;
    Ok(Json(state.rbac_service.list_company_roles().await?))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/company/roles",
    operation_id = "create_company_role",
    tag = "company",
    request_body = CreateCompanyRoleRequest,
    security(("sessionBearer" = [])),
    responses((status = 201, description = "Company department role created", body = Role))
)]
pub async fn create_role(
    auth: AuthUser,
    State(state): State<AppState>,
    Json(request): Json<CreateCompanyRoleRequest>,
) -> Result<impl IntoResponse> {
    require_company_admin(&state, &auth).await?;
    let department = state
        .employee_service
        .get_department(request.department_id)
        .await?;
    if department.customer_id.is_some() {
        return Err(AppError::validation(
            "Company roles can only be assigned to company departments",
        ));
    }
    let role = state
        .rbac_service
        .create_role(
            None,
            CreateRoleRequest {
                name: request.name,
                slug: request.slug,
                description: request.description,
                application_id: None,
                department_id: Some(request.department_id),
                permission_ids: request.permission_ids,
            },
        )
        .await?;
    Ok((StatusCode::CREATED, Json(role)))
}
