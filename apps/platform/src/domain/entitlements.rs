use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

// ─── Entities ────────────────────────────────────────────────────────────────

/// A product-specific entitlement definition.
/// Each product defines its own entitlements. Example:
///   Orbis: "students", "enrollment", "ai", "multi_branch"
///   FutureProduct: "projects", "integrations", "analytics"
///
/// The platform does NOT hardcode entitlement names into the global schema.
#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct EntitlementDefinition {
    pub id: Uuid,
    pub product_id: Uuid,
    /// Stable identifier within the product. Example: "students", "ai".
    pub stable_key: String,
    pub name: String,
    pub description: Option<String>,
    pub entitlement_type: EntitlementType,
    pub status: DefinitionStatus,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

/// A product-specific limit definition.
/// Each product defines its own limits. Example:
///   Orbis: "students.max", "users.max", "devices.max"
///   FutureProduct: "projects.max", "storage_gb.max"
///
/// The platform does NOT assume resource names.
#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct LimitDefinition {
    pub id: Uuid,
    pub product_id: Uuid,
    /// Stable identifier within the product. Example: "students.max".
    pub stable_key: String,
    pub name: String,
    pub description: Option<String>,
    /// Unit of measurement. Example: "users", "GB", "devices".
    pub unit: Option<String>,
    pub status: DefinitionStatus,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

// ─── Value Objects ───────────────────────────────────────────────────────────

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum EntitlementType {
    /// Boolean entitlement: granted or not.
    Boolean,
    /// Numeric limit entitlement: up to N.
    Limit,
    /// Tiered entitlement: specific tier level.
    Tier,
}

impl EntitlementType {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Boolean => "boolean",
            Self::Limit => "limit",
            Self::Tier => "tier",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "boolean" => Some(Self::Boolean),
            "limit" => Some(Self::Limit),
            "tier" => Some(Self::Tier),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum DefinitionStatus {
    Active,
    Deprecated,
    Disabled,
}

impl DefinitionStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Active => "active",
            Self::Deprecated => "deprecated",
            Self::Disabled => "disabled",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "active" => Some(Self::Active),
            "deprecated" => Some(Self::Deprecated),
            "disabled" => Some(Self::Disabled),
            _ => None,
        }
    }
}

// ─── Repository Trait ────────────────────────────────────────────────────────

#[async_trait::async_trait]
pub trait EntitlementRepository: Send + Sync {
    // Entitlement definitions
    async fn create_entitlement(&self, def: &EntitlementDefinition) -> crate::error::Result<()>;
    async fn find_entitlement_by_id(
        &self,
        id: Uuid,
    ) -> crate::error::Result<Option<EntitlementDefinition>>;
    async fn find_entitlement_by_key(
        &self,
        product_id: Uuid,
        stable_key: &str,
    ) -> crate::error::Result<Option<EntitlementDefinition>>;
    async fn list_entitlements_by_product(
        &self,
        product_id: Uuid,
    ) -> crate::error::Result<Vec<EntitlementDefinition>>;
    async fn update_entitlement(&self, def: &EntitlementDefinition) -> crate::error::Result<()>;
    async fn delete_entitlement(&self, id: Uuid) -> crate::error::Result<()>;

    // Limit definitions
    async fn create_limit(&self, def: &LimitDefinition) -> crate::error::Result<()>;
    async fn find_limit_by_id(&self, id: Uuid) -> crate::error::Result<Option<LimitDefinition>>;
    async fn find_limit_by_key(
        &self,
        product_id: Uuid,
        stable_key: &str,
    ) -> crate::error::Result<Option<LimitDefinition>>;
    async fn list_limits_by_product(
        &self,
        product_id: Uuid,
    ) -> crate::error::Result<Vec<LimitDefinition>>;
    async fn update_limit(&self, def: &LimitDefinition) -> crate::error::Result<()>;
}
