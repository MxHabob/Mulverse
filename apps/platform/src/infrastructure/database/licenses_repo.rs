use crate::domain::licenses::*;
use crate::error::Result;
use crate::infrastructure::database::entities::{
    activations, license_entitlements, license_limits, licenses,
};
use sea_orm::{
    ActiveModelTrait, ColumnTrait, DatabaseConnection, EntityTrait, PaginatorTrait, QueryFilter,
    QueryOrder, Set,
};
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

fn parse_opt_dt(s: &Option<String>) -> Option<chrono::DateTime<chrono::Utc>> {
    s.as_ref().and_then(|v| {
        chrono::DateTime::parse_from_rfc3339(v)
            .ok()
            .map(|dt| dt.with_timezone(&chrono::Utc))
    })
}

fn license_into_domain(row: licenses::Model) -> License {
    License {
        id: Uuid::parse_str(&row.id).unwrap(),
        product_id: Uuid::parse_str(&row.product_id).unwrap(),
        organization_id: Uuid::parse_str(&row.organization_id).unwrap(),
        product_organization_id: Uuid::parse_str(&row.product_organization_id).unwrap(),
        edition_id: row
            .edition_id
            .as_deref()
            .and_then(|v| Uuid::parse_str(v).ok()),
        plan_id: row.plan_id.as_deref().and_then(|v| Uuid::parse_str(v).ok()),
        product_key_id: row
            .product_key_id
            .as_deref()
            .and_then(|v| Uuid::parse_str(v).ok()),
        status: LicenseStatus::from_str(&row.status).unwrap_or(LicenseStatus::Active),
        issued_at: parse_dt(&row.issued_at),
        valid_from: parse_dt(&row.valid_from),
        valid_until: parse_opt_dt(&row.valid_until),
        max_version: row.max_version,
        min_version: row.min_version,
        offline_allowed: row.offline_allowed,
        offline_grace_period_days: row.offline_grace_period_days,
        verification_interval_hours: row.verification_interval_hours,
        max_activations: row.max_activations,
        renewal_state: RenewalState::from_str(&row.renewal_state).unwrap_or(RenewalState::None),
        suspended_at: parse_opt_dt(&row.suspended_at),
        revoked_at: parse_opt_dt(&row.revoked_at),
        revoked_by: row.revoked_by,
        revocation_reason: row.revocation_reason,
        created_at: parse_dt(&row.created_at),
        updated_at: parse_dt(&row.updated_at),
    }
}

fn entitlement_into_domain(row: license_entitlements::Model) -> LicenseEntitlement {
    LicenseEntitlement {
        id: Uuid::parse_str(&row.id).unwrap(),
        license_id: Uuid::parse_str(&row.license_id).unwrap(),
        entitlement_definition_id: Uuid::parse_str(&row.entitlement_definition_id).unwrap(),
        entitlement_key: row.entitlement_key,
        granted: row.granted,
        created_at: parse_dt(&row.created_at),
    }
}

fn limit_into_domain(row: license_limits::Model) -> LicenseLimit {
    LicenseLimit {
        id: Uuid::parse_str(&row.id).unwrap(),
        license_id: Uuid::parse_str(&row.license_id).unwrap(),
        limit_definition_id: Uuid::parse_str(&row.limit_definition_id).unwrap(),
        limit_key: row.limit_key,
        max_value: row.max_value,
        created_at: parse_dt(&row.created_at),
    }
}

#[async_trait::async_trait]
impl LicenseRepository for PgLicenseRepository {
    async fn create(&self, l: &License) -> Result<()> {
        licenses::ActiveModel {
            id: Set(l.id.to_string()),
            product_id: Set(l.product_id.to_string()),
            organization_id: Set(l.organization_id.to_string()),
            product_organization_id: Set(l.product_organization_id.to_string()),
            edition_id: Set(l.edition_id.map(|v| v.to_string())),
            plan_id: Set(l.plan_id.map(|v| v.to_string())),
            product_key_id: Set(l.product_key_id.map(|v| v.to_string())),
            status: Set(l.status.as_str().to_owned()),
            issued_at: Set(l.issued_at.to_rfc3339()),
            valid_from: Set(l.valid_from.to_rfc3339()),
            valid_until: Set(l.valid_until.map(|v| v.to_rfc3339())),
            max_version: Set(l.max_version.clone()),
            min_version: Set(l.min_version.clone()),
            offline_allowed: Set(l.offline_allowed),
            offline_grace_period_days: Set(l.offline_grace_period_days),
            verification_interval_hours: Set(l.verification_interval_hours),
            max_activations: Set(l.max_activations),
            renewal_state: Set(l.renewal_state.as_str().to_owned()),
            suspended_at: Set(l.suspended_at.map(|v| v.to_rfc3339())),
            revoked_at: Set(l.revoked_at.map(|v| v.to_rfc3339())),
            revoked_by: Set(l.revoked_by.clone()),
            revocation_reason: Set(l.revocation_reason.clone()),
            created_at: Set(l.created_at.to_rfc3339()),
            updated_at: Set(l.updated_at.to_rfc3339()),
        }
        .insert(&self.db)
        .await?;
        Ok(())
    }

    async fn find_by_id(&self, id: Uuid) -> Result<Option<License>> {
        Ok(licenses::Entity::find_by_id(id.to_string())
            .one(&self.db)
            .await?
            .map(license_into_domain))
    }

    async fn find_by_product_key_id(&self, product_key_id: Uuid) -> Result<Option<License>> {
        Ok(licenses::Entity::find()
            .filter(licenses::Column::ProductKeyId.eq(product_key_id.to_string()))
            .one(&self.db)
            .await?
            .map(license_into_domain))
    }

    async fn list_by_product(&self, pid: Uuid) -> Result<Vec<License>> {
        let rows = licenses::Entity::find()
            .filter(licenses::Column::ProductId.eq(pid.to_string()))
            .order_by_desc(licenses::Column::CreatedAt)
            .all(&self.db)
            .await?;
        Ok(rows.into_iter().map(license_into_domain).collect())
    }

    async fn list_by_organization(&self, oid: Uuid) -> Result<Vec<License>> {
        let rows = licenses::Entity::find()
            .filter(licenses::Column::OrganizationId.eq(oid.to_string()))
            .order_by_desc(licenses::Column::CreatedAt)
            .all(&self.db)
            .await?;
        Ok(rows.into_iter().map(license_into_domain).collect())
    }

    async fn update(&self, l: &License) -> Result<()> {
        licenses::ActiveModel {
            id: Set(l.id.to_string()),
            product_key_id: Set(l.product_key_id.map(|v| v.to_string())),
            status: Set(l.status.as_str().to_owned()),
            valid_until: Set(l.valid_until.map(|v| v.to_rfc3339())),
            max_version: Set(l.max_version.clone()),
            min_version: Set(l.min_version.clone()),
            offline_allowed: Set(l.offline_allowed),
            offline_grace_period_days: Set(l.offline_grace_period_days),
            verification_interval_hours: Set(l.verification_interval_hours),
            max_activations: Set(l.max_activations),
            renewal_state: Set(l.renewal_state.as_str().to_owned()),
            suspended_at: Set(l.suspended_at.map(|v| v.to_rfc3339())),
            revoked_at: Set(l.revoked_at.map(|v| v.to_rfc3339())),
            revoked_by: Set(l.revoked_by.clone()),
            revocation_reason: Set(l.revocation_reason.clone()),
            updated_at: Set(l.updated_at.to_rfc3339()),
            ..Default::default()
        }
        .update(&self.db)
        .await?;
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
        license_entitlements::ActiveModel {
            id: Set(e.id.to_string()),
            license_id: Set(e.license_id.to_string()),
            entitlement_definition_id: Set(e.entitlement_definition_id.to_string()),
            entitlement_key: Set(e.entitlement_key.clone()),
            granted: Set(e.granted),
            created_at: Set(e.created_at.to_rfc3339()),
        }
        .insert(&self.db)
        .await?;
        Ok(())
    }

    async fn list_entitlements(&self, license_id: Uuid) -> Result<Vec<LicenseEntitlement>> {
        let rows = license_entitlements::Entity::find()
            .filter(license_entitlements::Column::LicenseId.eq(license_id.to_string()))
            .all(&self.db)
            .await?;
        Ok(rows.into_iter().map(entitlement_into_domain).collect())
    }

    async fn add_limit(&self, l: &LicenseLimit) -> Result<()> {
        license_limits::ActiveModel {
            id: Set(l.id.to_string()),
            license_id: Set(l.license_id.to_string()),
            limit_definition_id: Set(l.limit_definition_id.to_string()),
            limit_key: Set(l.limit_key.clone()),
            max_value: Set(l.max_value),
            created_at: Set(l.created_at.to_rfc3339()),
        }
        .insert(&self.db)
        .await?;
        Ok(())
    }

    async fn list_limits(&self, license_id: Uuid) -> Result<Vec<LicenseLimit>> {
        let rows = license_limits::Entity::find()
            .filter(license_limits::Column::LicenseId.eq(license_id.to_string()))
            .all(&self.db)
            .await?;
        Ok(rows.into_iter().map(limit_into_domain).collect())
    }
}
