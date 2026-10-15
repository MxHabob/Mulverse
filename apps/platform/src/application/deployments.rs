use std::sync::Arc;

use chrono::Utc;
use serde::Deserialize;
use url::Url;
use uuid::Uuid;

use crate::domain::audit::{AuditEvent, AuditRepository};
use crate::domain::deployments::{
    DeploymentEndpoint, DeploymentRepository, DeploymentStatus, DeploymentVerificationStatus,
    EndpointNetworkScope, EndpointStatus, ProductDeployment,
};
use crate::domain::organizations::{OrganizationRepository, OrganizationStatus};
use crate::error::{AppError, Result};

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct CreateDeploymentRequest {
    pub name: String,
    pub environment: String,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct UpdateDeploymentRequest {
    pub name: Option<String>,
    pub environment: Option<String>,
    pub status: Option<DeploymentStatus>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct CreateDeploymentEndpointRequest {
    pub url: String,
    pub network_scope: EndpointNetworkScope,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct UpdateDeploymentEndpointRequest {
    pub url: Option<String>,
    pub status: Option<EndpointStatus>,
}

#[derive(Clone, Copy)]
pub struct DeploymentActor {
    pub id: Uuid,
    pub actor_type: &'static str,
}

pub struct DeploymentService {
    deployment_repo: Arc<dyn DeploymentRepository>,
    organization_repo: Arc<dyn OrganizationRepository>,
    audit_repo: Arc<dyn AuditRepository>,
}

impl DeploymentService {
    pub fn new(
        deployment_repo: Arc<dyn DeploymentRepository>,
        organization_repo: Arc<dyn OrganizationRepository>,
        audit_repo: Arc<dyn AuditRepository>,
    ) -> Self {
        Self {
            deployment_repo,
            organization_repo,
            audit_repo,
        }
    }

    pub async fn create(
        &self,
        organization_id: Uuid,
        product_organization_id: Uuid,
        actor: DeploymentActor,
        request: CreateDeploymentRequest,
    ) -> Result<ProductDeployment> {
        let relationship = self
            .find_relationship(organization_id, product_organization_id)
            .await?;
        if relationship.status != crate::domain::organizations::ProductOrganizationStatus::Active {
            return Err(AppError::validation(
                "Product is not active for this organization",
            ));
        }
        let now = Utc::now();
        let deployment = ProductDeployment {
            id: Uuid::new_v4(),
            product_organization_id: relationship.id,
            name: validate_label(&request.name, "Deployment name")?,
            environment: validate_label(&request.environment, "Deployment environment")?,
            status: DeploymentStatus::Active,
            verification_status: DeploymentVerificationStatus::Pending,
            created_at: now,
            updated_at: now,
        };
        self.deployment_repo.create(&deployment).await?;
        self.audit(
            "DEPLOYMENT_CREATED",
            &deployment,
            "CREATE",
            format!("Created deployment {}", deployment.id),
            actor.id,
            actor.actor_type,
        )
        .await?;
        Ok(deployment)
    }

    pub async fn list_for_organization(
        &self,
        organization_id: Uuid,
        product_organization_id: Uuid,
    ) -> Result<Vec<ProductDeployment>> {
        self.find_relationship(organization_id, product_organization_id)
            .await?;
        self.deployment_repo
            .list_by_product_organization(product_organization_id)
            .await
    }

    pub async fn get(&self, id: Uuid) -> Result<ProductDeployment> {
        self.deployment_repo
            .find_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("Deployment", id.to_string()))
    }

    pub async fn list_endpoints(&self, id: Uuid) -> Result<Vec<DeploymentEndpoint>> {
        self.get(id).await?;
        self.deployment_repo.list_endpoints(id).await
    }

    pub async fn get_endpoint(&self, id: Uuid) -> Result<DeploymentEndpoint> {
        self.deployment_repo
            .find_endpoint_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("Deployment endpoint", id.to_string()))
    }

    pub async fn update(
        &self,
        id: Uuid,
        actor: DeploymentActor,
        request: UpdateDeploymentRequest,
    ) -> Result<ProductDeployment> {
        if request.name.is_none() && request.environment.is_none() && request.status.is_none() {
            return Err(AppError::validation(
                "At least one deployment field must be provided",
            ));
        }
        let mut deployment = self.get(id).await?;
        let old_name = deployment.name.clone();
        let old_environment = deployment.environment.clone();
        let old_status = deployment.status;
        if let Some(name) = request.name {
            deployment.name = validate_label(&name, "Deployment name")?;
        }
        if let Some(environment) = request.environment {
            deployment.environment = validate_label(&environment, "Deployment environment")?;
        }
        if let Some(status) = request.status {
            if deployment.status == DeploymentStatus::Revoked && status != DeploymentStatus::Revoked
            {
                return Err(AppError::conflict(
                    "A revoked deployment cannot be reactivated",
                ));
            }
            deployment.status = status;
        }
        if old_name != deployment.name
            || old_environment != deployment.environment
            || old_status != deployment.status
        {
            reset_verification(&mut deployment);
        }
        deployment.updated_at = Utc::now();
        self.deployment_repo.update(&deployment).await?;
        self.audit(
            "DEPLOYMENT_UPDATED",
            &deployment,
            "UPDATE",
            format!("Updated deployment {}", deployment.id),
            actor.id,
            actor.actor_type,
        )
        .await?;
        Ok(deployment)
    }

    pub async fn create_endpoint(
        &self,
        deployment_id: Uuid,
        actor: DeploymentActor,
        request: CreateDeploymentEndpointRequest,
    ) -> Result<DeploymentEndpoint> {
        let mut deployment = self.get(deployment_id).await?;
        let now = Utc::now();
        let endpoint = DeploymentEndpoint {
            id: Uuid::new_v4(),
            deployment_id,
            url: validate_endpoint_url(&request.url, request.network_scope)?,
            network_scope: request.network_scope,
            status: EndpointStatus::Pending,
            created_at: now,
            updated_at: now,
        };
        reset_verification(&mut deployment);
        deployment.updated_at = now;
        self.deployment_repo
            .create_endpoint_and_reset_verification(&endpoint, &deployment)
            .await?;
        self.audit(
            "DEPLOYMENT_ENDPOINT_CREATED",
            &deployment,
            "CREATE_ENDPOINT",
            format!("Created pending endpoint {}", endpoint.id),
            actor.id,
            actor.actor_type,
        )
        .await?;
        Ok(endpoint)
    }

    pub async fn update_endpoint(
        &self,
        id: Uuid,
        actor: DeploymentActor,
        request: UpdateDeploymentEndpointRequest,
    ) -> Result<DeploymentEndpoint> {
        if request.url.is_none() && request.status.is_none() {
            return Err(AppError::validation(
                "At least one endpoint field must be provided",
            ));
        }
        let mut endpoint = self
            .deployment_repo
            .find_endpoint_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("Deployment endpoint", id.to_string()))?;
        let previous_status = endpoint.status;
        let changed_url = request.url.is_some();
        if previous_status == EndpointStatus::Revoked && changed_url {
            return Err(AppError::conflict("A revoked endpoint cannot be modified"));
        }
        if let Some(url) = request.url {
            endpoint.url = validate_endpoint_url(&url, endpoint.network_scope)?;
            endpoint.status = EndpointStatus::Pending;
        }
        if let Some(status) = request.status {
            if previous_status == EndpointStatus::Revoked && status != EndpointStatus::Revoked {
                return Err(AppError::conflict(
                    "A revoked endpoint cannot be reactivated",
                ));
            }
            endpoint.status = status;
        }
        endpoint.updated_at = Utc::now();
        let mut deployment = self.get(endpoint.deployment_id).await?;
        let reset_trust = changed_url || endpoint.status != previous_status;
        if reset_trust {
            reset_verification(&mut deployment);
            deployment.updated_at = endpoint.updated_at;
        }
        self.deployment_repo
            .update_endpoint_and_reset_verification(&endpoint, reset_trust.then_some(&deployment))
            .await?;
        self.audit(
            "DEPLOYMENT_ENDPOINT_UPDATED",
            &deployment,
            "UPDATE_ENDPOINT",
            format!("Updated endpoint {}", endpoint.id),
            actor.id,
            actor.actor_type,
        )
        .await?;
        Ok(endpoint)
    }

    async fn find_relationship(
        &self,
        organization_id: Uuid,
        product_organization_id: Uuid,
    ) -> Result<crate::domain::organizations::ProductOrganization> {
        let organization = self
            .organization_repo
            .find_by_id(organization_id)
            .await?
            .ok_or_else(|| AppError::not_found("Organization", organization_id.to_string()))?;
        if organization.status != OrganizationStatus::Active {
            return Err(AppError::validation("Organization is not active"));
        }
        self.organization_repo
            .list_by_organization(organization_id)
            .await?
            .into_iter()
            .find(|relationship| relationship.id == product_organization_id)
            .ok_or_else(|| {
                AppError::not_found("Organization product", product_organization_id.to_string())
            })
    }

    async fn audit(
        &self,
        event_type: &str,
        deployment: &ProductDeployment,
        action: &str,
        details: String,
        actor_id: Uuid,
        actor_type: &str,
    ) -> Result<()> {
        let relationship = self
            .organization_repo
            .find_product_organization_by_id(deployment.product_organization_id)
            .await?
            .ok_or_else(|| {
                AppError::not_found(
                    "Organization product",
                    deployment.product_organization_id.to_string(),
                )
            })?;
        let event = AuditEvent::new(
            event_type,
            "ProductDeployment",
            deployment.id.to_string(),
            action,
        )
        .with_actor(actor_id.to_string(), actor_type)
        .with_organization(relationship.organization_id)
        .with_product(relationship.product_id)
        .with_details(details);
        self.audit_repo.create(&event).await
    }
}

fn reset_verification(deployment: &mut ProductDeployment) {
    deployment.verification_status = DeploymentVerificationStatus::Pending;
}

fn validate_label(value: &str, label: &str) -> Result<String> {
    let value = value.trim();
    if value.is_empty() || value.chars().count() > 100 {
        return Err(AppError::validation(format!(
            "{label} must contain 1 to 100 characters"
        )));
    }
    Ok(value.to_owned())
}

fn validate_endpoint_url(value: &str, scope: EndpointNetworkScope) -> Result<String> {
    let value = value.trim();
    let url = Url::parse(value).map_err(|_| AppError::validation("Endpoint URL is invalid"))?;
    let allowed_scheme = match scope {
        EndpointNetworkScope::Public => url.scheme() == "https",
        EndpointNetworkScope::LocalNetwork => matches!(url.scheme(), "https" | "http"),
    };
    if !allowed_scheme
        || url.host_str().is_none()
        || !url.username().is_empty()
        || url.password().is_some()
        || url.query().is_some()
        || url.fragment().is_some()
    {
        return Err(AppError::validation(
            "Endpoint URL must use an allowed scheme and must not contain credentials, query parameters, or fragments",
        ));
    }
    Ok(url.to_string().trim_end_matches('/').to_owned())
}

#[cfg(test)]
mod tests {
    use super::validate_endpoint_url;
    use crate::domain::deployments::EndpointNetworkScope;

    #[test]
    fn public_endpoints_require_https_and_reject_embedded_secrets() {
        for url in [
            "http://school.example",
            "https://user:password@school.example",
            "https://school.example?token=secret",
            "https://school.example/#fragment",
            "not a url",
        ] {
            assert!(
                validate_endpoint_url(url, EndpointNetworkScope::Public).is_err(),
                "{url}"
            );
        }
        assert_eq!(
            validate_endpoint_url("https://school.example/api", EndpointNetworkScope::Public)
                .unwrap(),
            "https://school.example/api"
        );
    }

    #[test]
    fn local_endpoints_may_use_http_but_not_embedded_credentials() {
        assert!(
            validate_endpoint_url(
                "http://school.local:8080",
                EndpointNetworkScope::LocalNetwork
            )
            .is_ok()
        );
        assert!(
            validate_endpoint_url(
                "http://user:password@school.local",
                EndpointNetworkScope::LocalNetwork
            )
            .is_err()
        );
    }
}
