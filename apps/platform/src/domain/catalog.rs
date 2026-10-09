use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

// ─── Entities ────────────────────────────────────────────────────────────────

/// A product edition groups plans under a commercial category.
/// Example: Orbis "School" edition, Orbis "University" edition.
/// Each product defines its own editions — they are product-specific.
#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct ProductEdition {
    pub id: Uuid,
    pub product_id: Uuid,
    /// Stable identifier within the product. Example: "SCHOOL", "UNIVERSITY".
    pub stable_key: String,
    pub name: String,
    pub description: Option<String>,
    pub status: CatalogItemStatus,
    pub display_order: i32,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

/// A plan within an edition defines a specific commercial tier.
/// Example: "Basic", "Professional", "Enterprise" under "School" edition.
#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct ProductPlan {
    pub id: Uuid,
    pub product_id: Uuid,
    pub edition_id: Uuid,
    /// Stable identifier within the edition. Example: "BASIC", "PROFESSIONAL".
    pub stable_key: String,
    pub name: String,
    pub description: Option<String>,
    pub status: CatalogItemStatus,
    pub display_order: i32,
    pub entitlements: Vec<PlanEntitlement>,
    pub limits: Vec<PlanLimit>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct PlanEntitlement {
    pub entitlement_definition_id: Uuid,
    pub granted: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct PlanLimit {
    pub limit_definition_id: Uuid,
    pub max_value: Option<i64>,
}

// ─── Value Objects ───────────────────────────────────────────────────────────

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum CatalogItemStatus {
    Active,
    Deprecated,
    Disabled,
}

impl CatalogItemStatus {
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
pub trait CatalogRepository: Send + Sync {
    // Editions
    async fn create_edition(&self, edition: &ProductEdition) -> crate::error::Result<()>;
    async fn find_edition_by_id(&self, id: Uuid) -> crate::error::Result<Option<ProductEdition>>;
    async fn list_editions_by_product(
        &self,
        product_id: Uuid,
    ) -> crate::error::Result<Vec<ProductEdition>>;
    async fn update_edition(&self, edition: &ProductEdition) -> crate::error::Result<()>;
    async fn delete_edition(&self, id: Uuid) -> crate::error::Result<()>;

    // Plans
    async fn create_plan(&self, plan: &ProductPlan) -> crate::error::Result<()>;
    async fn find_plan_by_id(&self, id: Uuid) -> crate::error::Result<Option<ProductPlan>>;
    async fn list_plans_by_edition(
        &self,
        edition_id: Uuid,
    ) -> crate::error::Result<Vec<ProductPlan>>;
    async fn list_plans_by_product(
        &self,
        product_id: Uuid,
    ) -> crate::error::Result<Vec<ProductPlan>>;
    async fn update_plan(&self, plan: &ProductPlan) -> crate::error::Result<()>;
    async fn delete_plan(&self, id: Uuid) -> crate::error::Result<()>;
}
