use axum::Json;
use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::response::IntoResponse;
use serde::Deserialize;
use uuid::Uuid;

use crate::application::rbac::{
    CreateRoleRequest, InviteMemberRequest, InviteMemberResponse, UpdateRoleRequest,
};
use crate::domain::rbac::{OrganizationMembership, Permission, Role};
use crate::error::Result;
use crate::http::state::AppState;

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct AcceptInvitationRequest {
    pub token: String,
    pub user_id: Uuid,
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/organizations/{id}/roles",
    operation_id = "list_organization_roles",
    tag = "rbac",
    params(
        ("id" = Uuid, Path, description = "Organization ID")
    ),
    responses(
        (status = 200, description = "List roles in organization", body = Vec<Role>)
    )
)]
pub async fn list_roles(
    State(state): State<AppState>,
    Path(org_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let roles = state.rbac_service.list_roles(org_id).await?;
    Ok(Json(roles))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/organizations/{id}/roles",
    operation_id = "create_organization_role",
    tag = "rbac",
    params(
        ("id" = Uuid, Path, description = "Organization ID")
    ),
    request_body = CreateRoleRequest,
    responses(
        (status = 201, description = "Role created", body = Role)
    )
)]
pub async fn create_role(
    State(state): State<AppState>,
    Path(org_id): Path<Uuid>,
    Json(req): Json<CreateRoleRequest>,
) -> Result<impl IntoResponse> {
    let role = state.rbac_service.create_role(Some(org_id), req).await?;
    Ok((StatusCode::CREATED, Json(role)))
}

#[utoipa::path(
    put,
    path = "/api/v1/admin/organizations/{id}/roles/{role_id}",
    tag = "rbac",
    params(
        ("id" = Uuid, Path, description = "Organization ID"),
        ("role_id" = Uuid, Path, description = "Role ID")
    ),
    request_body = UpdateRoleRequest,
    responses((status = 200, description = "Organization role updated", body = Role))
)]
pub async fn update_role(
    State(state): State<AppState>,
    Path((org_id, role_id)): Path<(Uuid, Uuid)>,
    Json(req): Json<UpdateRoleRequest>,
) -> Result<Json<Role>> {
    Ok(Json(
        state
            .rbac_service
            .update_organization_role(org_id, role_id, req)
            .await?,
    ))
}

#[utoipa::path(
    delete,
    path = "/api/v1/admin/organizations/{id}/roles/{role_id}",
    tag = "rbac",
    params(
        ("id" = Uuid, Path, description = "Organization ID"),
        ("role_id" = Uuid, Path, description = "Role ID")
    ),
    responses(
        (status = 204, description = "Organization role deleted"),
        (status = 403, description = "System roles cannot be deleted")
    )
)]
pub async fn delete_role(
    State(state): State<AppState>,
    Path((org_id, role_id)): Path<(Uuid, Uuid)>,
) -> Result<StatusCode> {
    state
        .rbac_service
        .delete_organization_role(org_id, role_id)
        .await?;
    Ok(StatusCode::NO_CONTENT)
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/permissions",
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
    get,
    path = "/api/v1/admin/organizations/{id}/members",
    tag = "rbac",
    params(
        ("id" = Uuid, Path, description = "Organization ID")
    ),
    responses(
        (status = 200, description = "List organization members", body = Vec<OrganizationMembership>)
    )
)]
pub async fn list_members(
    State(state): State<AppState>,
    Path(org_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let members = state.rbac_service.list_members(org_id).await?;
    Ok(Json(members))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/organizations/{id}/invitations",
    tag = "rbac",
    params(
        ("id" = Uuid, Path, description = "Organization ID")
    ),
    request_body = InviteMemberRequest,
    responses(
        (status = 201, description = "Invitation sent", body = InviteMemberResponse)
    )
)]
pub async fn invite_member(
    State(state): State<AppState>,
    Path(org_id): Path<Uuid>,
    Json(req): Json<InviteMemberRequest>,
) -> Result<impl IntoResponse> {
    let inv_resp = state.rbac_service.invite_member(org_id, req).await?;
    Ok((StatusCode::CREATED, Json(inv_resp)))
}

#[utoipa::path(
    post,
    path = "/api/v1/public/auth/invitations/accept",
    tag = "rbac",
    request_body = AcceptInvitationRequest,
    responses(
        (status = 200, description = "Invitation accepted", body = OrganizationMembership),
        (status = 404, description = "Invalid invitation token"),
        (status = 403, description = "Invitation expired")
    )
)]
pub async fn accept_invitation(
    State(state): State<AppState>,
    Json(req): Json<AcceptInvitationRequest>,
) -> Result<impl IntoResponse> {
    let member = state
        .rbac_service
        .accept_invitation(&req.token, req.user_id)
        .await?;
    Ok(Json(member))
}
