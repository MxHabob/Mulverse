use crate::domain::catalog::*;
use crate::error::Result;
use crate::infrastructure::database::entities::{
    application_editions::{
        ActiveModel as EditionActiveModel, Column as EditionColumn, Entity as EditionEntity,
        Model as EditionModel,
    },
    application_plans::{
        ActiveModel as PlanActiveModel, Column as PlanColumn, Entity as PlanEntity,
        Model as PlanModel,
    },
    plan_entitlements::{
        ActiveModel as PlanEntitlementActiveModel, Column as PlanEntitlementColumn,
        Entity as PlanEntitlementEntity,
    },
    plan_limits::{
        ActiveModel as PlanLimitActiveModel, Column as PlanLimitColumn, Entity as PlanLimitEntity,
    },
};
use sea_orm::{
    ActiveModelTrait, ColumnTrait, DatabaseConnection, EntityTrait, QueryFilter, QueryOrder, Set,
    TransactionTrait,
};
use uuid::Uuid;

pub struct PgCatalogRepository {
    db: DatabaseConnection,
}
impl PgCatalogRepository {
    pub fn new(db: DatabaseConnection) -> Self {
        Self { db }
    }

    async fn load_plan_config(
        &self,
        plan_id: &str,
    ) -> Result<(Vec<PlanEntitlement>, Vec<PlanLimit>)> {
        let entitlement_rows = PlanEntitlementEntity::find()
            .filter(PlanEntitlementColumn::PlanId.eq(plan_id))
            .all(&self.db)
            .await?;
        let limit_rows = PlanLimitEntity::find()
            .filter(PlanLimitColumn::PlanId.eq(plan_id))
            .all(&self.db)
            .await?;

        Ok((
            entitlement_rows
                .into_iter()
                .map(|row| PlanEntitlement {
                    entitlement_definition_id: Uuid::parse_str(&row.entitlement_definition_id)
                        .unwrap(),
                    granted: row.granted,
                    value: row.value,
                })
                .collect(),
            limit_rows
                .into_iter()
                .map(|row| PlanLimit {
                    limit_definition_id: Uuid::parse_str(&row.limit_definition_id).unwrap(),
                    max_value: row.max_value,
                })
                .collect(),
        ))
    }
}

fn parse_dt(s: &str) -> chrono::DateTime<chrono::Utc> {
    chrono::DateTime::parse_from_rfc3339(s)
        .map(|dt| dt.with_timezone(&chrono::Utc))
        .unwrap_or_else(|_| chrono::Utc::now())
}

#[async_trait::async_trait]
impl CatalogRepository for PgCatalogRepository {
    async fn create_edition(&self, e: &ApplicationEdition) -> Result<()> {
        EditionActiveModel {
            id: Set(e.id.to_string()),
            application_id: Set(e.application_id.to_string()),
            stable_key: Set(e.stable_key.clone()),
            name: Set(e.name.clone()),
            description: Set(e.description.clone()),
            status: Set(e.status.as_str().to_owned()),
            display_order: Set(e.display_order),
            created_at: Set(e.created_at.to_rfc3339()),
            updated_at: Set(e.updated_at.to_rfc3339()),
        }
        .insert(&self.db)
        .await?;
        Ok(())
    }

    async fn find_edition_by_id(&self, id: Uuid) -> Result<Option<ApplicationEdition>> {
        Ok(EditionEntity::find()
            .filter(EditionColumn::Id.eq(id.to_string()))
            .one(&self.db)
            .await?
            .map(EditionModel::into_domain))
    }

    async fn list_editions_by_application(
        &self,
        application_id: Uuid,
    ) -> Result<Vec<ApplicationEdition>> {
        Ok(EditionEntity::find()
            .filter(EditionColumn::ApplicationId.eq(application_id.to_string()))
            .order_by_asc(EditionColumn::DisplayOrder)
            .all(&self.db)
            .await?
            .into_iter()
            .map(EditionModel::into_domain)
            .collect())
    }

    async fn update_edition(&self, e: &ApplicationEdition) -> Result<()> {
        EditionActiveModel {
            id: Set(e.id.to_string()),
            name: Set(e.name.clone()),
            description: Set(e.description.clone()),
            status: Set(e.status.as_str().to_owned()),
            display_order: Set(e.display_order),
            updated_at: Set(e.updated_at.to_rfc3339()),
            ..Default::default()
        }
        .update(&self.db)
        .await?;
        Ok(())
    }

    async fn delete_edition(&self, id: Uuid) -> Result<()> {
        EditionActiveModel {
            id: Set(id.to_string()),
            ..Default::default()
        }
        .delete(&self.db)
        .await
        .map_err(|error| {
            crate::error::AppError::delete_conflict(
                error,
                "Edition cannot be deleted while plans, licenses, or application keys reference it.",
            )
        })?;
        Ok(())
    }

    async fn create_plan(&self, p: &ApplicationPlan) -> Result<()> {
        let tx = self.db.begin().await?;
        PlanActiveModel {
            id: Set(p.id.to_string()),
            application_id: Set(p.application_id.to_string()),
            edition_id: Set(p.edition_id.to_string()),
            stable_key: Set(p.stable_key.clone()),
            name: Set(p.name.clone()),
            description: Set(p.description.clone()),
            status: Set(p.status.as_str().to_owned()),
            display_order: Set(p.display_order),
            created_at: Set(p.created_at.to_rfc3339()),
            updated_at: Set(p.updated_at.to_rfc3339()),
        }
        .insert(&tx)
        .await?;
        for entitlement in &p.entitlements {
            PlanEntitlementActiveModel {
                plan_id: Set(p.id.to_string()),
                entitlement_definition_id: Set(entitlement.entitlement_definition_id.to_string()),
                granted: Set(entitlement.granted),
                value: Set(entitlement.value.clone()),
            }
            .insert(&tx)
            .await?;
        }
        for limit in &p.limits {
            PlanLimitActiveModel {
                plan_id: Set(p.id.to_string()),
                limit_definition_id: Set(limit.limit_definition_id.to_string()),
                max_value: Set(limit.max_value),
            }
            .insert(&tx)
            .await?;
        }
        tx.commit().await?;
        Ok(())
    }

    async fn find_plan_by_id(&self, id: Uuid) -> Result<Option<ApplicationPlan>> {
        let row = PlanEntity::find()
            .filter(PlanColumn::Id.eq(id.to_string()))
            .one(&self.db)
            .await?;
        match row {
            Some(row) => {
                let (entitlements, limits) = self.load_plan_config(&row.id).await?;
                Ok(Some(row.into_domain(entitlements, limits)))
            }
            None => Ok(None),
        }
    }

    async fn list_plans_by_edition(&self, edition_id: Uuid) -> Result<Vec<ApplicationPlan>> {
        let rows = PlanEntity::find()
            .filter(PlanColumn::EditionId.eq(edition_id.to_string()))
            .order_by_asc(PlanColumn::DisplayOrder)
            .all(&self.db)
            .await?;
        let mut plans = Vec::with_capacity(rows.len());
        for row in rows {
            let (entitlements, limits) = self.load_plan_config(&row.id).await?;
            plans.push(row.into_domain(entitlements, limits));
        }
        Ok(plans)
    }

    async fn list_plans_by_application(
        &self,
        application_id: Uuid,
    ) -> Result<Vec<ApplicationPlan>> {
        let rows = PlanEntity::find()
            .filter(PlanColumn::ApplicationId.eq(application_id.to_string()))
            .order_by_asc(PlanColumn::DisplayOrder)
            .all(&self.db)
            .await?;
        let mut plans = Vec::with_capacity(rows.len());
        for row in rows {
            let (entitlements, limits) = self.load_plan_config(&row.id).await?;
            plans.push(row.into_domain(entitlements, limits));
        }
        Ok(plans)
    }

    async fn update_plan(&self, p: &ApplicationPlan) -> Result<()> {
        let tx = self.db.begin().await?;
        PlanActiveModel {
            id: Set(p.id.to_string()),
            name: Set(p.name.clone()),
            description: Set(p.description.clone()),
            status: Set(p.status.as_str().to_owned()),
            display_order: Set(p.display_order),
            updated_at: Set(p.updated_at.to_rfc3339()),
            ..Default::default()
        }
        .update(&tx)
        .await?;
        PlanEntitlementEntity::delete_many()
            .filter(PlanEntitlementColumn::PlanId.eq(p.id.to_string()))
            .exec(&tx)
            .await?;
        PlanLimitEntity::delete_many()
            .filter(PlanLimitColumn::PlanId.eq(p.id.to_string()))
            .exec(&tx)
            .await?;
        for entitlement in &p.entitlements {
            PlanEntitlementActiveModel {
                plan_id: Set(p.id.to_string()),
                entitlement_definition_id: Set(entitlement.entitlement_definition_id.to_string()),
                granted: Set(entitlement.granted),
                value: Set(entitlement.value.clone()),
            }
            .insert(&tx)
            .await?;
        }
        for limit in &p.limits {
            PlanLimitActiveModel {
                plan_id: Set(p.id.to_string()),
                limit_definition_id: Set(limit.limit_definition_id.to_string()),
                max_value: Set(limit.max_value),
            }
            .insert(&tx)
            .await?;
        }
        tx.commit().await?;
        Ok(())
    }

    async fn delete_plan(&self, id: Uuid) -> Result<()> {
        PlanActiveModel {
            id: Set(id.to_string()),
            ..Default::default()
        }
        .delete(&self.db)
        .await?;
        Ok(())
    }
}

impl EditionModel {
    fn into_domain(self) -> ApplicationEdition {
        ApplicationEdition {
            id: Uuid::parse_str(&self.id).unwrap(),
            application_id: Uuid::parse_str(&self.application_id).unwrap(),
            stable_key: self.stable_key,
            name: self.name,
            description: self.description,
            status: CatalogItemStatus::from_str(&self.status).unwrap_or(CatalogItemStatus::Active),
            display_order: self.display_order,
            created_at: parse_dt(&self.created_at),
            updated_at: parse_dt(&self.updated_at),
        }
    }
}

impl PlanModel {
    fn into_domain(
        self,
        entitlements: Vec<PlanEntitlement>,
        limits: Vec<PlanLimit>,
    ) -> ApplicationPlan {
        ApplicationPlan {
            id: Uuid::parse_str(&self.id).unwrap(),
            application_id: Uuid::parse_str(&self.application_id).unwrap(),
            edition_id: Uuid::parse_str(&self.edition_id).unwrap(),
            stable_key: self.stable_key,
            name: self.name,
            description: self.description,
            status: CatalogItemStatus::from_str(&self.status).unwrap_or(CatalogItemStatus::Active),
            display_order: self.display_order,
            entitlements,
            limits,
            created_at: parse_dt(&self.created_at),
            updated_at: parse_dt(&self.updated_at),
        }
    }
}
