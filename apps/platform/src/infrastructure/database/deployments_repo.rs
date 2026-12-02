use crate::domain::deployments::{
    ApplicationDeployment, DeploymentEndpoint, DeploymentRepository, DeploymentStatus,
    DeploymentVerificationStatus, EndpointNetworkScope, EndpointStatus,
};
use crate::error::{AppError, Result};
use crate::infrastructure::database::entities::{
    deployment_endpoints::{
        ActiveModel as EndpointActiveModel, Column as EndpointColumn, Entity as EndpointEntity,
        Model as EndpointModel,
    },
    deployments::{
        ActiveModel as DeploymentActiveModel, Column as DeploymentColumn,
        Entity as DeploymentEntity, Model as DeploymentModel,
    },
};
use sea_orm::{
    ActiveModelTrait, ColumnTrait, DatabaseConnection, EntityTrait, QueryFilter, QueryOrder, Set,
    TransactionTrait,
};
use uuid::Uuid;

pub struct PgDeploymentRepository {
    db: DatabaseConnection,
}

impl PgDeploymentRepository {
    pub fn new(db: DatabaseConnection) -> Self {
        Self { db }
    }
}

#[async_trait::async_trait]
impl DeploymentRepository for PgDeploymentRepository {
    async fn create(&self, deployment: &ApplicationDeployment) -> Result<()> {
        DeploymentActiveModel {
            id: Set(deployment.id.to_string()),
            application_customer_id: Set(deployment.application_customer_id.to_string()),
            name: Set(deployment.name.clone()),
            environment: Set(deployment.environment.clone()),
            status: Set(deployment.status.as_str().to_owned()),
            verification_status: Set(deployment.verification_status.as_str().to_owned()),
            created_at: Set(deployment.created_at.into()),
            updated_at: Set(deployment.updated_at.into()),
        }
        .insert(&self.db)
        .await?;
        Ok(())
    }

    async fn find_by_id(&self, id: Uuid) -> Result<Option<ApplicationDeployment>> {
        DeploymentEntity::find_by_id(id.to_string())
            .one(&self.db)
            .await?
            .map(DeploymentModel::into_domain)
            .transpose()
    }

    async fn list_all(&self) -> Result<Vec<ApplicationDeployment>> {
        DeploymentEntity::find()
            .order_by_desc(DeploymentColumn::CreatedAt)
            .all(&self.db)
            .await?
            .into_iter()
            .map(DeploymentModel::into_domain)
            .collect()
    }

    async fn list_by_application_customer(
        &self,
        application_customer_id: Uuid,
    ) -> Result<Vec<ApplicationDeployment>> {
        DeploymentEntity::find()
            .filter(DeploymentColumn::ApplicationCustomerId.eq(application_customer_id.to_string()))
            .order_by_asc(DeploymentColumn::CreatedAt)
            .all(&self.db)
            .await?
            .into_iter()
            .map(DeploymentModel::into_domain)
            .collect()
    }

    async fn update(&self, deployment: &ApplicationDeployment) -> Result<()> {
        DeploymentActiveModel {
            id: Set(deployment.id.to_string()),
            name: Set(deployment.name.clone()),
            environment: Set(deployment.environment.clone()),
            status: Set(deployment.status.as_str().to_owned()),
            verification_status: Set(deployment.verification_status.as_str().to_owned()),
            updated_at: Set(deployment.updated_at.into()),
            ..Default::default()
        }
        .update(&self.db)
        .await?;
        Ok(())
    }

    async fn create_endpoint_and_reset_verification(
        &self,
        endpoint: &DeploymentEndpoint,
        deployment: &ApplicationDeployment,
    ) -> Result<()> {
        let transaction = self.db.begin().await?;
        endpoint_active_model(endpoint).insert(&transaction).await?;
        deployment_active_model(deployment)
            .update(&transaction)
            .await?;
        transaction.commit().await?;
        Ok(())
    }

    async fn update_endpoint_and_reset_verification(
        &self,
        endpoint: &DeploymentEndpoint,
        deployment: Option<&ApplicationDeployment>,
    ) -> Result<()> {
        let transaction = self.db.begin().await?;
        endpoint_active_model(endpoint).update(&transaction).await?;
        if let Some(deployment) = deployment {
            deployment_active_model(deployment)
                .update(&transaction)
                .await?;
        }
        transaction.commit().await?;
        Ok(())
    }

    async fn find_endpoint_by_id(&self, id: Uuid) -> Result<Option<DeploymentEndpoint>> {
        EndpointEntity::find_by_id(id.to_string())
            .one(&self.db)
            .await?
            .map(EndpointModel::into_domain)
            .transpose()
    }

    async fn list_endpoints(&self, deployment_id: Uuid) -> Result<Vec<DeploymentEndpoint>> {
        EndpointEntity::find()
            .filter(EndpointColumn::DeploymentId.eq(deployment_id.to_string()))
            .order_by_asc(EndpointColumn::CreatedAt)
            .all(&self.db)
            .await?
            .into_iter()
            .map(EndpointModel::into_domain)
            .collect()
    }
}

fn endpoint_active_model(endpoint: &DeploymentEndpoint) -> EndpointActiveModel {
    EndpointActiveModel {
        id: Set(endpoint.id.to_string()),
        deployment_id: Set(endpoint.deployment_id.to_string()),
        url: Set(endpoint.url.clone()),
        network_scope: Set(endpoint.network_scope.as_str().to_owned()),
        status: Set(endpoint.status.as_str().to_owned()),
        created_at: Set(endpoint.created_at.into()),
        updated_at: Set(endpoint.updated_at.into()),
    }
}

fn deployment_active_model(deployment: &ApplicationDeployment) -> DeploymentActiveModel {
    DeploymentActiveModel {
        id: Set(deployment.id.to_string()),
        name: Set(deployment.name.clone()),
        environment: Set(deployment.environment.clone()),
        status: Set(deployment.status.as_str().to_owned()),
        verification_status: Set(deployment.verification_status.as_str().to_owned()),
        updated_at: Set(deployment.updated_at.into()),
        ..Default::default()
    }
}

impl DeploymentModel {
    fn into_domain(self) -> Result<ApplicationDeployment> {
        Ok(ApplicationDeployment {
            id: parse_uuid(&self.id, "deployment")?,
            application_customer_id: parse_uuid(
                &self.application_customer_id,
                "application customer",
            )?,
            name: self.name,
            environment: self.environment,
            status: DeploymentStatus::from_str(&self.status)
                .ok_or_else(|| AppError::internal("Stored deployment status is invalid"))?,
            verification_status: DeploymentVerificationStatus::from_str(&self.verification_status)
                .ok_or_else(|| {
                    AppError::internal("Stored deployment verification status is invalid")
                })?,
            created_at: self.created_at.with_timezone(&chrono::Utc),
            updated_at: self.updated_at.with_timezone(&chrono::Utc),
        })
    }
}

impl EndpointModel {
    fn into_domain(self) -> Result<DeploymentEndpoint> {
        Ok(DeploymentEndpoint {
            id: parse_uuid(&self.id, "endpoint")?,
            deployment_id: parse_uuid(&self.deployment_id, "deployment")?,
            url: self.url,
            network_scope: EndpointNetworkScope::from_str(&self.network_scope)
                .ok_or_else(|| AppError::internal("Stored endpoint network scope is invalid"))?,
            status: EndpointStatus::from_str(&self.status)
                .ok_or_else(|| AppError::internal("Stored endpoint status is invalid"))?,
            created_at: self.created_at.with_timezone(&chrono::Utc),
            updated_at: self.updated_at.with_timezone(&chrono::Utc),
        })
    }
}

fn parse_uuid(value: &str, resource: &str) -> Result<Uuid> {
    Uuid::parse_str(value)
        .map_err(|error| AppError::internal(format!("Stored {resource} ID is invalid: {error}")))
}
