use axum::Json;
use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::response::IntoResponse;
use serde::Deserialize;
use uuid::Uuid;

use crate::application::rbac::{
    AssignMemberRoleRequest, CreatePermissionRequest, CreateRoleRequest, InviteMemberRequest,
    InviteMemberResponse, UpdateRoleRequest,
};
use crate::application::users::CreateUserRequest;
use crate::domain::rbac::{CustomerMembership, Permission, Role};
use crate::error::{AppError, Result};
use crate::http::state::AppState;

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct AcceptInvitationRequest {
    pub token: String,
    pub email: String,
    pub first_name: Option<String>,
    pub last_name: Option<String>,
    pub password: Option<String>,
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/customers/{id}/roles",
    operation_id = "list_customer_roles",
    tag = "rbac",
    params(
        ("id" = Uuid, Path, description = "Customer ID")
    ),
    responses(
        (status = 200, description = "List roles in customer", body = Vec<Role>)
    )
)]
pub async fn list_roles(
    State(state): State<AppState>,
    Path(customer_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let roles = state.rbac_service.list_roles(customer_id).await?;
    Ok(Json(roles))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/customers/{id}/roles",
    operation_id = "create_customer_role",
    tag = "rbac",
    params(
        ("id" = Uuid, Path, description = "Customer ID")
    ),
    request_body = CreateRoleRequest,
    responses(
        (status = 201, description = "Role created", body = Role)
    )
)]
pub async fn create_role(
    State(state): State<AppState>,
    Path(customer_id): Path<Uuid>,
    Json(req): Json<CreateRoleRequest>,
) -> Result<impl IntoResponse> {
    let role = state
        .rbac_service
        .create_role(Some(customer_id), req)
        .await?;
    Ok((StatusCode::CREATED, Json(role)))
}

#[utoipa::path(
    put,
    path = "/api/v1/admin/customers/{id}/roles/{role_id}",
    tag = "rbac",
    params(
        ("id" = Uuid, Path, description = "Customer ID"),
        ("role_id" = Uuid, Path, description = "Role ID")
    ),
    request_body = UpdateRoleRequest,
    responses((status = 200, description = "Customer role updated", body = Role))
)]
pub async fn update_role(
    State(state): State<AppState>,
    Path((customer_id, role_id)): Path<(Uuid, Uuid)>,
    Json(req): Json<UpdateRoleRequest>,
) -> Result<Json<Role>> {
    Ok(Json(
        state
            .rbac_service
            .update_customer_role(customer_id, role_id, req)
            .await?,
    ))
}

#[utoipa::path(
    delete,
    path = "/api/v1/admin/customers/{id}/roles/{role_id}",
    tag = "rbac",
    params(
        ("id" = Uuid, Path, description = "Customer ID"),
        ("role_id" = Uuid, Path, description = "Role ID")
    ),
    responses(
        (status = 204, description = "Customer role deleted"),
        (status = 403, description = "System roles cannot be deleted")
    )
)]
pub async fn delete_role(
    State(state): State<AppState>,
    Path((customer_id, role_id)): Path<(Uuid, Uuid)>,
) -> Result<StatusCode> {
    state
        .rbac_service
        .delete_customer_role(customer_id, role_id)
        .await?;
    Ok(StatusCode::NO_CONTENT)
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/permissions",
    operation_id = "list_permissions",
    tag = "rbac",
    responses(
        (status = 200, description = "List all available platform permissions", body = Vec<Permission>)
    )
)]
pub async fn list_permissions(State(state): State<AppState>) -> Result<impl IntoResponse> {
    let perms = state.rbac_service.list_permissions().await?;
    Ok(Json(perms))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/permissions",
    operation_id = "create_permission",
    tag = "rbac",
    request_body = CreatePermissionRequest,
    security(("sessionBearer" = [])),
    responses(
        (status = 201, description = "Permission created", body = Permission)
    )
)]
pub async fn create_permission(
    auth: crate::http::middleware::auth::AuthUser,
    State(state): State<AppState>,
    Json(req): Json<CreatePermissionRequest>,
) -> Result<impl IntoResponse> {
    if !state
        .rbac_service
        .user_can_manage_platform_resource(auth.user.id, "company", "manage")
        .await?
        && !state
            .rbac_service
            .user_can_manage_platform_resource(auth.user.id, "rbac", "manage")
            .await?
    {
        return Err(AppError::forbidden(
            "company:manage or rbac:manage permission is required",
        ));
    }
    let perm = state.rbac_service.create_permission(req).await?;
    Ok((StatusCode::CREATED, Json(perm)))
}

#[utoipa::path(
    delete,
    path = "/api/v1/admin/permissions/{id}",
    operation_id = "delete_permission",
    tag = "rbac",
    params(("id" = Uuid, Path, description = "Permission ID")),
    security(("sessionBearer" = [])),
    responses((status = 204, description = "Permission deleted"))
)]
pub async fn delete_permission(
    auth: crate::http::middleware::auth::AuthUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<StatusCode> {
    if !state
        .rbac_service
        .user_can_manage_platform_resource(auth.user.id, "company", "manage")
        .await?
        && !state
            .rbac_service
            .user_can_manage_platform_resource(auth.user.id, "rbac", "manage")
            .await?
    {
        return Err(AppError::forbidden(
            "company:manage or rbac:manage permission is required",
        ));
    }
    state.rbac_service.delete_permission(id).await?;
    Ok(StatusCode::NO_CONTENT)
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/customers/{id}/members",
    tag = "rbac",
    params(
        ("id" = Uuid, Path, description = "Customer ID")
    ),
    responses(
        (status = 200, description = "List customer members", body = Vec<CustomerMembership>)
    )
)]
pub async fn list_members(
    State(state): State<AppState>,
    Path(customer_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let members = state.rbac_service.list_members(customer_id).await?;
    Ok(Json(members))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/customers/{id}/members/{membership_id}/roles",
    tag = "rbac",
    params(
        ("id" = Uuid, Path, description = "Customer ID"),
        ("membership_id" = Uuid, Path, description = "Membership ID")
    ),
    responses(
        (status = 200, description = "List roles assigned to a customer member", body = Vec<Role>),
        (status = 404, description = "Membership not found for this customer")
    )
)]
pub async fn list_member_roles(
    State(state): State<AppState>,
    Path((customer_id, membership_id)): Path<(Uuid, Uuid)>,
) -> Result<impl IntoResponse> {
    let roles = state
        .rbac_service
        .list_member_roles(customer_id, membership_id)
        .await?;
    Ok(Json(roles))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/customers/{id}/members/{membership_id}/roles",
    tag = "rbac",
    params(
        ("id" = Uuid, Path, description = "Customer ID"),
        ("membership_id" = Uuid, Path, description = "Membership ID")
    ),
    request_body = AssignMemberRoleRequest,
    responses(
        (status = 204, description = "Role assigned to customer member"),
        (status = 404, description = "Membership or role not found for this customer")
    )
)]
pub async fn assign_member_role(
    State(state): State<AppState>,
    Path((customer_id, membership_id)): Path<(Uuid, Uuid)>,
    Json(req): Json<AssignMemberRoleRequest>,
) -> Result<StatusCode> {
    state
        .rbac_service
        .assign_member_role(customer_id, membership_id, req.role_id)
        .await?;
    Ok(StatusCode::NO_CONTENT)
}

#[utoipa::path(
    delete,
    path = "/api/v1/admin/customers/{id}/members/{membership_id}/roles/{role_id}",
    tag = "rbac",
    params(
        ("id" = Uuid, Path, description = "Customer ID"),
        ("membership_id" = Uuid, Path, description = "Membership ID"),
        ("role_id" = Uuid, Path, description = "Role ID")
    ),
    responses(
        (status = 204, description = "Role removed from customer member"),
        (status = 404, description = "Membership or role not found for this customer")
    )
)]
pub async fn remove_member_role(
    State(state): State<AppState>,
    Path((customer_id, membership_id, role_id)): Path<(Uuid, Uuid, Uuid)>,
) -> Result<StatusCode> {
    state
        .rbac_service
        .remove_member_role(customer_id, membership_id, role_id)
        .await?;
    Ok(StatusCode::NO_CONTENT)
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/customers/{id}/invitations",
    tag = "rbac",
    params(
        ("id" = Uuid, Path, description = "Customer ID")
    ),
    request_body = InviteMemberRequest,
    responses(
        (status = 201, description = "Invitation sent", body = InviteMemberResponse)
    )
)]
pub async fn invite_member(
    State(state): State<AppState>,
    Path(customer_id): Path<Uuid>,
    Json(req): Json<InviteMemberRequest>,
) -> Result<impl IntoResponse> {
    let inv_resp = state.rbac_service.invite_member(customer_id, req).await?;
    Ok((StatusCode::CREATED, Json(inv_resp)))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/customers/{id}/invitations",
    tag = "rbac",
    params(
        ("id" = Uuid, Path, description = "Customer ID")
    ),
    responses(
        (status = 200, description = "List customer invitations", body = Vec<crate::domain::rbac::CustomerInvitation>)
    )
)]
pub async fn list_invitations(
    State(state): State<AppState>,
    Path(customer_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let invitations = state.rbac_service.list_invitations(customer_id).await?;
    Ok(Json(invitations))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/customers/{id}/invitations/{invitation_id}/revoke",
    tag = "rbac",
    params(
        ("id" = Uuid, Path, description = "Customer ID"),
        ("invitation_id" = Uuid, Path, description = "Invitation ID")
    ),
    responses(
        (status = 204, description = "Invitation revoked"),
        (status = 404, description = "Invitation not found for this customer"),
        (status = 409, description = "Invitation is no longer pending")
    )
)]
pub async fn revoke_invitation(
    State(state): State<AppState>,
    Path((customer_id, invitation_id)): Path<(Uuid, Uuid)>,
) -> Result<StatusCode> {
    state
        .rbac_service
        .revoke_invitation(customer_id, invitation_id)
        .await?;
    Ok(StatusCode::NO_CONTENT)
}

#[utoipa::path(
    post,
    path = "/api/v1/public/auth/invitations/accept",
    tag = "rbac",
    request_body = AcceptInvitationRequest,
    responses(
        (status = 200, description = "Invitation accepted", body = CustomerMembership),
        (status = 404, description = "Invalid invitation token"),
        (status = 403, description = "Invitation expired")
    )
)]
pub async fn accept_invitation(
    State(state): State<AppState>,
    Json(req): Json<AcceptInvitationRequest>,
) -> Result<impl IntoResponse> {
    let inv = state
        .rbac_service
        .validate_invitation(&req.token, &req.email)
        .await?;

    let user = match state.user_service.find_user_by_email(&inv.email).await? {
        Some(existing) => existing,
        None => {
            let password = req
                .password
                .as_deref()
                .map(str::trim)
                .filter(|value| value.len() >= 8)
                .ok_or_else(|| {
                    AppError::validation(
                        "A password of at least 8 characters is required to activate your account",
                    )
                })?;
            let fallback_name = inv
                .email
                .split('@')
                .next()
                .filter(|part| !part.is_empty())
                .unwrap_or("Member");
            let first_name = req
                .first_name
                .as_deref()
                .map(str::trim)
                .filter(|value| !value.is_empty())
                .unwrap_or(fallback_name)
                .to_string();
            let last_name = req
                .last_name
                .as_deref()
                .map(str::trim)
                .filter(|value| !value.is_empty())
                .unwrap_or("User")
                .to_string();

            state
                .user_service
                .create_user(CreateUserRequest {
                    email: inv.email.clone(),
                    password: Some(password.to_string()),
                    first_name,
                    last_name,
                    phone_number: None,
                    locale: None,
                    timezone: None,
                })
                .await?
        }
    };

    let member = state
        .rbac_service
        .accept_invitation(&req.token, user.id, &user.email)
        .await?;
    Ok(Json(member))
}
