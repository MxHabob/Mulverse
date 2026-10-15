use chrono::{DateTime, Utc};
use uuid::Uuid;

#[derive(Debug, Clone)]
pub struct OrbisApiKey {
    pub id: Uuid,
    pub organization_id: Uuid,
    pub product_organization_id: Uuid,
    pub key_hash: String,
    pub created_by: Uuid,
    pub created_at: DateTime<Utc>,
    pub revoked_at: Option<DateTime<Utc>>,
}

#[async_trait::async_trait]
pub trait OrbisApiKeyRepository: Send + Sync {
    async fn create(&self, key: &OrbisApiKey) -> crate::error::Result<()>;
    async fn find_active_by_hash(
        &self,
        key_hash: &str,
    ) -> crate::error::Result<Option<OrbisApiKey>>;
    async fn find_by_id(&self, id: Uuid) -> crate::error::Result<Option<OrbisApiKey>>;
    async fn list_by_product_organization(
        &self,
        product_organization_id: Uuid,
    ) -> crate::error::Result<Vec<OrbisApiKey>>;
    async fn revoke(&self, id: Uuid, revoked_at: DateTime<Utc>) -> crate::error::Result<()>;
}
