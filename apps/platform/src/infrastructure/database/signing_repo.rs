use crate::domain::signing::*;
use crate::error::Result;
use crate::infrastructure::database::entities::signing_keys::{
    ActiveModel as SigningKeyActiveModel, Column as SigningKeyColumn, Entity as SigningKeyEntity,
    Model as SigningKeyModel,
};
use sea_orm::{
    ActiveModelTrait, ColumnTrait, DatabaseConnection, EntityTrait, QueryFilter, QueryOrder, Set,
};
use uuid::Uuid;

pub struct PgSigningKeyRepository {
    db: DatabaseConnection,
}
impl PgSigningKeyRepository {
    pub fn new(db: DatabaseConnection) -> Self {
        Self { db }
    }
}

fn parse_dt(s: &str) -> chrono::DateTime<chrono::Utc> {
    chrono::DateTime::parse_from_rfc3339(s)
        .map(|dt| dt.with_timezone(&chrono::Utc))
        .unwrap_or_else(|_| chrono::Utc::now())
}
fn parse_opt_dt(s: &Option<String>) -> Option<chrono::DateTime<chrono::Utc>> {
    s.as_ref().and_then(|v| {
        chrono::DateTime::parse_from_rfc3339(v)
            .ok()
            .map(|dt| dt.with_timezone(&chrono::Utc))
    })
}

#[async_trait::async_trait]
impl SigningKeyRepository for PgSigningKeyRepository {
    async fn create(&self, k: &SigningKey) -> Result<()> {
        SigningKeyActiveModel {
            id: Set(k.id.to_string()),
            key_version: Set(k.key_version),
            algorithm: Set(k.algorithm.clone()),
            public_key_b64: Set(k.public_key_b64.clone()),
            private_key_encrypted_b64: Set(k.private_key_encrypted_b64.clone()),
            status: Set(k.status.as_str().to_owned()),
            created_at: Set(k.created_at.to_rfc3339()),
            rotated_at: Set(k.rotated_at.map(|v| v.to_rfc3339())),
        }
        .insert(&self.db)
        .await?;
        Ok(())
    }

    async fn find_active(&self) -> Result<Option<SigningKey>> {
        Ok(SigningKeyEntity::find()
            .filter(SigningKeyColumn::Status.eq("active"))
            .order_by_desc(SigningKeyColumn::KeyVersion)
            .one(&self.db)
            .await?
            .map(SigningKeyModel::into_domain))
    }

    async fn find_by_id(&self, id: Uuid) -> Result<Option<SigningKey>> {
        Ok(SigningKeyEntity::find()
            .filter(SigningKeyColumn::Id.eq(id.to_string()))
            .one(&self.db)
            .await?
            .map(SigningKeyModel::into_domain))
    }

    async fn find_by_kid(&self, kid: &str) -> Result<Option<SigningKey>> {
        Ok(SigningKeyEntity::find()
            .filter(SigningKeyColumn::Id.eq(kid))
            .one(&self.db)
            .await?
            .map(SigningKeyModel::into_domain))
    }

    async fn list_all(&self) -> Result<Vec<SigningKey>> {
        Ok(SigningKeyEntity::find()
            .order_by_desc(SigningKeyColumn::KeyVersion)
            .all(&self.db)
            .await?
            .into_iter()
            .map(SigningKeyModel::into_domain)
            .collect())
    }

    async fn update(&self, k: &SigningKey) -> Result<()> {
        SigningKeyActiveModel {
            id: Set(k.id.to_string()),
            status: Set(k.status.as_str().to_owned()),
            rotated_at: Set(k.rotated_at.map(|v| v.to_rfc3339())),
            ..Default::default()
        }
        .update(&self.db)
        .await?;
        Ok(())
    }
}

impl SigningKeyModel {
    fn into_domain(self) -> SigningKey {
        SigningKey {
            id: Uuid::parse_str(&self.id).unwrap(),
            key_version: self.key_version,
            algorithm: self.algorithm,
            public_key_b64: self.public_key_b64,
            private_key_encrypted_b64: self.private_key_encrypted_b64,
            status: SigningKeyStatus::from_str(&self.status).unwrap_or(SigningKeyStatus::Active),
            created_at: parse_dt(&self.created_at),
            rotated_at: parse_opt_dt(&self.rotated_at),
        }
    }
}
