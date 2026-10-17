use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

// ─── Entities ────────────────────────────────────────────────────────────────

/// An organization that may own licenses for one or more products.
#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct Organization {
    pub id: Uuid,
    pub name: String,
    pub slug: String,
    pub profile: Option<OrganizationProfile>,
    pub status: OrganizationStatus,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, utoipa::ToSchema)]
pub struct OrganizationProfile {
    pub name_ar: Option<String>,
    pub institution_type: String,
    pub organization_size: Option<String>,
    pub educational_track: Option<String>,
    pub country_code: Option<String>,
    pub country_name: Option<String>,
    pub region_name: Option<String>,
    pub city: Option<String>,
    pub latitude: Option<f64>,
    pub longitude: Option<f64>,
}

/// The explicit relationship between a product and an organization.
/// An organization may have zero, one, or many products.
/// Each product-organization pair represents a distinct deployment/instance.
#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct ProductOrganization {
    pub id: Uuid,
    pub product_id: Uuid,
    pub organization_id: Uuid,
    pub status: ProductOrganizationStatus,
    /// Deployment context: production, staging, development, etc.
    pub environment: Option<String>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

// ─── Value Objects ───────────────────────────────────────────────────────────

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum OrganizationStatus {
    Active,
    Suspended,
    Terminated,
}

impl OrganizationStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Active => "active",
            Self::Suspended => "suspended",
            Self::Terminated => "terminated",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "active" => Some(Self::Active),
            "suspended" => Some(Self::Suspended),
            "terminated" => Some(Self::Terminated),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum ProductOrganizationStatus {
    Active,
    Suspended,
    Terminated,
}

impl ProductOrganizationStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Active => "active",
            Self::Suspended => "suspended",
            Self::Terminated => "terminated",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "active" => Some(Self::Active),
            "suspended" => Some(Self::Suspended),
            "terminated" => Some(Self::Terminated),
            _ => None,
        }
    }
}

// ─── Repository Trait ────────────────────────────────────────────────────────

#[async_trait::async_trait]
pub trait OrganizationRepository: Send + Sync {
    async fn create(&self, org: &Organization) -> crate::error::Result<()>;
    async fn find_by_id(&self, id: Uuid) -> crate::error::Result<Option<Organization>>;
    async fn find_by_slug(&self, slug: &str) -> crate::error::Result<Option<Organization>>;
    async fn list_all(&self) -> crate::error::Result<Vec<Organization>>;
    async fn update(&self, org: &Organization) -> crate::error::Result<()>;
    async fn delete(&self, id: Uuid) -> crate::error::Result<()>;

    async fn create_product_organization(
        &self,
        po: &ProductOrganization,
    ) -> crate::error::Result<()>;
    async fn find_product_organization(
        &self,
        product_id: Uuid,
        organization_id: Uuid,
    ) -> crate::error::Result<Option<ProductOrganization>>;
    async fn find_product_organization_by_id(
        &self,
        id: Uuid,
    ) -> crate::error::Result<Option<ProductOrganization>>;
    async fn list_by_organization(
        &self,
        organization_id: Uuid,
    ) -> crate::error::Result<Vec<ProductOrganization>>;
    async fn list_by_product(
        &self,
        product_id: Uuid,
    ) -> crate::error::Result<Vec<ProductOrganization>>;
    async fn update_product_organization(
        &self,
        po: &ProductOrganization,
    ) -> crate::error::Result<()>;
}
