use axum::Json;
use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::response::IntoResponse;
use uuid::Uuid;

use crate::application::deployments::{
    CreateDeploymentEndpointRequest, CreateDeploymentRequest, DeploymentActor,
    UpdateDeploymentEndpointRequest, UpdateDeploymentRequest,
};
use crate::domain::deployments::{ApplicationDeployment, DeploymentEndpoint};
use crate::error::{AppError, Result};
use crate::http::middleware::auth::AuthUser;
use crate::http::state::AppState;

#[utoipa::path(
    get,
    path = "/api/v1/admin/deployments",
    operation_id = "list_all_deployments",
    tag = "deployments",
    security(("sessionBearer" = [])),
    responses((status = 200, description = "All deployments across the organization", body = Vec<ApplicationDeployment>))
)]
pub async fn list_all(
    auth: AuthUser,
    State(state): State<AppState>,
) -> Result<impl IntoResponse> {
    require_deployment_admin(&state, &auth).await?;
    Ok(Json(state.deployment_service.list_all().await?))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/customers/{customer_id}/applications/{application_customer_id}/deployments",
    tag = "deployments",
    params(
        ("customer_id" = Uuid, Path, description = "Customer ID"),
        ("application_customer_id" = Uuid, Path, description = "Customer/application relationship ID")
    ),
    security(("sessionBearer" = [])),
    responses((status = 200, description = "Customer application deployments", body = Vec<ApplicationDeployment>))
)]
pub async fn list_for_customer(
    auth: AuthUser,
    State(state): State<AppState>,
    Path((customer_id, application_customer_id)): Path<(Uuid, Uuid)>,
) -> Result<impl IntoResponse> {
    require_deployment_admin(&state, &auth).await?;
    Ok(Json(
        state
            .deployment_service
            .list_for_customer(customer_id, application_customer_id)
            .await?,
    ))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/customers/{customer_id}/applications/{application_customer_id}/deployments",
    tag = "deployments",
    params(
        ("customer_id" = Uuid, Path, description = "Customer ID"),
        ("application_customer_id" = Uuid, Path, description = "Customer/application relationship ID")
    ),
    request_body = CreateDeploymentRequest,
    security(("sessionBearer" = [])),
    responses((status = 201, description = "Pending deployment created", body = ApplicationDeployment))
)]
pub async fn create(
    auth: AuthUser,
    State(state): State<AppState>,
    Path((customer_id, application_customer_id)): Path<(Uuid, Uuid)>,
    Json(request): Json<CreateDeploymentRequest>,
) -> Result<impl IntoResponse> {
    require_deployment_admin(&state, &auth).await?;
    let deployment = state
        .deployment_service
        .create(
            customer_id,
            application_customer_id,
            DeploymentActor {
                id: auth.user.id,
                actor_type: "user",
            },
            request,
        )
        .await?;
    Ok((StatusCode::CREATED, Json(deployment)))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/deployments/{id}",
    tag = "deployments",
    params(("id" = Uuid, Path, description = "Deployment ID")),
    security(("sessionBearer" = [])),
    responses((status = 200, description = "Deployment details", body = ApplicationDeployment))
)]
pub async fn get(
    auth: AuthUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    require_deployment_admin(&state, &auth).await?;
    Ok(Json(state.deployment_service.get(id).await?))
}

#[utoipa::path(
    put,
    path = "/api/v1/admin/deployments/{id}",
    tag = "deployments",
    params(("id" = Uuid, Path, description = "Deployment ID")),
    request_body = UpdateDeploymentRequest,
    security(("sessionBearer" = [])),
    responses((status = 200, description = "Updated deployment", body = ApplicationDeployment))
)]
pub async fn update(
    auth: AuthUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(request): Json<UpdateDeploymentRequest>,
) -> Result<impl IntoResponse> {
    require_deployment_admin(&state, &auth).await?;
    Ok(Json(
        state
            .deployment_service
            .update(
                id,
                DeploymentActor {
                    id: auth.user.id,
                    actor_type: "user",
                },
                request,
            )
            .await?,
    ))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/deployments/{id}/endpoints",
    tag = "deployments",
    params(("id" = Uuid, Path, description = "Deployment ID")),
    security(("sessionBearer" = [])),
    responses((status = 200, description = "Deployment endpoints", body = Vec<DeploymentEndpoint>))
)]
pub async fn list_endpoints(
    auth: AuthUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    require_deployment_admin(&state, &auth).await?;
    Ok(Json(state.deployment_service.list_endpoints(id).await?))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/deployments/{id}/endpoints",
    tag = "deployments",
    params(("id" = Uuid, Path, description = "Deployment ID")),
    request_body = CreateDeploymentEndpointRequest,
    security(("sessionBearer" = [])),
    responses((status = 201, description = "Pending endpoint created", body = DeploymentEndpoint))
)]
pub async fn create_endpoint(
    auth: AuthUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(request): Json<CreateDeploymentEndpointRequest>,
) -> Result<impl IntoResponse> {
    require_deployment_admin(&state, &auth).await?;
    let endpoint = state
        .deployment_service
        .create_endpoint(
            id,
            DeploymentActor {
                id: auth.user.id,
                actor_type: "user",
            },
            request,
        )
        .await?;
    Ok((StatusCode::CREATED, Json(endpoint)))
}

#[utoipa::path(
    put,
    path = "/api/v1/admin/deployment-endpoints/{id}",
    tag = "deployments",
    params(("id" = Uuid, Path, description = "Deployment endpoint ID")),
    request_body = UpdateDeploymentEndpointRequest,
    security(("sessionBearer" = [])),
    responses((status = 200, description = "Updated endpoint", body = DeploymentEndpoint))
)]
pub async fn update_endpoint(
    auth: AuthUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(request): Json<UpdateDeploymentEndpointRequest>,
) -> Result<impl IntoResponse> {
    require_deployment_admin(&state, &auth).await?;
    Ok(Json(
        state
            .deployment_service
            .update_endpoint(
                id,
                DeploymentActor {
                    id: auth.user.id,
                    actor_type: "user",
                },
                request,
            )
            .await?,
    ))
}

async fn require_deployment_admin(state: &AppState, auth: &AuthUser) -> Result<()> {
    if state
        .rbac_service
        .user_can_manage_platform_resource(auth.user.id, "rbac", "manage")
        .await?
    {
        Ok(())
    } else {
        Err(AppError::forbidden(
            "The rbac:manage permission is required to administer deployments",
        ))
    }
}
