use axum::{
    Json,
    extract::{FromRequestParts, Path, State},
    http::{StatusCode, header, request::Parts},
    response::IntoResponse,
};
use chrono::{DateTime, Utc};
use serde::Serialize;
use utoipa::ToSchema;
use uuid::Uuid;

use crate::application::deployments::{
    CreateDeploymentEndpointRequest, CreateDeploymentRequest, DeploymentActor,
    UpdateDeploymentEndpointRequest, UpdateDeploymentRequest,
};
use crate::domain::deployments::{DeploymentStatus, ProductDeployment};
use crate::domain::orbis_api_keys::OrbisApiKey;
use crate::error::{AppError, Result};
use crate::http::middleware::auth::AuthUser;
use crate::http::state::AppState;

#[derive(Serialize, ToSchema)]
pub struct GeneratedOrbisApiKey {
    pub id: Uuid,
    pub organization_id: Uuid,
    pub product_organization_id: Uuid,
    pub created_at: DateTime<Utc>,
    pub raw_key: String,
}

#[derive(Serialize, ToSchema)]
pub struct OrbisApiKeyInfo {
    pub id: Uuid,
    pub organization_id: Uuid,
    pub product_organization_id: Uuid,
    pub created_at: DateTime<Utc>,
    pub revoked_at: Option<DateTime<Utc>>,
}

#[derive(Serialize, ToSchema)]
pub struct OrbisConnection {
    pub connected: bool,
    pub organization_id: Uuid,
    pub product_organization_id: Uuid,
}

pub struct OrbisApiKeyAuth(pub OrbisApiKey);

impl FromRequestParts<AppState> for OrbisApiKeyAuth {
    type Rejection = AppError;

    async fn from_request_parts(
        parts: &mut Parts,
        state: &AppState,
    ) -> std::result::Result<Self, Self::Rejection> {
        let raw_key = parts
            .headers
            .get(header::AUTHORIZATION)
            .and_then(|value| value.to_str().ok())
            .and_then(|value| value.strip_prefix("Bearer "))
            .map(str::trim)
            .filter(|value| !value.is_empty())
            .ok_or_else(|| AppError::unauthorized("Missing Orbis API key"))?;
        Ok(Self(
            state.orbis_api_key_service.authenticate(raw_key).await?,
        ))
    }
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/organizations/{org_id}/products/{product_organization_id}/orbis-api-keys",
    tag = "deployments",
    params(
        ("org_id" = Uuid, Path, description = "Organization ID"),
        ("product_organization_id" = Uuid, Path, description = "Organization/product relationship ID")
    ),
    security(("sessionBearer" = [])),
    responses((status = 201, description = "One-time Orbis management key", body = GeneratedOrbisApiKey))
)]
pub async fn issue_api_key(
    auth: AuthUser,
    State(state): State<AppState>,
    Path((organization_id, product_organization_id)): Path<(Uuid, Uuid)>,
) -> Result<impl IntoResponse> {
    require_platform_admin(&state, &auth).await?;
    let generated = state
        .orbis_api_key_service
        .issue(organization_id, product_organization_id, auth.user.id)
        .await?;
    Ok((
        StatusCode::CREATED,
        Json(GeneratedOrbisApiKey {
            id: generated.id,
            organization_id: generated.organization_id,
            product_organization_id: generated.product_organization_id,
            created_at: generated.created_at,
            raw_key: generated.raw_key,
        }),
    ))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/organizations/{org_id}/products/{product_organization_id}/orbis-api-keys",
    tag = "deployments",
    params(
        ("org_id" = Uuid, Path, description = "Organization ID"),
        ("product_organization_id" = Uuid, Path, description = "Organization/product relationship ID")
    ),
    security(("sessionBearer" = [])),
    responses((status = 200, description = "Orbis API key metadata; secret values are never returned", body = Vec<OrbisApiKeyInfo>))
)]
pub async fn list_api_keys(
    auth: AuthUser,
    State(state): State<AppState>,
    Path((organization_id, product_organization_id)): Path<(Uuid, Uuid)>,
) -> Result<impl IntoResponse> {
    require_platform_admin(&state, &auth).await?;
    let keys = state
        .orbis_api_key_service
        .list_for_product_organization(organization_id, product_organization_id)
        .await?;
    Ok(Json(
        keys.into_iter()
            .map(|key| OrbisApiKeyInfo {
                id: key.id,
                organization_id: key.organization_id,
                product_organization_id: key.product_organization_id,
                created_at: key.created_at,
                revoked_at: key.revoked_at,
            })
            .collect::<Vec<_>>(),
    ))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/orbis-api-keys/{id}/revoke",
    tag = "deployments",
    params(("id" = Uuid, Path, description = "Orbis API key ID")),
    security(("sessionBearer" = [])),
    responses((status = 204, description = "Orbis API key revoked"))
)]
pub async fn revoke_api_key(
    auth: AuthUser,
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    require_platform_admin(&state, &auth).await?;
    state.orbis_api_key_service.revoke(id, auth.user.id).await?;
    Ok(StatusCode::NO_CONTENT)
}

#[utoipa::path(
    get,
    path = "/api/v1/orbis/connection",
    tag = "Orbis organization management",
    security(("orbisBearer" = [])),
    responses((status = 200, description = "The organization key is valid", body = OrbisConnection))
)]
pub async fn connection(OrbisApiKeyAuth(key): OrbisApiKeyAuth) -> Json<OrbisConnection> {
    Json(OrbisConnection {
        connected: true,
        organization_id: key.organization_id,
        product_organization_id: key.product_organization_id,
    })
}

#[utoipa::path(
    post,
    path = "/api/v1/orbis/deployments",
    tag = "Orbis organization management",
    security(("orbisBearer" = [])),
    request_body = CreateDeploymentRequest,
    responses((status = 201, description = "Organization deployment created", body = ProductDeployment))
)]
pub async fn create_deployment(
    OrbisApiKeyAuth(key): OrbisApiKeyAuth,
    State(state): State<AppState>,
    Json(request): Json<CreateDeploymentRequest>,
) -> Result<impl IntoResponse> {
    let deployment = state
        .deployment_service
        .create(
            key.organization_id,
            key.product_organization_id,
            DeploymentActor {
                id: key.id,
                actor_type: "orbis_api_key",
            },
            request,
        )
        .await?;
    Ok((StatusCode::CREATED, Json(deployment)))
}

#[utoipa::path(
    put,
    path = "/api/v1/orbis/deployments/{id}",
    tag = "Orbis organization management",
    params(("id" = Uuid, Path, description = "Deployment ID")),
    security(("orbisBearer" = [])),
    request_body = UpdateDeploymentRequest,
    responses((status = 200, description = "Organization deployment updated", body = ProductDeployment))
)]
pub async fn update_deployment(
    OrbisApiKeyAuth(key): OrbisApiKeyAuth,
    State(state): State<AppState>,
    Path(deployment_id): Path<Uuid>,
    Json(request): Json<UpdateDeploymentRequest>,
) -> Result<impl IntoResponse> {
    let deployment = ensure_owned_deployment(&state, &key, deployment_id).await?;
    let updated = state
        .deployment_service
        .update(
            deployment_id,
            DeploymentActor {
                id: key.id,
                actor_type: "orbis_api_key",
            },
            UpdateDeploymentRequest {
                name: request.name,
                environment: request.environment,
                status: None,
            },
        )
        .await?;
    if updated.product_organization_id != deployment.product_organization_id {
        return Err(AppError::forbidden("Deployment organization mismatch"));
    }
    Ok(Json(updated))
}

#[utoipa::path(
    get,
    path = "/api/v1/orbis/deployments",
    tag = "Orbis organization management",
    security(("orbisBearer" = [])),
    responses((status = 200, description = "Deployments belonging to the linked organization", body = Vec<ProductDeployment>))
)]
pub async fn list_deployments(
    OrbisApiKeyAuth(key): OrbisApiKeyAuth,
    State(state): State<AppState>,
) -> Result<impl IntoResponse> {
    Ok(Json(
        state
            .deployment_service
            .list_for_organization(key.organization_id, key.product_organization_id)
            .await?,
    ))
}

#[utoipa::path(
    get,
    path = "/api/v1/orbis/deployments/{id}/endpoints",
    operation_id = "orbis_list_deployment_endpoints",
    tag = "Orbis organization management",
    params(("id" = Uuid, Path, description = "Deployment ID")),
    security(("orbisBearer" = [])),
    responses((status = 200, description = "Endpoints belonging to the linked deployment", body = Vec<crate::domain::deployments::DeploymentEndpoint>))
)]
pub async fn list_endpoints(
    OrbisApiKeyAuth(key): OrbisApiKeyAuth,
    State(state): State<AppState>,
    Path(deployment_id): Path<Uuid>,
) -> Result<impl IntoResponse> {
    ensure_owned_deployment(&state, &key, deployment_id).await?;
    Ok(Json(
        state
            .deployment_service
            .list_endpoints(deployment_id)
            .await?,
    ))
}

#[utoipa::path(
    post,
    path = "/api/v1/orbis/deployments/{id}/endpoints",
    operation_id = "orbis_create_deployment_endpoint",
    tag = "Orbis organization management",
    params(("id" = Uuid, Path, description = "Deployment ID")),
    security(("orbisBearer" = [])),
    request_body = CreateDeploymentEndpointRequest,
    responses((status = 201, description = "Pending organization endpoint created", body = crate::domain::deployments::DeploymentEndpoint))
)]
pub async fn create_endpoint(
    OrbisApiKeyAuth(key): OrbisApiKeyAuth,
    State(state): State<AppState>,
    Path(deployment_id): Path<Uuid>,
    Json(request): Json<CreateDeploymentEndpointRequest>,
) -> Result<impl IntoResponse> {
    let deployment = ensure_owned_deployment(&state, &key, deployment_id).await?;
    ensure_active_deployment(&deployment)?;
    let endpoint = state
        .deployment_service
        .create_endpoint(
            deployment_id,
            DeploymentActor {
                id: key.id,
                actor_type: "orbis_api_key",
            },
            request,
        )
        .await?;
    Ok((StatusCode::CREATED, Json(endpoint)))
}

#[utoipa::path(
    put,
    path = "/api/v1/orbis/deployment-endpoints/{id}",
    operation_id = "orbis_update_deployment_endpoint",
    tag = "Orbis organization management",
    params(("id" = Uuid, Path, description = "Deployment endpoint ID")),
    security(("orbisBearer" = [])),
    request_body = UpdateDeploymentEndpointRequest,
    responses((status = 200, description = "Organization endpoint updated", body = crate::domain::deployments::DeploymentEndpoint))
)]
pub async fn update_endpoint(
    OrbisApiKeyAuth(key): OrbisApiKeyAuth,
    State(state): State<AppState>,
    Path(endpoint_id): Path<Uuid>,
    Json(request): Json<UpdateDeploymentEndpointRequest>,
) -> Result<impl IntoResponse> {
    if request.status.is_some_and(|status| {
        !matches!(
            status,
            crate::domain::deployments::EndpointStatus::Active
                | crate::domain::deployments::EndpointStatus::Pending
                | crate::domain::deployments::EndpointStatus::Disabled
        )
    }) {
        return Err(AppError::forbidden(
            "Only Mulverse staff may revoke an organization endpoint",
        ));
    }
    let endpoint = state.deployment_service.get_endpoint(endpoint_id).await?;
    let deployment = ensure_owned_deployment(&state, &key, endpoint.deployment_id).await?;
    ensure_active_deployment(&deployment)?;
    Ok(Json(
        state
            .deployment_service
            .update_endpoint(
                endpoint_id,
                DeploymentActor {
                    id: key.id,
                    actor_type: "orbis_api_key",
                },
                request,
            )
            .await?,
    ))
}

async fn ensure_owned_deployment(
    state: &AppState,
    key: &OrbisApiKey,
    deployment_id: Uuid,
) -> Result<ProductDeployment> {
    let deployment = state.deployment_service.get(deployment_id).await?;
    if deployment.product_organization_id != key.product_organization_id {
        return Err(AppError::not_found("Deployment", deployment_id.to_string()));
    }
    Ok(deployment)
}

fn ensure_active_deployment(deployment: &ProductDeployment) -> Result<()> {
    if deployment.status != DeploymentStatus::Active {
        return Err(AppError::conflict(
            "A platform-suspended or revoked deployment cannot be changed by the institution",
        ));
    }
    Ok(())
}

async fn require_platform_admin(state: &AppState, auth: &AuthUser) -> Result<()> {
    if state
        .rbac_service
        .user_can_manage_platform_resource(auth.user.id, "rbac", "manage")
        .await?
    {
        Ok(())
    } else {
        Err(AppError::forbidden(
            "The rbac:manage permission is required to administer Orbis API keys",
        ))
    }
}
