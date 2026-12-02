use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct ApplicationDeployment {
    pub id: Uuid,
    pub application_customer_id: Uuid,
    pub name: String,
    pub environment: String,
    pub status: DeploymentStatus,
    pub verification_status: DeploymentVerificationStatus,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct DeploymentEndpoint {
    pub id: Uuid,
    pub deployment_id: Uuid,
    pub url: String,
    pub network_scope: EndpointNetworkScope,
    pub status: EndpointStatus,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum DeploymentStatus {
    Active,
    Suspended,
    Revoked,
}

impl DeploymentStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Active => "active",
            Self::Suspended => "suspended",
            Self::Revoked => "revoked",
        }
    }

    pub fn from_str(value: &str) -> Option<Self> {
        match value {
            "active" => Some(Self::Active),
            "suspended" => Some(Self::Suspended),
            "revoked" => Some(Self::Revoked),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum DeploymentVerificationStatus {
    Pending,
    Verified,
    Failed,
}

impl DeploymentVerificationStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Pending => "pending",
            Self::Verified => "verified",
            Self::Failed => "failed",
        }
    }

    pub fn from_str(value: &str) -> Option<Self> {
        match value {
            "pending" => Some(Self::Pending),
            "verified" => Some(Self::Verified),
            "failed" => Some(Self::Failed),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum EndpointNetworkScope {
    Public,
    LocalNetwork,
}

impl EndpointNetworkScope {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Public => "public",
            Self::LocalNetwork => "local_network",
        }
    }

    pub fn from_str(value: &str) -> Option<Self> {
        match value {
            "public" => Some(Self::Public),
            "local_network" => Some(Self::LocalNetwork),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum EndpointStatus {
    Active,
    Pending,
    Disabled,
    Revoked,
}

impl EndpointStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Active => "active",
            Self::Pending => "pending",
            Self::Disabled => "disabled",
            Self::Revoked => "revoked",
        }
    }

    pub fn from_str(value: &str) -> Option<Self> {
        match value {
            "active" => Some(Self::Active),
            "pending" => Some(Self::Pending),
            "disabled" => Some(Self::Disabled),
            "revoked" => Some(Self::Revoked),
            _ => None,
        }
    }
}

#[async_trait::async_trait]
pub trait DeploymentRepository: Send + Sync {
    async fn create(&self, deployment: &ApplicationDeployment) -> crate::error::Result<()>;
    async fn find_by_id(&self, id: Uuid) -> crate::error::Result<Option<ApplicationDeployment>>;
    async fn list_all(&self) -> crate::error::Result<Vec<ApplicationDeployment>>;
    async fn list_by_application_customer(
        &self,
        application_customer_id: Uuid,
    ) -> crate::error::Result<Vec<ApplicationDeployment>>;
    async fn update(&self, deployment: &ApplicationDeployment) -> crate::error::Result<()>;
    async fn create_endpoint_and_reset_verification(
        &self,
        endpoint: &DeploymentEndpoint,
        deployment: &ApplicationDeployment,
    ) -> crate::error::Result<()>;
    async fn find_endpoint_by_id(
        &self,
        id: Uuid,
    ) -> crate::error::Result<Option<DeploymentEndpoint>>;
    async fn list_endpoints(
        &self,
        deployment_id: Uuid,
    ) -> crate::error::Result<Vec<DeploymentEndpoint>>;
    async fn update_endpoint_and_reset_verification(
        &self,
        endpoint: &DeploymentEndpoint,
        deployment: Option<&ApplicationDeployment>,
    ) -> crate::error::Result<()>;
}
