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

#[derive(Debug, Clone, Serialize, utoipa::ToSchema)]
pub struct ApplicationKeyView {
    pub id: Uuid,
    pub application_id: Uuid,
    pub key_type: ApplicationKeyType,
    pub edition_id: Option<Uuid>,
    pub edition_name: Option<String>,
    pub plan_id: Option<Uuid>,
    pub plan_name: Option<String>,
    pub key_prefix: String,
    pub status: ApplicationKeyStatus,
    pub issued_to_customer_id: Option<Uuid>,
    pub customer_name: Option<String>,
    pub generated_at: DateTime<Utc>,
    pub issued_at: Option<DateTime<Utc>>,
    pub activated_at: Option<DateTime<Utc>>,
    pub license_validity_days: Option<i64>,
    pub revoked_at: Option<DateTime<Utc>>,
    pub revoked_by: Option<String>,
    pub revocation_reason: Option<String>,
    pub expires_at: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
}

impl From<ApplicationKey> for ApplicationKeyView {
    fn from(key: ApplicationKey) -> Self {
        Self {
            id: key.id,
            application_id: key.application_id,
            key_type: key.key_type,
            edition_id: key.edition_id,
            edition_name: None,
            plan_id: key.plan_id,
            plan_name: None,
            key_prefix: key.key_prefix,
            status: key.status,
            issued_to_customer_id: key.issued_to_customer_id,
            customer_name: None,
            generated_at: key.generated_at,
            issued_at: key.issued_at,
            activated_at: key.activated_at,
            license_validity_days: key.license_validity_days,
            revoked_at: key.revoked_at,
            revoked_by: key.revoked_by,
            revocation_reason: key.revocation_reason,
            expires_at: key.expires_at,
            created_at: key.created_at,
        }
    }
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
    ) -> crate::error::Result<Vec<ApplicationKeyView>>;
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
    use super::{ApplicationKey, ApplicationKeyStatus, ApplicationKeyType, ApplicationKeyView};
    use chrono::Utc;
    use uuid::Uuid;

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

    #[test]
    fn application_key_view_does_not_expose_the_stored_hash() {
        let now = Utc::now();
        let view = ApplicationKeyView::from(ApplicationKey {
            id: Uuid::new_v4(),
            application_id: Uuid::new_v4(),
            key_type: ApplicationKeyType::Redeemable,
            edition_id: None,
            plan_id: None,
            key_hash: "private-hash".to_owned(),
            key_prefix: "APP-123".to_owned(),
            status: ApplicationKeyStatus::Issued,
            issued_to_customer_id: None,
            generated_at: now,
            issued_at: Some(now),
            activated_at: None,
            license_validity_days: None,
            revoked_at: None,
            revoked_by: None,
            revocation_reason: None,
            expires_at: None,
            created_at: now,
        });

        let serialized = serde_json::to_value(view).unwrap();
        assert!(serialized.get("key_hash").is_none());
        assert_eq!(serialized["key_prefix"], "APP-123");
    }
}
