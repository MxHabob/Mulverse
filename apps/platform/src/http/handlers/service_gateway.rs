use axum::{
    Json,
    extract::{FromRequestParts, Path, State},
    http::{StatusCode, header, request::Parts},
    response::IntoResponse,
};
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use utoipa::ToSchema;
use uuid::Uuid;

use crate::application::deployments::{
    CreateDeploymentEndpointRequest, CreateDeploymentRequest, DeploymentActor,
    UpdateDeploymentEndpointRequest, UpdateDeploymentRequest,
};
use crate::application::service_api_keys::IssueServiceApiKeyRequest;
use crate::domain::deployments::{ApplicationDeployment, DeploymentStatus};
use crate::domain::service_api_keys::ServiceApiKey;
use crate::error::{AppError, Result};
use crate::http::middleware::auth::AuthUser;
use crate::http::state::AppState;

#[derive(Deserialize, ToSchema, Default)]
pub struct IssueServiceApiKeyPayload {
    pub name: Option<String>,
    pub license_id: Option<Uuid>,
    pub scopes: Option<Vec<String>>,
    pub expires_at: Option<DateTime<Utc>>,
}

#[derive(Serialize, ToSchema)]
pub struct GeneratedServiceApiKey {
    pub id: Uuid,
    pub customer_id: Uuid,
    pub application_customer_id: Uuid,
    pub name: String,
    pub key_prefix: String,
    pub license_id: Option<Uuid>,
    pub scopes: Vec<String>,
    pub created_at: DateTime<Utc>,
    pub expires_at: Option<DateTime<Utc>>,
    pub raw_key: String,
}

#[derive(Serialize, ToSchema)]
pub struct ServiceApiKeyInfo {
    pub id: Uuid,
    pub customer_id: Uuid,
    pub application_customer_id: Uuid,
    pub name: String,
    pub key_prefix: String,
    pub license_id: Option<Uuid>,
    pub scopes: Vec<String>,
    pub created_at: DateTime<Utc>,
    pub expires_at: Option<DateTime<Utc>>,
    pub last_used_at: Option<DateTime<Utc>>,
    pub revoked_at: Option<DateTime<Utc>>,
}

#[derive(Serialize, ToSchema)]
pub struct ServiceKeyEntitlementDto {
    pub key: String,
    pub value: Option<String>,
}

#[derive(Serialize, ToSchema)]
pub struct ServiceConnection {
    pub connected: bool,
    pub customer_id: Uuid,
    pub application_customer_id: Uuid,
    pub license_id: Option<Uuid>,
    pub scopes: Vec<String>,
    pub entitlements: Vec<ServiceKeyEntitlementDto>,
}

pub struct ServiceApiKeyAuth(pub ServiceApiKey);

fn require_scope(key: &ServiceApiKey, scope: &str) -> Result<()> {
    if !key.has_scope(scope) {
        return Err(AppError::forbidden(format!(
            "API key lacks required scope '{scope}'"
        )));
    }
    Ok(())
}

impl FromRequestParts<AppState> for ServiceApiKeyAuth {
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
            state.service_api_key_service.authenticate(raw_key).await?,
        ))
    }
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/customers/{customer_id}/applications/{application_customer_id}/orbis-api-keys",
    tag = "deployments",
    params(
        ("customer_id" = Uuid, Path, description = "Customer ID"),
        ("application_customer_id" = Uuid, Path, description = "Customer/application relationship ID")
    ),
    security(("sessionBearer" = [])),
    responses((status = 201, description = "One-time Service API key", body = GeneratedServiceApiKey))
)]
pub async fn issue_api_key(
    auth: AuthUser,
    State(state): State<AppState>,
    Path((customer_id, application_customer_id)): Path<(Uuid, Uuid)>,
    body: Option<Json<IssueServiceApiKeyPayload>>,
) -> Result<impl IntoResponse> {
    require_platform_admin(&state, &auth).await?;
    let payload = body.map(|Json(p)| p).unwrap_or_default();
    let generated = state
        .service_api_key_service
        .issue(
            customer_id,
            application_customer_id,
            auth.user.id,
            IssueServiceApiKeyRequest {
                name: payload.name,
                license_id: payload.license_id,
                scopes: payload.scopes,
                expires_at: payload.expires_at,
            },
        )
        .await?;
    Ok((
        StatusCode::CREATED,
        Json(GeneratedServiceApiKey {
            id: generated.id,
            customer_id: generated.customer_id,
            application_customer_id: generated.application_customer_id,
            name: generated.name,
            key_prefix: generated.key_prefix,
            license_id: generated.license_id,
            scopes: generated.scopes,
            created_at: generated.created_at,
            expires_at: generated.expires_at,
            raw_key: generated.raw_key,
        }),
    ))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/customers/{customer_id}/applications/{application_customer_id}/orbis-api-keys",
    tag = "deployments",
    params(
        ("customer_id" = Uuid, Path, description = "Customer ID"),
        ("application_customer_id" = Uuid, Path, description = "Customer/application relationship ID")
    ),
    security(("sessionBearer" = [])),
    responses((status = 200, description = "Service API key metadata; secret values are never returned", body = Vec<ServiceApiKeyInfo>))
)]
pub async fn list_api_keys(
    auth: AuthUser,
    State(state): State<AppState>,
    Path((customer_id, application_customer_id)): Path<(Uuid, Uuid)>,
) -> Result<impl IntoResponse> {
    require_platform_admin(&state, &auth).await?;
    let keys = state
        .service_api_key_service
        .list_for_application_customer(customer_id, application_customer_id)
        .await?;
    Ok(Json(
        keys.into_iter()
            .map(|key| ServiceApiKeyInfo {
                id: key.id,
                customer_id: key.customer_id,
                application_customer_id: key.application_customer_id,
                name: key.name,
                key_prefix: key.key_prefix,
                license_id: key.license_id,
                scopes: key.scopes,
                created_at: key.created_at,
                expires_at: key.expires_at,
                last_used_at: key.last_used_at,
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
    state
        .service_api_key_service
        .revoke(id, auth.user.id)
        .await?;
    Ok(StatusCode::NO_CONTENT)
}

#[utoipa::path(
    get,
    path = "/api/v1/orbis/connection",
    tag = "Orbis customer management",
    security(("orbisBearer" = [])),
    responses((status = 200, description = "The customer key is valid", body = ServiceConnection))
)]
pub async fn connection(
    ServiceApiKeyAuth(key): ServiceApiKeyAuth,
    State(state): State<AppState>,
) -> Result<Json<ServiceConnection>> {
    let ctx = state.service_api_key_service.resolve_context(&key).await?;
    Ok(Json(ServiceConnection {
        connected: true,
        customer_id: ctx.customer_id,
        application_customer_id: ctx.application_customer_id,
        license_id: ctx.license_id,
        scopes: ctx.scopes,
        entitlements: ctx
            .entitlements
            .into_iter()
            .map(|e| ServiceKeyEntitlementDto {
                key: e.key,
                value: e.value,
            })
            .collect(),
    }))
}

#[utoipa::path(
    post,
    path = "/api/v1/orbis/deployments",
    tag = "Orbis customer management",
    security(("orbisBearer" = [])),
    request_body = CreateDeploymentRequest,
    responses((status = 201, description = "Customer deployment created", body = ApplicationDeployment))
)]
pub async fn create_deployment(
    ServiceApiKeyAuth(key): ServiceApiKeyAuth,
    State(state): State<AppState>,
    Json(request): Json<CreateDeploymentRequest>,
) -> Result<impl IntoResponse> {
    require_scope(&key, "deployments:write")?;
    let deployment = state
        .deployment_service
        .create(
            key.customer_id,
            key.application_customer_id,
            DeploymentActor {
                id: key.id,
                actor_type: "service_api_key",
            },
            request,
        )
        .await?;
    Ok((StatusCode::CREATED, Json(deployment)))
}

#[utoipa::path(
    put,
    path = "/api/v1/orbis/deployments/{id}",
    tag = "Orbis customer management",
    params(("id" = Uuid, Path, description = "Deployment ID")),
    security(("orbisBearer" = [])),
    request_body = UpdateDeploymentRequest,
    responses((status = 200, description = "Customer deployment updated", body = ApplicationDeployment))
)]
pub async fn update_deployment(
    ServiceApiKeyAuth(key): ServiceApiKeyAuth,
    State(state): State<AppState>,
    Path(deployment_id): Path<Uuid>,
    Json(request): Json<UpdateDeploymentRequest>,
) -> Result<impl IntoResponse> {
    require_scope(&key, "deployments:write")?;
    let deployment = ensure_owned_deployment(&state, &key, deployment_id).await?;
    let updated = state
        .deployment_service
        .update(
            deployment_id,
            DeploymentActor {
                id: key.id,
                actor_type: "service_api_key",
            },
            UpdateDeploymentRequest {
                name: request.name,
                environment: request.environment,
                status: None,
            },
        )
        .await?;
    if updated.application_customer_id != deployment.application_customer_id {
        return Err(AppError::forbidden("Deployment customer mismatch"));
    }
    Ok(Json(updated))
}

#[utoipa::path(
    get,
    path = "/api/v1/orbis/deployments",
    tag = "Orbis customer management",
    security(("orbisBearer" = [])),
    responses((status = 200, description = "Deployments belonging to the linked customer", body = Vec<ApplicationDeployment>))
)]
pub async fn list_deployments(
    ServiceApiKeyAuth(key): ServiceApiKeyAuth,
    State(state): State<AppState>,
) -> Result<impl IntoResponse> {
    Ok(Json(
        state
            .deployment_service
            .list_for_customer(key.customer_id, key.application_customer_id)
            .await?,
    ))
}

#[utoipa::path(
    get,
    path = "/api/v1/orbis/deployments/{id}/endpoints",
    operation_id = "orbis_list_deployment_endpoints",
    tag = "Orbis customer management",
    params(("id" = Uuid, Path, description = "Deployment ID")),
    security(("orbisBearer" = [])),
    responses((status = 200, description = "Endpoints belonging to the linked deployment", body = Vec<crate::domain::deployments::DeploymentEndpoint>))
)]
pub async fn list_endpoints(
    ServiceApiKeyAuth(key): ServiceApiKeyAuth,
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
    tag = "Orbis customer management",
    params(("id" = Uuid, Path, description = "Deployment ID")),
    security(("orbisBearer" = [])),
    request_body = CreateDeploymentEndpointRequest,
    responses((status = 201, description = "Pending customer endpoint created", body = crate::domain::deployments::DeploymentEndpoint))
)]
pub async fn create_endpoint(
    ServiceApiKeyAuth(key): ServiceApiKeyAuth,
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
                actor_type: "service_api_key",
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
    tag = "Orbis customer management",
    params(("id" = Uuid, Path, description = "Deployment endpoint ID")),
    security(("orbisBearer" = [])),
    request_body = UpdateDeploymentEndpointRequest,
    responses((status = 200, description = "Customer endpoint updated", body = crate::domain::deployments::DeploymentEndpoint))
)]
pub async fn update_endpoint(
    ServiceApiKeyAuth(key): ServiceApiKeyAuth,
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
            "Only Mulverse staff may revoke an customer endpoint",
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
                    actor_type: "service_api_key",
                },
                request,
            )
            .await?,
    ))
}

async fn ensure_owned_deployment(
    state: &AppState,
    key: &ServiceApiKey,
    deployment_id: Uuid,
) -> Result<ApplicationDeployment> {
    let deployment = state.deployment_service.get(deployment_id).await?;
    if deployment.application_customer_id != key.application_customer_id {
        return Err(AppError::not_found("Deployment", deployment_id.to_string()));
    }
    Ok(deployment)
}

fn ensure_active_deployment(deployment: &ApplicationDeployment) -> Result<()> {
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
