use crate::domain::product_keys::*;
use crate::error::Result;
use crate::infrastructure::database::entities::product_keys::{
    ActiveModel as KeyActiveModel, Column as KeyColumn, Entity as KeyEntity, Model as KeyModel,
};
use sea_orm::{
    ActiveModelTrait, ColumnTrait, DatabaseConnection, EntityTrait, QueryFilter, QueryOrder, Set,
    sea_query::Expr,
};
use uuid::Uuid;

pub struct PgProductKeyRepository {
    db: DatabaseConnection,
}
impl PgProductKeyRepository {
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
impl ProductKeyRepository for PgProductKeyRepository {
    async fn create(&self, k: &ProductKey) -> Result<()> {
        KeyActiveModel {
            id: Set(k.id.to_string()),
            product_id: Set(k.product_id.to_string()),
            key_type: Set(k.key_type.as_str().to_owned()),
            edition_id: Set(k.edition_id.map(|v| v.to_string())),
            plan_id: Set(k.plan_id.map(|v| v.to_string())),
            key_hash: Set(k.key_hash.clone()),
            key_prefix: Set(k.key_prefix.clone()),
            status: Set(k.status.as_str().to_owned()),
            issued_to_organization_id: Set(k.issued_to_organization_id.map(|v| v.to_string())),
            generated_at: Set(k.generated_at.to_rfc3339()),
            issued_at: Set(k.issued_at.map(|v| v.to_rfc3339())),
            activated_at: Set(k.activated_at.map(|v| v.to_rfc3339())),
            license_validity_days: Set(k.license_validity_days),
            revoked_at: Set(k.revoked_at.map(|v| v.to_rfc3339())),
            revoked_by: Set(k.revoked_by.clone()),
            revocation_reason: Set(k.revocation_reason.clone()),
            expires_at: Set(k.expires_at.map(|v| v.to_rfc3339())),
            created_at: Set(k.created_at.to_rfc3339()),
        }
        .insert(&self.db)
        .await?;
        Ok(())
    }

    async fn find_by_id(&self, id: Uuid) -> Result<Option<ProductKey>> {
        Ok(KeyEntity::find()
            .filter(KeyColumn::Id.eq(id.to_string()))
            .one(&self.db)
            .await?
            .map(KeyModel::into_domain))
    }

    async fn find_by_hash(&self, key_hash: &str) -> Result<Option<ProductKey>> {
        Ok(KeyEntity::find()
            .filter(KeyColumn::KeyHash.eq(key_hash))
            .one(&self.db)
            .await?
            .map(KeyModel::into_domain))
    }

    async fn list_by_product(&self, product_id: Uuid) -> Result<Vec<ProductKey>> {
        Ok(KeyEntity::find()
            .filter(KeyColumn::ProductId.eq(product_id.to_string()))
            .order_by_desc(KeyColumn::CreatedAt)
            .all(&self.db)
            .await?
            .into_iter()
            .map(KeyModel::into_domain)
            .collect())
    }

    async fn list_by_organization(&self, org_id: Uuid) -> Result<Vec<ProductKey>> {
        Ok(KeyEntity::find()
            .filter(KeyColumn::IssuedToOrganizationId.eq(org_id.to_string()))
            .order_by_desc(KeyColumn::CreatedAt)
            .all(&self.db)
            .await?
            .into_iter()
            .map(KeyModel::into_domain)
            .collect())
    }

    async fn update(&self, k: &ProductKey) -> Result<()> {
        KeyActiveModel {
            id: Set(k.id.to_string()),
            status: Set(k.status.as_str().to_owned()),
            issued_to_organization_id: Set(k.issued_to_organization_id.map(|v| v.to_string())),
            issued_at: Set(k.issued_at.map(|v| v.to_rfc3339())),
            activated_at: Set(k.activated_at.map(|v| v.to_rfc3339())),
            revoked_at: Set(k.revoked_at.map(|v| v.to_rfc3339())),
            revoked_by: Set(k.revoked_by.clone()),
            revocation_reason: Set(k.revocation_reason.clone()),
            expires_at: Set(k.expires_at.map(|v| v.to_rfc3339())),
            ..Default::default()
        }
        .update(&self.db)
        .await?;
        Ok(())
    }

    async fn bind_unassigned_to_organization(
        &self,
        key_id: Uuid,
        organization_id: Uuid,
    ) -> Result<bool> {
        let result = KeyEntity::update_many()
            .col_expr(
                KeyColumn::IssuedToOrganizationId,
                Expr::value(organization_id.to_string()),
            )
            .filter(KeyColumn::Id.eq(key_id.to_string()))
            .filter(KeyColumn::Status.eq(ProductKeyStatus::Issued.as_str()))
            .filter(KeyColumn::IssuedToOrganizationId.is_null())
            .exec(&self.db)
            .await?;
        Ok(result.rows_affected == 1)
    }
}

impl KeyModel {
    fn into_domain(self) -> ProductKey {
        ProductKey {
            id: Uuid::parse_str(&self.id).unwrap(),
            product_id: Uuid::parse_str(&self.product_id).unwrap(),
            key_type: ProductKeyType::from_str(&self.key_type)
                .unwrap_or(ProductKeyType::OrganizationBound),
            edition_id: self
                .edition_id
                .as_ref()
                .and_then(|v| Uuid::parse_str(v).ok()),
            plan_id: self.plan_id.as_ref().and_then(|v| Uuid::parse_str(v).ok()),
            key_hash: self.key_hash,
            key_prefix: self.key_prefix,
            status: ProductKeyStatus::from_str(&self.status).unwrap_or(ProductKeyStatus::Generated),
            issued_to_organization_id: self
                .issued_to_organization_id
                .as_ref()
                .and_then(|v| Uuid::parse_str(v).ok()),
            generated_at: parse_dt(&self.generated_at),
            issued_at: parse_opt_dt(&self.issued_at),
            activated_at: parse_opt_dt(&self.activated_at),
            license_validity_days: self.license_validity_days,
            revoked_at: parse_opt_dt(&self.revoked_at),
            revoked_by: self.revoked_by,
            revocation_reason: self.revocation_reason,
            expires_at: parse_opt_dt(&self.expires_at),
            created_at: parse_dt(&self.created_at),
        }
    }
}
