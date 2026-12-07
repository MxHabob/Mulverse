use crate::domain::licenses::*;
use crate::error::Result;
use crate::infrastructure::database::entities::{
    activations, customers, entitlement_definitions, license_entitlements, license_limits,
    licenses, limit_definitions,
};
use sea_orm::{
    ActiveModelTrait, ColumnTrait, DatabaseConnection, EntityTrait, PaginatorTrait, QueryFilter,
    QueryOrder, Set, TransactionTrait,
};
use std::collections::HashMap;
use uuid::Uuid;

pub struct PgLicenseRepository {
    db: DatabaseConnection,
}

impl PgLicenseRepository {
    pub fn new(db: DatabaseConnection) -> Self {
        Self { db }
    }
}

fn parse_dt(s: &str) -> chrono::DateTime<chrono::Utc> {
    chrono::DateTime::parse_from_rfc3339(s)
        .map(|dt| dt.with_timezone(&chrono::Utc))
        .unwrap_or_else(|_| chrono::Utc::now())
}

fn license_into_domain(row: licenses::Model) -> License {
    License {
        id: Uuid::parse_str(&row.id).unwrap(),
        application_id: Uuid::parse_str(&row.application_id).unwrap(),
        customer_id: Uuid::parse_str(&row.customer_id).unwrap(),
        customer_name: None,
        application_customer_id: Uuid::parse_str(&row.application_customer_id).unwrap(),
        edition_id: row
            .edition_id
            .as_deref()
            .and_then(|v| Uuid::parse_str(v).ok()),
        plan_id: row.plan_id.as_deref().and_then(|v| Uuid::parse_str(v).ok()),
        application_key_id: row
            .application_key_id
            .as_deref()
            .and_then(|v| Uuid::parse_str(v).ok()),
        status: LicenseStatus::from_str(&row.status).unwrap_or(LicenseStatus::Active),
        issued_at: row.issued_at.with_timezone(&chrono::Utc),
        valid_from: row.valid_from.with_timezone(&chrono::Utc),
        valid_until: row.valid_until.map(|dt| dt.with_timezone(&chrono::Utc)),
        max_version: row.max_version,
        min_version: row.min_version,
        offline_allowed: row.offline_allowed,
        offline_grace_period_days: row.offline_grace_period_days,
        verification_interval_hours: row.verification_interval_hours,
        renewal_state: RenewalState::from_str(&row.renewal_state).unwrap_or(RenewalState::None),
        suspended_at: row.suspended_at.map(|dt| dt.with_timezone(&chrono::Utc)),
        revoked_at: row.revoked_at.map(|dt| dt.with_timezone(&chrono::Utc)),
        revoked_by: row.revoked_by,
        revocation_reason: row.revocation_reason,
        created_at: row.created_at.with_timezone(&chrono::Utc),
        updated_at: row.updated_at.with_timezone(&chrono::Utc),
    }
}

#[async_trait::async_trait]
impl LicenseRepository for PgLicenseRepository {
    async fn create(&self, l: &License) -> Result<()> {
        let tx = self.db.begin().await?;
        license_active_model(l).insert(&tx).await?;
        tx.commit().await?;
        Ok(())
    }

    async fn create_with_grants(
        &self,
        license: &License,
        entitlements: &[LicenseEntitlement],
        limits: &[LicenseLimit],
    ) -> Result<()> {
        let tx = self.db.begin().await?;
        license_active_model(license).insert(&tx).await?;
        for entitlement in entitlements {
            entitlement_active_model(entitlement).insert(&tx).await?;
        }
        for limit in limits {
            limit_active_model(limit).insert(&tx).await?;
        }
        tx.commit().await?;
        Ok(())
    }

    async fn find_by_id(&self, id: Uuid) -> Result<Option<License>> {
        Ok(licenses::Entity::find_by_id(id.to_string())
            .one(&self.db)
            .await?
            .map(license_into_domain))
    }

    async fn find_by_application_key_id(
        &self,
        application_key_id: Uuid,
    ) -> Result<Option<License>> {
        Ok(licenses::Entity::find()
            .filter(licenses::Column::ApplicationKeyId.eq(application_key_id.to_string()))
            .one(&self.db)
            .await?
            .map(license_into_domain))
    }

    async fn list_by_application(&self, pid: Uuid) -> Result<Vec<License>> {
        let rows = licenses::Entity::find()
            .filter(licenses::Column::ApplicationId.eq(pid.to_string()))
            .order_by_desc(licenses::Column::CreatedAt)
            .all(&self.db)
            .await?;
        let customer_ids = rows
            .iter()
            .map(|row| row.customer_id.clone())
            .collect::<Vec<_>>();
        let customer_names = if customer_ids.is_empty() {
            HashMap::new()
        } else {
            customers::Entity::find()
                .filter(customers::Column::Id.is_in(customer_ids))
                .all(&self.db)
                .await?
                .into_iter()
                .map(|customer| (customer.id, customer.name))
                .collect()
        };
        Ok(rows
            .into_iter()
            .map(|row| {
                let mut license = license_into_domain(row);
                license.customer_name = customer_names
                    .get(&license.customer_id.to_string())
                    .cloned();
                license
            })
            .collect())
    }

    async fn list_by_customer(&self, oid: Uuid) -> Result<Vec<License>> {
        let rows = licenses::Entity::find()
            .filter(licenses::Column::CustomerId.eq(oid.to_string()))
            .order_by_desc(licenses::Column::CreatedAt)
            .all(&self.db)
            .await?;
        Ok(rows.into_iter().map(license_into_domain).collect())
    }

    async fn update(&self, l: &License) -> Result<()> {
        licenses::ActiveModel {
            id: Set(l.id.to_string()),
            application_key_id: Set(l.application_key_id.map(|v| v.to_string())),
            status: Set(l.status.as_str().to_owned()),
            valid_until: Set(l.valid_until.map(|v| v.fixed_offset())),
            max_version: Set(l.max_version.clone()),
            min_version: Set(l.min_version.clone()),
            offline_allowed: Set(l.offline_allowed),
            offline_grace_period_days: Set(l.offline_grace_period_days),
            verification_interval_hours: Set(l.verification_interval_hours),
            renewal_state: Set(l.renewal_state.as_str().to_owned()),
            suspended_at: Set(l.suspended_at.map(|v| v.fixed_offset())),
            revoked_at: Set(l.revoked_at.map(|v| v.fixed_offset())),
            revoked_by: Set(l.revoked_by.clone()),
            revocation_reason: Set(l.revocation_reason.clone()),
            updated_at: Set(l.updated_at.fixed_offset()),
            ..Default::default()
        }
        .update(&self.db)
        .await?;
        Ok(())
    }

    async fn update_with_grants(
        &self,
        license: &License,
        entitlements: &[LicenseEntitlement],
        limits: &[LicenseLimit],
    ) -> Result<()> {
        let tx = self.db.begin().await?;
        licenses::ActiveModel {
            id: Set(license.id.to_string()),
            edition_id: Set(license.edition_id.map(|id| id.to_string())),
            plan_id: Set(license.plan_id.map(|id| id.to_string())),
            valid_from: Set(license.valid_from.fixed_offset()),
            valid_until: Set(license.valid_until.map(|value| value.fixed_offset())),
            max_version: Set(license.max_version.clone()),
            min_version: Set(license.min_version.clone()),
            offline_allowed: Set(license.offline_allowed),
            offline_grace_period_days: Set(license.offline_grace_period_days),
            verification_interval_hours: Set(license.verification_interval_hours),
            updated_at: Set(license.updated_at.fixed_offset()),
            ..Default::default()
        }
        .update(&tx)
        .await?;
        license_entitlements::Entity::delete_many()
            .filter(license_entitlements::Column::LicenseId.eq(license.id.to_string()))
            .exec(&tx)
            .await?;
        license_limits::Entity::delete_many()
            .filter(license_limits::Column::LicenseId.eq(license.id.to_string()))
            .exec(&tx)
            .await?;
        for entitlement in entitlements {
            entitlement_active_model(entitlement).insert(&tx).await?;
        }
        for limit in limits {
            limit_active_model(limit).insert(&tx).await?;
        }
        tx.commit().await?;
        Ok(())
    }

    async fn count_active_activations(&self, license_id: Uuid) -> Result<i32> {
        let count = activations::Entity::find()
            .filter(activations::Column::LicenseId.eq(license_id.to_string()))
            .filter(activations::Column::Status.eq("active"))
            .count(&self.db)
            .await?;
        Ok(count as i32)
    }

    async fn add_entitlement(&self, e: &LicenseEntitlement) -> Result<()> {
        entitlement_active_model(e).insert(&self.db).await?;
        Ok(())
    }

    async fn list_entitlements(&self, license_id: Uuid) -> Result<Vec<LicenseEntitlement>> {
        let rows = license_entitlements::Entity::find()
            .find_also_related(entitlement_definitions::Entity)
            .filter(license_entitlements::Column::LicenseId.eq(license_id.to_string()))
            .all(&self.db)
            .await?;
        rows.into_iter()
            .map(|(row, definition)| {
                let definition = definition.ok_or_else(|| {
                    sea_orm::DbErr::RecordNotFound("entitlement definition".to_owned())
                })?;
                Ok(LicenseEntitlement {
                    id: Uuid::parse_str(&row.id).unwrap(),
                    license_id: Uuid::parse_str(&row.license_id).unwrap(),
                    entitlement_definition_id: Uuid::parse_str(&row.entitlement_definition_id)
                        .unwrap(),
                    entitlement_key: definition.stable_key,
                    granted: row.granted,
                    value: row.value,
                    created_at: parse_dt(&row.created_at),
                })
            })
            .collect()
    }

    async fn add_limit(&self, l: &LicenseLimit) -> Result<()> {
        limit_active_model(l).insert(&self.db).await?;
        Ok(())
    }

    async fn list_limits(&self, license_id: Uuid) -> Result<Vec<LicenseLimit>> {
        let rows = license_limits::Entity::find()
            .find_also_related(limit_definitions::Entity)
            .filter(license_limits::Column::LicenseId.eq(license_id.to_string()))
            .all(&self.db)
            .await?;
        rows.into_iter()
            .map(|(row, definition)| {
                let definition = definition
                    .ok_or_else(|| sea_orm::DbErr::RecordNotFound("limit definition".to_owned()))?;
                Ok(LicenseLimit {
                    id: Uuid::parse_str(&row.id).unwrap(),
                    license_id: Uuid::parse_str(&row.license_id).unwrap(),
                    limit_definition_id: Uuid::parse_str(&row.limit_definition_id).unwrap(),
                    limit_key: definition.stable_key,
                    max_value: row.max_value,
                    created_at: parse_dt(&row.created_at),
                })
            })
            .collect()
    }
}

fn license_active_model(l: &License) -> licenses::ActiveModel {
    licenses::ActiveModel {
        id: Set(l.id.to_string()),
        application_id: Set(l.application_id.to_string()),
        customer_id: Set(l.customer_id.to_string()),
        application_customer_id: Set(l.application_customer_id.to_string()),
        edition_id: Set(l.edition_id.map(|v| v.to_string())),
        plan_id: Set(l.plan_id.map(|v| v.to_string())),
        application_key_id: Set(l.application_key_id.map(|v| v.to_string())),
        status: Set(l.status.as_str().to_owned()),
        issued_at: Set(l.issued_at.fixed_offset()),
        valid_from: Set(l.valid_from.fixed_offset()),
        valid_until: Set(l.valid_until.map(|v| v.fixed_offset())),
        max_version: Set(l.max_version.clone()),
        min_version: Set(l.min_version.clone()),
        offline_allowed: Set(l.offline_allowed),
        offline_grace_period_days: Set(l.offline_grace_period_days),
        verification_interval_hours: Set(l.verification_interval_hours),
        renewal_state: Set(l.renewal_state.as_str().to_owned()),
        suspended_at: Set(l.suspended_at.map(|v| v.fixed_offset())),
        revoked_at: Set(l.revoked_at.map(|v| v.fixed_offset())),
        revoked_by: Set(l.revoked_by.clone()),
        revocation_reason: Set(l.revocation_reason.clone()),
        created_at: Set(l.created_at.fixed_offset()),
        updated_at: Set(l.updated_at.fixed_offset()),
    }
}

fn entitlement_active_model(e: &LicenseEntitlement) -> license_entitlements::ActiveModel {
    license_entitlements::ActiveModel {
        id: Set(e.id.to_string()),
        license_id: Set(e.license_id.to_string()),
        entitlement_definition_id: Set(e.entitlement_definition_id.to_string()),
        granted: Set(e.granted),
        value: Set(e.value.clone()),
        created_at: Set(e.created_at.to_rfc3339()),
    }
}

fn limit_active_model(l: &LicenseLimit) -> license_limits::ActiveModel {
    license_limits::ActiveModel {
        id: Set(l.id.to_string()),
        license_id: Set(l.license_id.to_string()),
        limit_definition_id: Set(l.limit_definition_id.to_string()),
        max_value: Set(l.max_value),
        created_at: Set(l.created_at.to_rfc3339()),
    }
}
