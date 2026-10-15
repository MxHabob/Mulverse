use chrono::{DateTime, Utc};
use sea_orm::{
    ActiveModelTrait, ColumnTrait, DatabaseConnection, EntityTrait, QueryFilter, QueryOrder, Set,
};
use uuid::Uuid;

use crate::domain::orbis_api_keys::{OrbisApiKey, OrbisApiKeyRepository};
use crate::error::Result;
use crate::infrastructure::database::entities::orbis_api_keys::{
    ActiveModel, Column, Entity, Model,
};

pub struct PgOrbisApiKeyRepository {
    db: DatabaseConnection,
}

impl PgOrbisApiKeyRepository {
    pub fn new(db: DatabaseConnection) -> Self {
        Self { db }
    }
}

#[async_trait::async_trait]
impl OrbisApiKeyRepository for PgOrbisApiKeyRepository {
    async fn create(&self, key: &OrbisApiKey) -> Result<()> {
        ActiveModel {
            id: Set(key.id.to_string()),
            organization_id: Set(key.organization_id.to_string()),
            product_organization_id: Set(key.product_organization_id.to_string()),
            key_hash: Set(key.key_hash.clone()),
            created_by: Set(key.created_by.to_string()),
            created_at: Set(key.created_at.into()),
            revoked_at: Set(key.revoked_at.map(Into::into)),
        }
        .insert(&self.db)
        .await?;
        Ok(())
    }

    async fn find_active_by_hash(&self, key_hash: &str) -> Result<Option<OrbisApiKey>> {
        Entity::find()
            .filter(Column::KeyHash.eq(key_hash))
            .filter(Column::RevokedAt.is_null())
            .one(&self.db)
            .await?
            .map(Model::into_domain)
            .transpose()
    }

    async fn find_by_id(&self, id: Uuid) -> Result<Option<OrbisApiKey>> {
        Entity::find_by_id(id.to_string())
            .one(&self.db)
            .await?
            .map(Model::into_domain)
            .transpose()
    }

    async fn list_by_product_organization(
        &self,
        product_organization_id: Uuid,
    ) -> Result<Vec<OrbisApiKey>> {
        Entity::find()
            .filter(Column::ProductOrganizationId.eq(product_organization_id.to_string()))
            .order_by_desc(Column::CreatedAt)
            .all(&self.db)
            .await?
            .into_iter()
            .map(Model::into_domain)
            .collect()
    }

    async fn revoke(&self, id: Uuid, revoked_at: DateTime<Utc>) -> Result<()> {
        if let Some(model) = Entity::find_by_id(id.to_string()).one(&self.db).await? {
            let mut active: ActiveModel = model.into();
            active.revoked_at = Set(Some(revoked_at.into()));
            active.update(&self.db).await?;
        }
        Ok(())
    }
}

impl Model {
    fn into_domain(self) -> Result<OrbisApiKey> {
        Ok(OrbisApiKey {
            id: Uuid::parse_str(&self.id)
                .map_err(|error| crate::error::AppError::internal(error.to_string()))?,
            organization_id: Uuid::parse_str(&self.organization_id)
                .map_err(|error| crate::error::AppError::internal(error.to_string()))?,
            product_organization_id: Uuid::parse_str(&self.product_organization_id)
                .map_err(|error| crate::error::AppError::internal(error.to_string()))?,
            key_hash: self.key_hash,
            created_by: Uuid::parse_str(&self.created_by)
                .map_err(|error| crate::error::AppError::internal(error.to_string()))?,
            created_at: self.created_at.with_timezone(&Utc),
            revoked_at: self.revoked_at.map(|value| value.with_timezone(&Utc)),
        })
    }
}
