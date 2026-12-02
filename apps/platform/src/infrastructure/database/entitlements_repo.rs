use crate::domain::entitlements::*;
use crate::error::Result;
use crate::infrastructure::database::entities::{
    entitlement_definitions::{
        ActiveModel as EntActiveModel, Column as EntColumn, Entity as EntEntity, Model as EntModel,
    },
    limit_definitions::{
        ActiveModel as LimitActiveModel, Column as LimitColumn, Entity as LimitEntity,
        Model as LimitModel,
    },
};
use sea_orm::{
    ActiveModelTrait, ColumnTrait, DatabaseConnection, EntityTrait, QueryFilter, QueryOrder, Set,
};
use uuid::Uuid;

pub struct PgEntitlementRepository {
    db: DatabaseConnection,
}
impl PgEntitlementRepository {
    pub fn new(db: DatabaseConnection) -> Self {
        Self { db }
    }
}

fn parse_dt(s: &str) -> chrono::DateTime<chrono::Utc> {
    chrono::DateTime::parse_from_rfc3339(s)
        .map(|dt| dt.with_timezone(&chrono::Utc))
        .unwrap_or_else(|_| chrono::Utc::now())
}

#[async_trait::async_trait]
impl EntitlementRepository for PgEntitlementRepository {
    async fn create_entitlement(&self, d: &EntitlementDefinition) -> Result<()> {
        EntActiveModel {
            id: Set(d.id.to_string()),
            application_id: Set(d.application_id.to_string()),
            stable_key: Set(d.stable_key.clone()),
            name: Set(d.name.clone()),
            description: Set(d.description.clone()),
            entitlement_type: Set(d.entitlement_type.as_str().to_owned()),
            status: Set(d.status.as_str().to_owned()),
            created_at: Set(d.created_at.to_rfc3339()),
            updated_at: Set(d.updated_at.to_rfc3339()),
        }
        .insert(&self.db)
        .await?;
        Ok(())
    }

    async fn find_entitlement_by_id(&self, id: Uuid) -> Result<Option<EntitlementDefinition>> {
        Ok(EntEntity::find()
            .filter(EntColumn::Id.eq(id.to_string()))
            .one(&self.db)
            .await?
            .map(EntModel::into_domain))
    }

    async fn find_entitlement_by_key(
        &self,
        application_id: Uuid,
        stable_key: &str,
    ) -> Result<Option<EntitlementDefinition>> {
        Ok(EntEntity::find()
            .filter(EntColumn::ApplicationId.eq(application_id.to_string()))
            .filter(EntColumn::StableKey.eq(stable_key))
            .one(&self.db)
            .await?
            .map(EntModel::into_domain))
    }

    async fn list_entitlements_by_application(
        &self,
        application_id: Uuid,
    ) -> Result<Vec<EntitlementDefinition>> {
        Ok(EntEntity::find()
            .filter(EntColumn::ApplicationId.eq(application_id.to_string()))
            .order_by_asc(EntColumn::StableKey)
            .all(&self.db)
            .await?
            .into_iter()
            .map(EntModel::into_domain)
            .collect())
    }

    async fn update_entitlement(&self, d: &EntitlementDefinition) -> Result<()> {
        EntActiveModel {
            id: Set(d.id.to_string()),
            name: Set(d.name.clone()),
            description: Set(d.description.clone()),
            entitlement_type: Set(d.entitlement_type.as_str().to_owned()),
            status: Set(d.status.as_str().to_owned()),
            updated_at: Set(d.updated_at.to_rfc3339()),
            ..Default::default()
        }
        .update(&self.db)
        .await?;
        Ok(())
    }

    async fn delete_entitlement(&self, id: Uuid) -> Result<()> {
        EntActiveModel {
            id: Set(id.to_string()),
            ..Default::default()
        }
        .delete(&self.db)
        .await
        .map_err(|error| {
            crate::error::AppError::delete_conflict(
                error,
                "Entitlement cannot be deleted because it is assigned to one or more licenses.",
            )
        })?;
        Ok(())
    }

    async fn create_limit(&self, d: &LimitDefinition) -> Result<()> {
        LimitActiveModel {
            id: Set(d.id.to_string()),
            application_id: Set(d.application_id.to_string()),
            stable_key: Set(d.stable_key.clone()),
            name: Set(d.name.clone()),
            description: Set(d.description.clone()),
            unit: Set(d.unit.clone()),
            status: Set(d.status.as_str().to_owned()),
            created_at: Set(d.created_at.to_rfc3339()),
            updated_at: Set(d.updated_at.to_rfc3339()),
        }
        .insert(&self.db)
        .await?;
        Ok(())
    }

    async fn find_limit_by_id(&self, id: Uuid) -> Result<Option<LimitDefinition>> {
        Ok(LimitEntity::find()
            .filter(LimitColumn::Id.eq(id.to_string()))
            .one(&self.db)
            .await?
            .map(LimitModel::into_domain))
    }

    async fn find_limit_by_key(
        &self,
        application_id: Uuid,
        stable_key: &str,
    ) -> Result<Option<LimitDefinition>> {
        Ok(LimitEntity::find()
            .filter(LimitColumn::ApplicationId.eq(application_id.to_string()))
            .filter(LimitColumn::StableKey.eq(stable_key))
            .one(&self.db)
            .await?
            .map(LimitModel::into_domain))
    }

    async fn list_limits_by_application(
        &self,
        application_id: Uuid,
    ) -> Result<Vec<LimitDefinition>> {
        Ok(LimitEntity::find()
            .filter(LimitColumn::ApplicationId.eq(application_id.to_string()))
            .order_by_asc(LimitColumn::StableKey)
            .all(&self.db)
            .await?
            .into_iter()
            .map(LimitModel::into_domain)
            .collect())
    }

    async fn update_limit(&self, d: &LimitDefinition) -> Result<()> {
        LimitActiveModel {
            id: Set(d.id.to_string()),
            name: Set(d.name.clone()),
            description: Set(d.description.clone()),
            unit: Set(d.unit.clone()),
            status: Set(d.status.as_str().to_owned()),
            updated_at: Set(d.updated_at.to_rfc3339()),
            ..Default::default()
        }
        .update(&self.db)
        .await?;
        Ok(())
    }

    async fn delete_limit(&self, id: Uuid) -> Result<()> {
        LimitActiveModel {
            id: Set(id.to_string()),
            ..Default::default()
        }
        .delete(&self.db)
        .await
        .map_err(|error| {
            crate::error::AppError::delete_conflict(
                error,
                "Limit cannot be deleted because it is assigned to one or more licenses or plans.",
            )
        })?;
        Ok(())
    }
}

impl EntModel {
    fn into_domain(self) -> EntitlementDefinition {
        EntitlementDefinition {
            id: Uuid::parse_str(&self.id).unwrap(),
            application_id: Uuid::parse_str(&self.application_id).unwrap(),
            stable_key: self.stable_key,
            name: self.name,
            description: self.description,
            entitlement_type: EntitlementType::from_str(&self.entitlement_type)
                .unwrap_or(EntitlementType::Boolean),
            status: DefinitionStatus::from_str(&self.status).unwrap_or(DefinitionStatus::Active),
            created_at: parse_dt(&self.created_at),
            updated_at: parse_dt(&self.updated_at),
        }
    }
}

impl LimitModel {
    fn into_domain(self) -> LimitDefinition {
        LimitDefinition {
            id: Uuid::parse_str(&self.id).unwrap(),
            application_id: Uuid::parse_str(&self.application_id).unwrap(),
            stable_key: self.stable_key,
            name: self.name,
            description: self.description,
            unit: self.unit,
            status: DefinitionStatus::from_str(&self.status).unwrap_or(DefinitionStatus::Active),
            created_at: parse_dt(&self.created_at),
            updated_at: parse_dt(&self.updated_at),
        }
    }
}
