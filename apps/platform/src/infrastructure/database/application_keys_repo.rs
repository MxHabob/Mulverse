use crate::domain::application_keys::*;
use crate::error::Result;
use crate::infrastructure::database::entities::application_keys::{
    ActiveModel as KeyActiveModel, Column as KeyColumn, Entity as KeyEntity, Model as KeyModel,
};
use crate::infrastructure::database::entities::{
    application_editions, application_plans, customers,
};
use sea_orm::{
    ActiveModelTrait, ColumnTrait, DatabaseConnection, EntityTrait, QueryFilter, QueryOrder, Set,
    sea_query::Expr,
};
use std::collections::HashMap;
use uuid::Uuid;

pub struct PgApplicationKeyRepository {
    db: DatabaseConnection,
}
impl PgApplicationKeyRepository {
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
impl ApplicationKeyRepository for PgApplicationKeyRepository {
    async fn create(&self, k: &ApplicationKey) -> Result<()> {
        KeyActiveModel {
            id: Set(k.id.to_string()),
            application_id: Set(k.application_id.to_string()),
            key_type: Set(k.key_type.as_str().to_owned()),
            edition_id: Set(k.edition_id.map(|v| v.to_string())),
            plan_id: Set(k.plan_id.map(|v| v.to_string())),
            key_hash: Set(k.key_hash.clone()),
            key_prefix: Set(k.key_prefix.clone()),
            status: Set(k.status.as_str().to_owned()),
            issued_to_customer_id: Set(k.issued_to_customer_id.map(|v| v.to_string())),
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

    async fn find_by_id(&self, id: Uuid) -> Result<Option<ApplicationKey>> {
        Ok(KeyEntity::find()
            .filter(KeyColumn::Id.eq(id.to_string()))
            .one(&self.db)
            .await?
            .map(KeyModel::into_domain))
    }

    async fn find_by_hash(&self, key_hash: &str) -> Result<Option<ApplicationKey>> {
        Ok(KeyEntity::find()
            .filter(KeyColumn::KeyHash.eq(key_hash))
            .one(&self.db)
            .await?
            .map(KeyModel::into_domain))
    }

    async fn list_by_application(&self, application_id: Uuid) -> Result<Vec<ApplicationKeyView>> {
        let keys = KeyEntity::find()
            .filter(KeyColumn::ApplicationId.eq(application_id.to_string()))
            .order_by_desc(KeyColumn::CreatedAt)
            .all(&self.db)
            .await?;

        let customer_ids = keys
            .iter()
            .filter_map(|key| key.issued_to_customer_id.clone())
            .collect::<Vec<_>>();
        let plan_ids = keys
            .iter()
            .filter_map(|key| key.plan_id.clone())
            .collect::<Vec<_>>();
        let edition_ids = keys
            .iter()
            .filter_map(|key| key.edition_id.clone())
            .collect::<Vec<_>>();

        let customer_names = async {
            if customer_ids.is_empty() {
                Ok::<HashMap<String, String>, sea_orm::DbErr>(HashMap::new())
            } else {
                Ok(customers::Entity::find()
                    .filter(customers::Column::Id.is_in(customer_ids))
                    .all(&self.db)
                    .await?
                    .into_iter()
                    .map(|customer| (customer.id, customer.name))
                    .collect())
            }
        };
        let plan_names = async {
            if plan_ids.is_empty() {
                Ok::<HashMap<String, String>, sea_orm::DbErr>(HashMap::new())
            } else {
                Ok(application_plans::Entity::find()
                    .filter(application_plans::Column::Id.is_in(plan_ids))
                    .all(&self.db)
                    .await?
                    .into_iter()
                    .map(|plan| (plan.id, plan.name))
                    .collect())
            }
        };
        let edition_names = async {
            if edition_ids.is_empty() {
                Ok::<HashMap<String, String>, sea_orm::DbErr>(HashMap::new())
            } else {
                Ok(application_editions::Entity::find()
                    .filter(application_editions::Column::Id.is_in(edition_ids))
                    .all(&self.db)
                    .await?
                    .into_iter()
                    .map(|edition| (edition.id, edition.name))
                    .collect())
            }
        };
        let (customer_names, plan_names, edition_names) =
            tokio::try_join!(customer_names, plan_names, edition_names)?;

        Ok(keys
            .into_iter()
            .map(|key| {
                let mut view = ApplicationKeyView::from(key.into_domain());
                view.customer_name = view
                    .issued_to_customer_id
                    .and_then(|id| customer_names.get(&id.to_string()).cloned());
                view.plan_name = view
                    .plan_id
                    .and_then(|id| plan_names.get(&id.to_string()).cloned());
                view.edition_name = view
                    .edition_id
                    .and_then(|id| edition_names.get(&id.to_string()).cloned());
                view
            })
            .collect())
    }

    async fn list_by_customer(&self, customer_id: Uuid) -> Result<Vec<ApplicationKey>> {
        Ok(KeyEntity::find()
            .filter(KeyColumn::IssuedToCustomerId.eq(customer_id.to_string()))
            .order_by_desc(KeyColumn::CreatedAt)
            .all(&self.db)
            .await?
            .into_iter()
            .map(KeyModel::into_domain)
            .collect())
    }

    async fn update(&self, k: &ApplicationKey) -> Result<()> {
        KeyActiveModel {
            id: Set(k.id.to_string()),
            status: Set(k.status.as_str().to_owned()),
            issued_to_customer_id: Set(k.issued_to_customer_id.map(|v| v.to_string())),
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

    async fn bind_unassigned_to_customer(&self, key_id: Uuid, customer_id: Uuid) -> Result<bool> {
        let result = KeyEntity::update_many()
            .col_expr(
                KeyColumn::IssuedToCustomerId,
                Expr::value(customer_id.to_string()),
            )
            .filter(KeyColumn::Id.eq(key_id.to_string()))
            .filter(KeyColumn::Status.eq(ApplicationKeyStatus::Issued.as_str()))
            .filter(KeyColumn::IssuedToCustomerId.is_null())
            .exec(&self.db)
            .await?;
        Ok(result.rows_affected == 1)
    }
}

impl KeyModel {
    fn into_domain(self) -> ApplicationKey {
        ApplicationKey {
            id: Uuid::parse_str(&self.id).unwrap(),
            application_id: Uuid::parse_str(&self.application_id).unwrap(),
            key_type: ApplicationKeyType::from_str(&self.key_type)
                .unwrap_or(ApplicationKeyType::CustomerBound),
            edition_id: self
                .edition_id
                .as_ref()
                .and_then(|v| Uuid::parse_str(v).ok()),
            plan_id: self.plan_id.as_ref().and_then(|v| Uuid::parse_str(v).ok()),
            key_hash: self.key_hash,
            key_prefix: self.key_prefix,
            status: ApplicationKeyStatus::from_str(&self.status)
                .unwrap_or(ApplicationKeyStatus::Generated),
            issued_to_customer_id: self
                .issued_to_customer_id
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
