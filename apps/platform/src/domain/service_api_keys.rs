use chrono::{DateTime, Utc};
use uuid::Uuid;

#[derive(Debug, Clone)]
pub struct ServiceApiKey {
    pub id: Uuid,
    pub customer_id: Uuid,
    pub application_customer_id: Uuid,
    pub name: String,
    pub key_prefix: String,
    pub key_hash: String,
    pub license_id: Option<Uuid>,
    pub scopes: Vec<String>,
    pub created_by: Uuid,
    pub created_at: DateTime<Utc>,
    pub expires_at: Option<DateTime<Utc>>,
    pub last_used_at: Option<DateTime<Utc>>,
    pub revoked_at: Option<DateTime<Utc>>,
}

impl ServiceApiKey {
    /// Check if this API key grants a specific scope.
    /// Legacy keys with empty `scopes` are treated as having full default deployment scopes.
    pub fn has_scope(&self, scope: &str) -> bool {
        if self.scopes.is_empty() {
            return matches!(
                scope,
                "deployments:read" | "deployments:write" | "entitlements:read"
            );
        }
        self.scopes.iter().any(|s| s == "*" || s == scope)
    }
}

#[async_trait::async_trait]
pub trait ServiceApiKeyRepository: Send + Sync {
    async fn create(&self, key: &ServiceApiKey) -> crate::error::Result<()>;
    async fn find_active_by_hash(
        &self,
        key_hash: &str,
    ) -> crate::error::Result<Option<ServiceApiKey>>;
    async fn find_by_id(&self, id: Uuid) -> crate::error::Result<Option<ServiceApiKey>>;
    async fn list_by_application_customer(
        &self,
        application_customer_id: Uuid,
    ) -> crate::error::Result<Vec<ServiceApiKey>>;
    async fn touch_last_used(&self, id: Uuid, used_at: DateTime<Utc>) -> crate::error::Result<()>;
    async fn revoke(&self, id: Uuid, revoked_at: DateTime<Utc>) -> crate::error::Result<()>;
}
