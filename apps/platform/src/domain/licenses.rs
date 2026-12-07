use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

// ─── Entities ────────────────────────────────────────────────────────────────

/// A License grants an customer rights to use a application under specific terms.
/// Licenses are separate from Application Keys (a key activates a license).
/// Licenses are separate from Activations (an activation consumes a license seat).
#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct License {
    pub id: Uuid,
    pub application_id: Uuid,
    pub customer_id: Uuid,
    pub customer_name: Option<String>,
    pub application_customer_id: Uuid,
    pub edition_id: Option<Uuid>,
    pub plan_id: Option<Uuid>,
    pub application_key_id: Option<Uuid>,
    pub status: LicenseStatus,
    pub issued_at: DateTime<Utc>,
    pub valid_from: DateTime<Utc>,
    pub valid_until: Option<DateTime<Utc>>,
    /// Maximum version this license supports (e.g. "2.x" or None for unlimited).
    pub max_version: Option<String>,
    /// Minimum version required.
    pub min_version: Option<String>,
    // ── Offline policy ──
    pub offline_allowed: bool,
    pub offline_grace_period_days: Option<i32>,
    pub verification_interval_hours: Option<i32>,
    // ── Lifecycle ──
    pub renewal_state: RenewalState,
    pub suspended_at: Option<DateTime<Utc>>,
    pub revoked_at: Option<DateTime<Utc>>,
    pub revoked_by: Option<String>,
    pub revocation_reason: Option<String>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

/// An entitlement granted to a specific license.
#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct LicenseEntitlement {
    pub id: Uuid,
    pub license_id: Uuid,
    pub entitlement_definition_id: Uuid,
    /// The entitlement definition's stable_key, denormalized for the signed document.
    pub entitlement_key: String,
    pub granted: bool,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub value: Option<String>,
    pub created_at: DateTime<Utc>,
}

/// A limit enforced on a specific license.
#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct LicenseLimit {
    pub id: Uuid,
    pub license_id: Uuid,
    pub limit_definition_id: Uuid,
    /// The limit definition's stable_key, denormalized for the signed document.
    pub limit_key: String,
    pub max_value: Option<i64>,
    pub created_at: DateTime<Utc>,
}

// ─── Value Objects ───────────────────────────────────────────────────────────

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum LicenseStatus {
    Active,
    Suspended,
    Revoked,
    Expired,
}

impl LicenseStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Active => "active",
            Self::Suspended => "suspended",
            Self::Revoked => "revoked",
            Self::Expired => "expired",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "active" => Some(Self::Active),
            "suspended" => Some(Self::Suspended),
            "revoked" => Some(Self::Revoked),
            "expired" => Some(Self::Expired),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum RenewalState {
    /// Not up for renewal yet.
    None,
    /// Approaching expiry.
    Pending,
    /// Renewed (a new valid_until was applied).
    Renewed,
    /// Customer chose not to renew.
    Lapsed,
}

impl RenewalState {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::None => "none",
            Self::Pending => "pending",
            Self::Renewed => "renewed",
            Self::Lapsed => "lapsed",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "none" => Some(Self::None),
            "pending" => Some(Self::Pending),
            "renewed" => Some(Self::Renewed),
            "lapsed" => Some(Self::Lapsed),
            _ => None,
        }
    }
}

// ─── Repository Trait ────────────────────────────────────────────────────────

#[async_trait::async_trait]
pub trait LicenseRepository: Send + Sync {
    async fn create(&self, license: &License) -> crate::error::Result<()>;
    async fn create_with_grants(
        &self,
        license: &License,
        entitlements: &[LicenseEntitlement],
        limits: &[LicenseLimit],
    ) -> crate::error::Result<()>;
    async fn find_by_id(&self, id: Uuid) -> crate::error::Result<Option<License>>;
    async fn find_by_application_key_id(
        &self,
        application_key_id: Uuid,
    ) -> crate::error::Result<Option<License>>;
    async fn list_by_application(&self, application_id: Uuid)
    -> crate::error::Result<Vec<License>>;
    async fn list_by_customer(&self, customer_id: Uuid) -> crate::error::Result<Vec<License>>;
    async fn update(&self, license: &License) -> crate::error::Result<()>;
    async fn update_with_grants(
        &self,
        license: &License,
        entitlements: &[LicenseEntitlement],
        limits: &[LicenseLimit],
    ) -> crate::error::Result<()>;
    async fn count_active_activations(&self, license_id: Uuid) -> crate::error::Result<i32>;

    // License entitlements
    async fn add_entitlement(&self, ent: &LicenseEntitlement) -> crate::error::Result<()>;
    async fn list_entitlements(
        &self,
        license_id: Uuid,
    ) -> crate::error::Result<Vec<LicenseEntitlement>>;

    // License limits
    async fn add_limit(&self, limit: &LicenseLimit) -> crate::error::Result<()>;
    async fn list_limits(&self, license_id: Uuid) -> crate::error::Result<Vec<LicenseLimit>>;
}
