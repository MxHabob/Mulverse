use chrono::{DateTime, Utc};
use sea_orm::{
    ActiveModelTrait, ColumnTrait, DatabaseConnection, EntityTrait, QueryFilter, QueryOrder, Set,
    sea_query::Expr,
};
use uuid::Uuid;

use crate::domain::service_api_keys::{ServiceApiKey, ServiceApiKeyRepository};
use crate::error::Result;
use crate::infrastructure::database::entities::service_api_keys::{
    ActiveModel, Column, Entity, Model,
};

pub struct PgServiceApiKeyRepository {
    db: DatabaseConnection,
}

impl PgServiceApiKeyRepository {
    pub fn new(db: DatabaseConnection) -> Self {
        Self { db }
    }
}

#[async_trait::async_trait]
impl ServiceApiKeyRepository for PgServiceApiKeyRepository {
    async fn create(&self, key: &ServiceApiKey) -> Result<()> {
        let scopes_json = serde_json::to_string(&key.scopes)
            .map_err(|e| crate::error::AppError::internal(e.to_string()))?;
        ActiveModel {
            id: Set(key.id.to_string()),
            customer_id: Set(key.customer_id.to_string()),
            application_customer_id: Set(key.application_customer_id.to_string()),
            name: Set(key.name.clone()),
            key_prefix: Set(key.key_prefix.clone()),
            key_hash: Set(key.key_hash.clone()),
            license_id: Set(key.license_id.map(|id| id.to_string())),
            scopes_json: Set(scopes_json),
            created_by: Set(key.created_by.to_string()),
            created_at: Set(key.created_at.into()),
            expires_at: Set(key.expires_at.map(Into::into)),
            last_used_at: Set(key.last_used_at.map(Into::into)),
            revoked_at: Set(key.revoked_at.map(Into::into)),
        }
        .insert(&self.db)
        .await?;
        Ok(())
    }

    async fn find_active_by_hash(&self, key_hash: &str) -> Result<Option<ServiceApiKey>> {
        Entity::find()
            .filter(Column::KeyHash.eq(key_hash))
            .filter(Column::RevokedAt.is_null())
            .one(&self.db)
            .await?
            .map(Model::into_domain)
            .transpose()
    }

    async fn find_by_id(&self, id: Uuid) -> Result<Option<ServiceApiKey>> {
        Entity::find_by_id(id.to_string())
            .one(&self.db)
            .await?
            .map(Model::into_domain)
            .transpose()
    }

    async fn list_by_application_customer(
        &self,
        application_customer_id: Uuid,
    ) -> Result<Vec<ServiceApiKey>> {
        Entity::find()
            .filter(Column::ApplicationCustomerId.eq(application_customer_id.to_string()))
            .order_by_desc(Column::CreatedAt)
            .all(&self.db)
            .await?
            .into_iter()
            .map(Model::into_domain)
            .collect()
    }

    async fn touch_last_used(&self, id: Uuid, used_at: DateTime<Utc>) -> Result<()> {
        // Direct single-statement UPDATE without redundant SELECT.
        let dt: chrono::DateTime<chrono::FixedOffset> = used_at.into();
        Entity::update_many()
            .col_expr(Column::LastUsedAt, Expr::value(Some(dt)))
            .filter(Column::Id.eq(id.to_string()))
            .exec(&self.db)
            .await?;
        Ok(())
    }

    async fn revoke(&self, id: Uuid, revoked_at: DateTime<Utc>) -> Result<()> {
        let dt: chrono::DateTime<chrono::FixedOffset> = revoked_at.into();
        Entity::update_many()
            .col_expr(Column::RevokedAt, Expr::value(Some(dt)))
            .filter(Column::Id.eq(id.to_string()))
            .filter(Column::RevokedAt.is_null())
            .exec(&self.db)
            .await?;
        Ok(())
    }
}

impl Model {
    fn into_domain(self) -> Result<ServiceApiKey> {
        let license_id = self
            .license_id
            .as_deref()
            .filter(|s| !s.trim().is_empty())
            .map(Uuid::parse_str)
            .transpose()
            .map_err(|error| crate::error::AppError::internal(error.to_string()))?;
        let scopes: Vec<String> = serde_json::from_str(&self.scopes_json).unwrap_or_default();

        Ok(ServiceApiKey {
            id: Uuid::parse_str(&self.id)
                .map_err(|error| crate::error::AppError::internal(error.to_string()))?,
            customer_id: Uuid::parse_str(&self.customer_id)
                .map_err(|error| crate::error::AppError::internal(error.to_string()))?,
            application_customer_id: Uuid::parse_str(&self.application_customer_id)
                .map_err(|error| crate::error::AppError::internal(error.to_string()))?,
            name: self.name,
            key_prefix: self.key_prefix,
            key_hash: self.key_hash,
            license_id,
            scopes,
            created_by: Uuid::parse_str(&self.created_by)
                .map_err(|error| crate::error::AppError::internal(error.to_string()))?,
            created_at: self.created_at.with_timezone(&Utc),
            expires_at: self.expires_at.map(|value| value.with_timezone(&Utc)),
            last_used_at: self.last_used_at.map(|value| value.with_timezone(&Utc)),
            revoked_at: self.revoked_at.map(|value| value.with_timezone(&Utc)),
        })
    }
}
