use axum::Json;
use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::response::IntoResponse;
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::application::employees::{
    CreateDepartmentRequest, CreateEmployeeRequest, UpdateDepartmentRequest,
    UpdateDepartmentResourcesRequest, UpdateEmployeeRequest,
};
use crate::application::rbac::{CreateRoleRequest, SetRolePermissionsRequest, UpdateRoleRequest};
use crate::domain::applications::ApplicationStatus;
use crate::domain::audit::AuditEvent;
use crate::domain::customers::CustomerStatus;
use crate::domain::deployments::{DeploymentStatus, DeploymentVerificationStatus};
use crate::domain::employees::{Department, DepartmentResources, Employee, EmploymentStatus};
use crate::domain::rbac::Role;
use crate::domain::users::UserStatus;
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

#[utoipa::path(
    put,
    path = "/api/v1/admin/company/departments/{id}",
    operation_id = "update_company_department",
    tag = "company",
    params(("id" = Uuid, Path, description = "Company department ID")),
    request_body = UpdateDepartmentRequest,
    security(("sessionBearer" = [])),
    responses((status = 200, description = "Updated company department", body = Department))
)]
pub async fn update_department(
    auth: AuthUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(request): Json<UpdateDepartmentRequest>,
) -> Result<Json<Department>> {
    require_company_admin(&state, &auth).await?;
    Ok(Json(
        state
            .employee_service
            .update_company_department(id, request)
            .await?,
    ))
}

#[utoipa::path(
    delete,
    path = "/api/v1/admin/company/departments/{id}",
    operation_id = "delete_company_department",
    tag = "company",
    params(("id" = Uuid, Path, description = "Company department ID")),
    security(("sessionBearer" = [])),
    responses((status = 204, description = "Company department deleted"))
)]
pub async fn delete_department(
    auth: AuthUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    require_company_admin(&state, &auth).await?;
    state.employee_service.delete_company_department(id).await?;
    Ok(StatusCode::NO_CONTENT)
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/company/employees/{id}",
    operation_id = "get_company_employee",
    tag = "company",
    params(("id" = Uuid, Path, description = "Company employee ID")),
    security(("sessionBearer" = [])),
    responses((status = 200, description = "Company employee details", body = Employee))
)]
pub async fn get_employee(
    auth: AuthUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<Json<Employee>> {
    require_company_admin(&state, &auth).await?;
    Ok(Json(state.employee_service.get_company_employee(id).await?))
}

#[utoipa::path(
    put,
    path = "/api/v1/admin/company/employees/{id}",
    operation_id = "update_company_employee",
    tag = "company",
    params(("id" = Uuid, Path, description = "Company employee ID")),
    request_body = UpdateEmployeeRequest,
    security(("sessionBearer" = [])),
    responses((status = 200, description = "Updated company employee", body = Employee))
)]
pub async fn update_employee(
    auth: AuthUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(request): Json<UpdateEmployeeRequest>,
) -> Result<Json<Employee>> {
    require_company_admin(&state, &auth).await?;
    Ok(Json(
        state
            .employee_service
            .update_company_employee(id, request)
            .await?,
    ))
}

#[utoipa::path(
    delete,
    path = "/api/v1/admin/company/employees/{id}",
    operation_id = "delete_company_employee",
    tag = "company",
    params(("id" = Uuid, Path, description = "Company employee ID")),
    security(("sessionBearer" = [])),
    responses((status = 204, description = "Company employee deleted"))
)]
pub async fn delete_employee(
    auth: AuthUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    require_company_admin(&state, &auth).await?;
    state.employee_service.delete_company_employee(id).await?;
    Ok(StatusCode::NO_CONTENT)
}

#[utoipa::path(
    put,
    path = "/api/v1/admin/company/roles/{id}",
    operation_id = "update_company_role",
    tag = "company",
    params(("id" = Uuid, Path, description = "Company role ID")),
    request_body = UpdateRoleRequest,
    security(("sessionBearer" = [])),
    responses((status = 200, description = "Updated company role", body = Role))
)]
pub async fn update_role(
    auth: AuthUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(request): Json<UpdateRoleRequest>,
) -> Result<Json<Role>> {
    require_company_admin(&state, &auth).await?;
    Ok(Json(
        state.rbac_service.update_company_role(id, request).await?,
    ))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/company/roles/{id}/permissions",
    operation_id = "list_company_role_permissions",
    tag = "company",
    params(("id" = Uuid, Path, description = "Company role ID")),
    security(("sessionBearer" = [])),
    responses((status = 200, description = "Permissions assigned to company role", body = Vec<crate::domain::rbac::Permission>))
)]
pub async fn list_role_permissions(
    auth: AuthUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<Json<Vec<crate::domain::rbac::Permission>>> {
    require_company_admin(&state, &auth).await?;
    Ok(Json(
        state.rbac_service.list_company_role_permissions(id).await?,
    ))
}

#[utoipa::path(
    put,
    path = "/api/v1/admin/company/roles/{id}/permissions",
    operation_id = "set_company_role_permissions",
    tag = "company",
    params(("id" = Uuid, Path, description = "Company role ID")),
    request_body = SetRolePermissionsRequest,
    security(("sessionBearer" = [])),
    responses((status = 200, description = "Updated permissions assigned to company role", body = Vec<crate::domain::rbac::Permission>))
)]
pub async fn set_role_permissions(
    auth: AuthUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(request): Json<SetRolePermissionsRequest>,
) -> Result<Json<Vec<crate::domain::rbac::Permission>>> {
    require_company_admin(&state, &auth).await?;
    Ok(Json(
        state
            .rbac_service
            .set_company_role_permissions(id, request.permission_ids)
            .await?,
    ))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/company/roles/{id}/permissions/{permission_id}",
    operation_id = "grant_company_role_permission",
    tag = "company",
    params(
        ("id" = Uuid, Path, description = "Company role ID"),
        ("permission_id" = Uuid, Path, description = "Permission ID")
    ),
    security(("sessionBearer" = [])),
    responses((status = 200, description = "Permission granted to company role", body = Vec<crate::domain::rbac::Permission>))
)]
pub async fn grant_role_permission(
    auth: AuthUser,
    State(state): State<AppState>,
    Path((id, permission_id)): Path<(Uuid, Uuid)>,
) -> Result<Json<Vec<crate::domain::rbac::Permission>>> {
    require_company_admin(&state, &auth).await?;
    Ok(Json(
        state
            .rbac_service
            .grant_company_role_permission(id, permission_id)
            .await?,
    ))
}

#[utoipa::path(
    delete,
    path = "/api/v1/admin/company/roles/{id}/permissions/{permission_id}",
    operation_id = "revoke_company_role_permission",
    tag = "company",
    params(
        ("id" = Uuid, Path, description = "Company role ID"),
        ("permission_id" = Uuid, Path, description = "Permission ID")
    ),
    security(("sessionBearer" = [])),
    responses((status = 200, description = "Permission revoked from company role", body = Vec<crate::domain::rbac::Permission>))
)]
pub async fn revoke_role_permission(
    auth: AuthUser,
    State(state): State<AppState>,
    Path((id, permission_id)): Path<(Uuid, Uuid)>,
) -> Result<Json<Vec<crate::domain::rbac::Permission>>> {
    require_company_admin(&state, &auth).await?;
    Ok(Json(
        state
            .rbac_service
            .revoke_company_role_permission(id, permission_id)
            .await?,
    ))
}

#[utoipa::path(
    delete,
    path = "/api/v1/admin/company/roles/{id}",
    operation_id = "delete_company_role",
    tag = "company",
    params(("id" = Uuid, Path, description = "Company role ID")),
    security(("sessionBearer" = [])),
    responses((status = 204, description = "Company role deleted"))
)]
pub async fn delete_role(
    auth: AuthUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    require_company_admin(&state, &auth).await?;
    state.rbac_service.delete_company_role(id).await?;
    Ok(StatusCode::NO_CONTENT)
}

#[derive(Debug, Serialize, utoipa::ToSchema)]
pub struct OrganizationOverview {
    pub applications_total: u64,
    pub applications_active: u64,
    pub customers_total: u64,
    pub customers_active: u64,
    pub licenses_total: u64,
    pub keys_total: u64,
    pub releases_total: u64,
    pub activations_total: u64,
    pub trials_total: u64,
    pub trials_active: u64,
    pub users_total: u64,
    pub users_active: u64,
    pub departments_total: u64,
    pub employees_total: u64,
    pub employees_active: u64,
    pub company_roles_total: u64,
    pub deployments_total: u64,
    pub deployments_active: u64,
    pub deployments_pending_verification: u64,
    pub recent_audit: Vec<AuditEvent>,
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/organization/overview",
    operation_id = "get_organization_overview",
    tag = "company",
    security(("sessionBearer" = [])),
    responses((status = 200, description = "Organization-wide dashboard overview", body = OrganizationOverview))
)]
pub async fn get_organization_overview(
    State(state): State<AppState>,
) -> Result<Json<OrganizationOverview>> {
    let (
        app_dashboards,
        customers,
        trials,
        users,
        departments,
        employees,
        company_roles,
        deployments,
        recent_audit,
    ) = tokio::try_join!(
        state.application_service.list_application_dashboards(),
        state.org_service.list_customers(),
        state.trial_service.list(None),
        state.user_service.list_users(Some(500), Some(0)),
        state.employee_service.list_company_departments(),
        state.employee_service.list_company_employees(),
        state.rbac_service.list_company_roles(),
        state.deployment_service.list_all(),
        state.audit_service.list_recent(Some(10), Some(0)),
    )?;

    let applications_total = app_dashboards.len() as u64;
    let applications_active = app_dashboards
        .iter()
        .filter(|d| d.application.status == ApplicationStatus::Active)
        .count() as u64;
    let licenses_total: u64 = app_dashboards.iter().map(|d| d.metrics.licenses).sum();
    let keys_total: u64 = app_dashboards.iter().map(|d| d.metrics.keys).sum();
    let releases_total: u64 = app_dashboards.iter().map(|d| d.metrics.releases).sum();
    let activations_total: u64 = app_dashboards.iter().map(|d| d.metrics.activations).sum();

    let customers_total = customers.len() as u64;
    let customers_active = customers
        .iter()
        .filter(|c| c.status == CustomerStatus::Active)
        .count() as u64;

    let trials_total = trials.len() as u64;
    let trials_active = trials.iter().filter(|t| t.status == "active").count() as u64;

    let users_total = users.len() as u64;
    let users_active = users
        .iter()
        .filter(|u| u.status == UserStatus::Active)
        .count() as u64;

    let departments_total = departments.len() as u64;
    let employees_total = employees.len() as u64;
    let employees_active = employees
        .iter()
        .filter(|e| e.employment_status == EmploymentStatus::Active)
        .count() as u64;
    let company_roles_total = company_roles.len() as u64;

    let deployments_total = deployments.len() as u64;
    let deployments_active = deployments
        .iter()
        .filter(|d| d.status == DeploymentStatus::Active)
        .count() as u64;
    let deployments_pending_verification = deployments
        .iter()
        .filter(|d| d.verification_status == DeploymentVerificationStatus::Pending)
        .count() as u64;

    Ok(Json(OrganizationOverview {
        applications_total,
        applications_active,
        customers_total,
        customers_active,
        licenses_total,
        keys_total,
        releases_total,
        activations_total,
        trials_total,
        trials_active,
        users_total,
        users_active,
        departments_total,
        employees_total,
        employees_active,
        company_roles_total,
        deployments_total,
        deployments_active,
        deployments_pending_verification,
        recent_audit,
    }))
}
