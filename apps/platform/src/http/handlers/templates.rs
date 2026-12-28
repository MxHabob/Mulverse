use axum::Json;
use axum::extract::{Path, Query, State};
use axum::http::StatusCode;
use axum::response::IntoResponse;
use uuid::Uuid;

use crate::domain::templates::{
    CreateDesignTemplateRequest, DesignTemplate, DesignTemplateVersion, TemplateListQuery,
    UpdateDesignTemplateRequest,
};
use crate::error::{AppError, Result};
use crate::http::middleware::auth::AuthUser;
use crate::http::state::AppState;

async fn require_platform_perm(
    state: &AppState,
    auth: &AuthUser,
    resource: &str,
    action: &str,
) -> Result<()> {
    if state
        .rbac_service
        .user_can_manage_platform_resource(auth.user.id, "company", "manage")
        .await?
        || state
            .rbac_service
            .user_can_manage_platform_resource(auth.user.id, resource, action)
            .await?
    {
        Ok(())
    } else {
        Err(AppError::forbidden(format!(
            "Permission {resource}:{action} or company:manage is required"
        )))
    }
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/templates",
    operation_id = "admin_list_templates",
    tag = "templates",
    security(("bearer_auth" = [])),
    params(TemplateListQuery),
    responses((status = 200, description = "List design templates", body = Vec<DesignTemplate>))
)]
pub async fn admin_list_templates(
    State(state): State<AppState>,
    auth: AuthUser,
    Query(query): Query<TemplateListQuery>,
) -> Result<Json<Vec<DesignTemplate>>> {
    require_platform_perm(&state, &auth, "editorial", "read").await?;
    Ok(Json(state.template_service.list(&query).await?))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/templates",
    operation_id = "admin_create_template",
    tag = "templates",
    security(("bearer_auth" = [])),
    request_body = CreateDesignTemplateRequest,
    responses((status = 201, description = "Created design template", body = DesignTemplate))
)]
pub async fn admin_create_template(
    State(state): State<AppState>,
    auth: AuthUser,
    Json(req): Json<CreateDesignTemplateRequest>,
) -> Result<impl IntoResponse> {
    require_platform_perm(&state, &auth, "editorial", "write").await?;
    let created = state.template_service.create(req).await?;
    Ok((StatusCode::CREATED, Json(created)))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/templates/{id}",
    operation_id = "admin_get_template",
    tag = "templates",
    security(("bearer_auth" = [])),
    params(("id" = Uuid, Path, description = "Template ID")),
    responses((status = 200, description = "Get design template", body = DesignTemplate))
)]
pub async fn admin_get_template(
    State(state): State<AppState>,
    auth: AuthUser,
    Path(id): Path<Uuid>,
) -> Result<Json<DesignTemplate>> {
    require_platform_perm(&state, &auth, "editorial", "read").await?;
    Ok(Json(state.template_service.get(id).await?))
}

#[utoipa::path(
    put,
    path = "/api/v1/admin/templates/{id}",
    operation_id = "admin_update_template",
    tag = "templates",
    security(("bearer_auth" = [])),
    params(("id" = Uuid, Path, description = "Template ID")),
    request_body = UpdateDesignTemplateRequest,
    responses((status = 200, description = "Updated design template", body = DesignTemplate))
)]
pub async fn admin_update_template(
    State(state): State<AppState>,
    auth: AuthUser,
    Path(id): Path<Uuid>,
    Json(req): Json<UpdateDesignTemplateRequest>,
) -> Result<Json<DesignTemplate>> {
    require_platform_perm(&state, &auth, "editorial", "write").await?;
    Ok(Json(state.template_service.update(id, req).await?))
}

#[utoipa::path(
    delete,
    path = "/api/v1/admin/templates/{id}",
    operation_id = "admin_delete_template",
    tag = "templates",
    security(("bearer_auth" = [])),
    params(("id" = Uuid, Path, description = "Template ID")),
    responses((status = 204, description = "Deleted design template"))
)]
pub async fn admin_delete_template(
    State(state): State<AppState>,
    auth: AuthUser,
    Path(id): Path<Uuid>,
) -> Result<StatusCode> {
    require_platform_perm(&state, &auth, "editorial", "publish").await?;
    state.template_service.delete(id).await?;
    Ok(StatusCode::NO_CONTENT)
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/templates/{id}/publish",
    operation_id = "admin_publish_template",
    tag = "templates",
    security(("bearer_auth" = [])),
    params(("id" = Uuid, Path, description = "Template ID")),
    responses((status = 200, description = "Published design template", body = DesignTemplate))
)]
pub async fn admin_publish_template(
    State(state): State<AppState>,
    auth: AuthUser,
    Path(id): Path<Uuid>,
) -> Result<Json<DesignTemplate>> {
    require_platform_perm(&state, &auth, "editorial", "publish").await?;
    Ok(Json(state.template_service.publish(id).await?))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/templates/{id}/archive",
    operation_id = "admin_archive_template",
    tag = "templates",
    security(("bearer_auth" = [])),
    params(("id" = Uuid, Path, description = "Template ID")),
    responses((status = 200, description = "Archived design template", body = DesignTemplate))
)]
pub async fn admin_archive_template(
    State(state): State<AppState>,
    auth: AuthUser,
    Path(id): Path<Uuid>,
) -> Result<Json<DesignTemplate>> {
    require_platform_perm(&state, &auth, "editorial", "write").await?;
    Ok(Json(state.template_service.archive(id).await?))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/templates/{id}/restore",
    operation_id = "admin_restore_template",
    tag = "templates",
    security(("bearer_auth" = [])),
    params(("id" = Uuid, Path, description = "Template ID")),
    responses((status = 200, description = "Restored design template", body = DesignTemplate))
)]
pub async fn admin_restore_template(
    State(state): State<AppState>,
    auth: AuthUser,
    Path(id): Path<Uuid>,
) -> Result<Json<DesignTemplate>> {
    require_platform_perm(&state, &auth, "editorial", "write").await?;
    Ok(Json(state.template_service.restore(id).await?))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/templates/{id}/set-default",
    operation_id = "admin_set_default_template",
    tag = "templates",
    security(("bearer_auth" = [])),
    params(("id" = Uuid, Path, description = "Template ID")),
    responses((status = 200, description = "Set default design template", body = DesignTemplate))
)]
pub async fn admin_set_default_template(
    State(state): State<AppState>,
    auth: AuthUser,
    Path(id): Path<Uuid>,
) -> Result<Json<DesignTemplate>> {
    require_platform_perm(&state, &auth, "editorial", "write").await?;
    Ok(Json(state.template_service.set_default(id).await?))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/templates/{id}/versions",
    operation_id = "admin_list_template_versions",
    tag = "templates",
    security(("bearer_auth" = [])),
    params(("id" = Uuid, Path, description = "Template ID")),
    responses((status = 200, description = "List design template versions", body = Vec<DesignTemplateVersion>))
)]
pub async fn admin_list_template_versions(
    State(state): State<AppState>,
    auth: AuthUser,
    Path(id): Path<Uuid>,
) -> Result<Json<Vec<DesignTemplateVersion>>> {
    require_platform_perm(&state, &auth, "editorial", "read").await?;
    Ok(Json(state.template_service.list_versions(id).await?))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/templates/{id}/versions/{version_id}/restore",
    operation_id = "admin_restore_template_version",
    tag = "templates",
    security(("bearer_auth" = [])),
    params(
        ("id" = Uuid, Path, description = "Template ID"),
        ("version_id" = Uuid, Path, description = "Version ID"),
    ),
    responses((status = 200, description = "Restored design template version", body = DesignTemplate))
)]
pub async fn admin_restore_template_version(
    State(state): State<AppState>,
    auth: AuthUser,
    Path((id, version_id)): Path<(Uuid, Uuid)>,
) -> Result<Json<DesignTemplate>> {
    require_platform_perm(&state, &auth, "editorial", "write").await?;
    Ok(Json(
        state
            .template_service
            .restore_version(id, version_id)
            .await?,
    ))
}
