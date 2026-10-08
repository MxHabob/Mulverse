use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::response::IntoResponse;
use axum::Json;
use serde::Deserialize;
use uuid::Uuid;

use crate::application::rbac::{CreateRoleRequest, InviteMemberRequest};
use crate::error::Result;
use crate::http::state::AppState;

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct AcceptInvitationRequest {
    pub token: String,
    pub user_id: Uuid,
}

pub async fn list_roles(
    State(state): State<AppState>,
    Path(org_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let roles = state.rbac_service.list_roles(org_id).await?;
    Ok(Json(roles))
}

pub async fn create_role(
    State(state): State<AppState>,
    Path(org_id): Path<Uuid>,
    Json(req): Json<CreateRoleRequest>,
) -> Result<impl IntoResponse> {
    let role = state.rbac_service.create_role(Some(org_id), req).await?;
    Ok((StatusCode::CREATED, Json(role)))
}

pub async fn list_permissions(State(state): State<AppState>) -> Result<impl IntoResponse> {
    let perms = state.rbac_service.list_permissions().await?;
    Ok(Json(perms))
}

pub async fn list_members(
    State(state): State<AppState>,
    Path(org_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    let members = state.rbac_service.list_members(org_id).await?;
    Ok(Json(members))
}

pub async fn invite_member(
    State(state): State<AppState>,
    Path(org_id): Path<Uuid>,
    Json(req): Json<InviteMemberRequest>,
) -> Result<impl IntoResponse> {
    let inv_resp = state.rbac_service.invite_member(org_id, req).await?;
    Ok((StatusCode::CREATED, Json(inv_resp)))
}

pub async fn accept_invitation(
    State(state): State<AppState>,
    Json(req): Json<AcceptInvitationRequest>,
) -> Result<impl IntoResponse> {
    let member = state.rbac_service.accept_invitation(&req.token, req.user_id).await?;
    Ok(Json(member))
}
