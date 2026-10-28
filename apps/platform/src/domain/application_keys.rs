use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

// ─── Entities ────────────────────────────────────────────────────────────────

/// A centrally issued application key.
/// Application keys are NOT the license identity — they are activation tokens
/// that may be associated with a license upon activation.
#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct ApplicationKey {
    pub id: Uuid,
    pub application_id: Uuid,
    pub key_type: ApplicationKeyType,
    pub edition_id: Option<Uuid>,
    pub plan_id: Option<Uuid>,
    /// BLAKE3 hash of the normalized key. The raw key is never stored.
    pub key_hash: String,
    /// First 5 characters for identification/lookup without exposing the full key.
    pub key_prefix: String,
    pub status: ApplicationKeyStatus,
    pub issued_to_customer_id: Option<Uuid>,
    pub generated_at: DateTime<Utc>,
    pub issued_at: Option<DateTime<Utc>>,
    pub activated_at: Option<DateTime<Utc>>,
    /// License term in days after redemption; None means perpetual.
    pub license_validity_days: Option<i64>,
    pub revoked_at: Option<DateTime<Utc>>,
    pub revoked_by: Option<String>,
    pub revocation_reason: Option<String>,
    pub expires_at: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum ApplicationKeyType {
    CustomerBound,
    Redeemable,
}

impl ApplicationKeyType {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::CustomerBound => "customer_bound",
            Self::Redeemable => "redeemable",
        }
    }

    pub fn from_str(value: &str) -> Option<Self> {
        match value {
            "customer_bound" => Some(Self::CustomerBound),
            "redeemable" => Some(Self::Redeemable),
            _ => None,
        }
    }
}

// ─── Value Objects ───────────────────────────────────────────────────────────

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum ApplicationKeyStatus {
    Generated,
    Issued,
    Activated,
    Revoked,
    Expired,
    Replaced,
}

impl ApplicationKeyStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Generated => "generated",
            Self::Issued => "issued",
            Self::Activated => "activated",
            Self::Revoked => "revoked",
            Self::Expired => "expired",
            Self::Replaced => "replaced",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "generated" => Some(Self::Generated),
            "issued" => Some(Self::Issued),
            "activated" => Some(Self::Activated),
            "revoked" => Some(Self::Revoked),
            "expired" => Some(Self::Expired),
            "replaced" => Some(Self::Replaced),
            _ => None,
        }
    }

    /// Issued keys can activate, and activated keys can add seats to their license.
    pub fn can_activate(&self) -> bool {
        matches!(self, Self::Issued | Self::Activated)
    }
}

// ─── Repository Trait ────────────────────────────────────────────────────────

#[async_trait::async_trait]
pub trait ApplicationKeyRepository: Send + Sync {
    async fn create(&self, key: &ApplicationKey) -> crate::error::Result<()>;
    async fn find_by_id(&self, id: Uuid) -> crate::error::Result<Option<ApplicationKey>>;
    async fn find_by_hash(&self, key_hash: &str) -> crate::error::Result<Option<ApplicationKey>>;
    async fn list_by_application(
        &self,
        application_id: Uuid,
    ) -> crate::error::Result<Vec<ApplicationKey>>;
    async fn list_by_customer(
        &self,
        customer_id: Uuid,
    ) -> crate::error::Result<Vec<ApplicationKey>>;
    async fn update(&self, key: &ApplicationKey) -> crate::error::Result<()>;
    async fn bind_unassigned_to_customer(
        &self,
        key_id: Uuid,
        customer_id: Uuid,
    ) -> crate::error::Result<bool>;
}

#[cfg(test)]
mod tests {
    use super::ApplicationKeyType;

    #[test]
    fn application_key_type_is_serialized_for_dashboard_contract() {
        assert_eq!(
            serde_json::to_string(&ApplicationKeyType::CustomerBound).unwrap(),
            "\"customer_bound\""
        );
        assert_eq!(
            serde_json::to_string(&ApplicationKeyType::Redeemable).unwrap(),
            "\"redeemable\""
        );
        assert_eq!(
            ApplicationKeyType::from_str("redeemable"),
            Some(ApplicationKeyType::Redeemable)
        );
    }
}
