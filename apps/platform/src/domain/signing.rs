use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

// ─── Entities ────────────────────────────────────────────────────────────────

/// Cryptographic signing key used to sign license/entitlement documents.
/// Private keys are stored encrypted. Applications only receive the public key.
#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct SigningKey {
    pub id: Uuid,
    pub key_version: i32,
    pub algorithm: String,
    /// Base64-encoded public key bytes.
    pub public_key_b64: String,
    /// Base64-encoded encrypted private key bytes.
    /// In applicationion, this should be encrypted with a master key from a KMS.
    /// For the initial implementation, the raw private key is base64-encoded.
    pub private_key_encrypted_b64: String,
    pub status: SigningKeyStatus,
    pub created_at: DateTime<Utc>,
    pub rotated_at: Option<DateTime<Utc>>,
}

/// A signed entitlement document that can be verified offline by a application.
/// This is the artifact delivered to the application runtime.
#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct SignedEntitlement {
    /// Document format version.
    pub v: u32,
    /// Signing key ID for key rotation support.
    pub kid: String,
    /// Algorithm identifier.
    pub alg: String,
    /// The entitlement payload.
    pub payload: EntitlementPayload,
    /// Base64-encoded Ed25519 signature of the compact serde_json payload.
    pub sig: String,
}

/// The entitlement payload included in the signed document.
/// Contains only information needed by the application runtime.
#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct EntitlementPayload {
    pub license_id: String,
    pub application_key: String,
    pub application_id: String,
    pub customer_id: String,
    pub edition_key: Option<String>,
    pub plan_key: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub plan_name: Option<String>,
    pub entitlements: Vec<EntitlementGrant>,
    pub limits: Vec<LimitGrant>,
    pub activation_id: String,
    pub installation_id: String,
    pub issued_at: DateTime<Utc>,
    pub valid_from: DateTime<Utc>,
    pub valid_until: Option<DateTime<Utc>>,
    pub offline_allowed: bool,
    pub offline_grace_period_days: Option<i32>,
    pub verification_interval_hours: Option<i32>,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct EntitlementGrant {
    pub key: String,
    pub granted: bool,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub value: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct LimitGrant {
    pub key: String,
    pub max_value: Option<i64>,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn entitlement_payload_serializes_utc_timestamps_as_datetime_values() {
        let timestamp = DateTime::parse_from_rfc3339("2026-10-10T00:53:49.435+00:00")
            .expect("timestamp should be valid")
            .with_timezone(&Utc);
        let payload = EntitlementPayload {
            license_id: "license".to_owned(),
            application_key: "ORBIS-TEST".to_owned(),
            application_id: "application".to_owned(),
            customer_id: "customer".to_owned(),
            edition_key: None,
            plan_key: None,
            plan_name: None,
            entitlements: Vec::new(),
            limits: Vec::new(),
            activation_id: "activation".to_owned(),
            installation_id: "installation".to_owned(),
            issued_at: timestamp,
            valid_from: timestamp,
            valid_until: Some(timestamp),
            offline_allowed: true,
            offline_grace_period_days: Some(7),
            verification_interval_hours: Some(1),
        };

        let serialized = serde_json::to_value(payload).expect("payload should serialize");
        assert_eq!(serialized["issued_at"], "2026-10-10T00:53:49.435Z");
        assert_eq!(serialized["valid_from"], "2026-10-10T00:53:49.435Z");
        assert_eq!(serialized["valid_until"], "2026-10-10T00:53:49.435Z");
    }

    #[test]
    fn optional_entitlement_values_preserve_boolean_payload_compatibility() {
        let boolean = EntitlementGrant {
            key: "feature".to_owned(),
            granted: true,
            value: None,
        };
        assert_eq!(
            serde_json::to_value(boolean).expect("grant should serialize"),
            serde_json::json!({ "key": "feature", "granted": true })
        );

        let tier = EntitlementGrant {
            key: "plan_tier".to_owned(),
            granted: true,
            value: Some("enterprise".to_owned()),
        };
        assert_eq!(
            serde_json::to_value(tier).expect("grant should serialize")["value"],
            "enterprise"
        );
    }
}

// ─── Value Objects ───────────────────────────────────────────────────────────

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum SigningKeyStatus {
    Active,
    Rotated,
    Revoked,
}

impl SigningKeyStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Active => "active",
            Self::Rotated => "rotated",
            Self::Revoked => "revoked",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "active" => Some(Self::Active),
            "rotated" => Some(Self::Rotated),
            "revoked" => Some(Self::Revoked),
            _ => None,
        }
    }
}

// ─── Signing Service Trait ───────────────────────────────────────────────────

#[async_trait::async_trait]
pub trait SigningService: Send + Sync {
    /// Sign an entitlement payload and return a complete signed document.
    async fn sign_entitlement(
        &self,
        payload: EntitlementPayload,
    ) -> crate::error::Result<SignedEntitlement>;

    /// Verify a signed entitlement document.
    async fn verify_entitlement(&self, document: &SignedEntitlement) -> crate::error::Result<bool>;

    /// Get the active public key for applications to embed.
    async fn get_active_public_key(&self) -> crate::error::Result<(String, String)>;

    /// Rotate the signing key. The old key is marked as Rotated but kept for verification.
    async fn rotate_key(&self) -> crate::error::Result<SigningKey>;
}

// ─── Signing Key Repository ─────────────────────────────────────────────────

#[async_trait::async_trait]
pub trait SigningKeyRepository: Send + Sync {
    async fn create(&self, key: &SigningKey) -> crate::error::Result<()>;
    async fn find_active(&self) -> crate::error::Result<Option<SigningKey>>;
    async fn find_by_id(&self, id: Uuid) -> crate::error::Result<Option<SigningKey>>;
    async fn find_by_kid(&self, kid: &str) -> crate::error::Result<Option<SigningKey>>;
    async fn list_all(&self) -> crate::error::Result<Vec<SigningKey>>;
    async fn update(&self, key: &SigningKey) -> crate::error::Result<()>;
}
