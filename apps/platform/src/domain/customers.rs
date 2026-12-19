use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

// ─── Entities ────────────────────────────────────────────────────────────────

/// An customer that may own licenses for one or more applications.
#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct Customer {
    pub id: Uuid,
    pub name: String,
    pub slug: String,
    pub profile: Option<CustomerProfile>,
    pub status: CustomerStatus,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, utoipa::ToSchema)]
pub struct CustomerProfile {
    pub name_ar: Option<String>,
    pub institution_type: String,
    pub customer_size: Option<String>,
    pub educational_track: Option<String>,
    pub country_code: Option<String>,
    pub country_name: Option<String>,
    pub region_name: Option<String>,
    pub city: Option<String>,
    pub latitude: Option<f64>,
    pub longitude: Option<f64>,
    #[serde(default)]
    pub custom_domain: Option<String>,
    #[serde(default)]
    pub admin_name: Option<String>,
    #[serde(default)]
    pub admin_email: Option<String>,
    #[serde(default)]
    pub admin_phone: Option<String>,
}

/// The explicit relationship between a application and an customer.
/// An customer may have zero, one, or many applications.
/// Each application-customer pair represents a distinct deployment/instance.
#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct ApplicationCustomer {
    pub id: Uuid,
    pub application_id: Uuid,
    pub customer_id: Uuid,
    pub status: ApplicationCustomerStatus,
    /// Deployment context: applicationion, staging, development, etc.
    pub environment: Option<String>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

// ─── Value Objects ───────────────────────────────────────────────────────────

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum CustomerStatus {
    Active,
    Suspended,
    Terminated,
}

impl CustomerStatus {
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
pub enum ApplicationCustomerStatus {
    Active,
    Suspended,
    Terminated,
}

impl ApplicationCustomerStatus {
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
pub trait CustomerRepository: Send + Sync {
    async fn create(&self, org: &Customer) -> crate::error::Result<()>;
    async fn find_by_id(&self, id: Uuid) -> crate::error::Result<Option<Customer>>;
    async fn find_by_slug(&self, slug: &str) -> crate::error::Result<Option<Customer>>;
    async fn list_all(&self) -> crate::error::Result<Vec<Customer>>;
    async fn update(&self, org: &Customer) -> crate::error::Result<()>;
    async fn delete(&self, id: Uuid) -> crate::error::Result<()>;

    async fn create_application_customer(
        &self,
        po: &ApplicationCustomer,
    ) -> crate::error::Result<()>;
    async fn find_application_customer(
        &self,
        application_id: Uuid,
        customer_id: Uuid,
    ) -> crate::error::Result<Option<ApplicationCustomer>>;
    async fn find_application_customer_by_id(
        &self,
        id: Uuid,
    ) -> crate::error::Result<Option<ApplicationCustomer>>;
    async fn list_by_customer(
        &self,
        customer_id: Uuid,
    ) -> crate::error::Result<Vec<ApplicationCustomer>>;
    async fn list_by_application(
        &self,
        application_id: Uuid,
    ) -> crate::error::Result<Vec<ApplicationCustomer>>;
    async fn update_application_customer(
        &self,
        po: &ApplicationCustomer,
    ) -> crate::error::Result<()>;
}
