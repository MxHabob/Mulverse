use crate::domain::licenses::*;
use crate::error::Result;
use sqlx::PgPool;
use uuid::Uuid;

pub struct PgLicenseRepository {
    pool: PgPool,
}
impl PgLicenseRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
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
impl LicenseRepository for PgLicenseRepository {
    async fn create(&self, l: &License) -> Result<()> {
        sqlx::query(
            "INSERT INTO licenses (id,product_id,organization_id,product_organization_id,edition_id,plan_id,product_key_id,status,issued_at,valid_from,valid_until,max_version,min_version,offline_allowed,offline_grace_period_days,verification_interval_hours,max_activations,renewal_state,suspended_at,revoked_at,revoked_by,revocation_reason,created_at,updated_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24)")
            .bind(l.id.to_string()).bind(l.product_id.to_string()).bind(l.organization_id.to_string())
            .bind(l.product_organization_id.to_string())
            .bind(l.edition_id.map(|v| v.to_string())).bind(l.plan_id.map(|v| v.to_string()))
            .bind(l.product_key_id.map(|v| v.to_string())).bind(l.status.as_str())
            .bind(l.issued_at.to_rfc3339()).bind(l.valid_from.to_rfc3339())
            .bind(l.valid_until.map(|v| v.to_rfc3339())).bind(&l.max_version).bind(&l.min_version)
            .bind(l.offline_allowed).bind(l.offline_grace_period_days).bind(l.verification_interval_hours)
            .bind(l.max_activations).bind(l.renewal_state.as_str())
            .bind(l.suspended_at.map(|v| v.to_rfc3339())).bind(l.revoked_at.map(|v| v.to_rfc3339()))
            .bind(&l.revoked_by).bind(&l.revocation_reason)
            .bind(l.created_at.to_rfc3339()).bind(l.updated_at.to_rfc3339())
            .execute(&self.pool).await?;
        Ok(())
    }

    async fn find_by_id(&self, id: Uuid) -> Result<Option<License>> {
        let row = sqlx::query_as::<_, LicRow>("SELECT * FROM licenses WHERE id = $1")
            .bind(id.to_string())
            .fetch_optional(&self.pool)
            .await?;
        Ok(row.map(|r| r.into_domain()))
    }

    async fn list_by_product(&self, pid: Uuid) -> Result<Vec<License>> {
        let rows = sqlx::query_as::<_, LicRow>(
            "SELECT * FROM licenses WHERE product_id = $1 ORDER BY created_at DESC",
        )
        .bind(pid.to_string())
        .fetch_all(&self.pool)
        .await?;
        Ok(rows.into_iter().map(|r| r.into_domain()).collect())
    }

    async fn list_by_organization(&self, oid: Uuid) -> Result<Vec<License>> {
        let rows = sqlx::query_as::<_, LicRow>(
            "SELECT * FROM licenses WHERE organization_id = $1 ORDER BY created_at DESC",
        )
        .bind(oid.to_string())
        .fetch_all(&self.pool)
        .await?;
        Ok(rows.into_iter().map(|r| r.into_domain()).collect())
    }

    async fn update(&self, l: &License) -> Result<()> {
        sqlx::query("UPDATE licenses SET product_key_id=$1,status=$2,valid_until=$3,max_version=$4,min_version=$5,offline_allowed=$6,offline_grace_period_days=$7,verification_interval_hours=$8,max_activations=$9,renewal_state=$10,suspended_at=$11,revoked_at=$12,revoked_by=$13,revocation_reason=$14,updated_at=$15 WHERE id=$16")
            .bind(l.product_key_id.map(|v| v.to_string())).bind(l.status.as_str()).bind(l.valid_until.map(|v| v.to_rfc3339()))
            .bind(&l.max_version).bind(&l.min_version).bind(l.offline_allowed)
            .bind(l.offline_grace_period_days).bind(l.verification_interval_hours).bind(l.max_activations)
            .bind(l.renewal_state.as_str()).bind(l.suspended_at.map(|v| v.to_rfc3339()))
            .bind(l.revoked_at.map(|v| v.to_rfc3339())).bind(&l.revoked_by).bind(&l.revocation_reason)
            .bind(l.updated_at.to_rfc3339()).bind(l.id.to_string())
            .execute(&self.pool).await?;
        Ok(())
    }

    async fn count_active_activations(&self, license_id: Uuid) -> Result<i32> {
        let count: i32 = sqlx::query_scalar(
            "SELECT COUNT(*)::integer FROM activations WHERE license_id = $1 AND status = 'active'",
        )
        .bind(license_id.to_string())
        .fetch_one(&self.pool)
        .await?;
        Ok(count)
    }

    async fn add_entitlement(&self, e: &LicenseEntitlement) -> Result<()> {
        sqlx::query("INSERT INTO license_entitlements (id,license_id,entitlement_definition_id,entitlement_key,granted,created_at) VALUES ($1,$2,$3,$4,$5,$6)")
            .bind(e.id.to_string()).bind(e.license_id.to_string()).bind(e.entitlement_definition_id.to_string())
            .bind(&e.entitlement_key).bind(e.granted).bind(e.created_at.to_rfc3339())
            .execute(&self.pool).await?;
        Ok(())
    }

    async fn list_entitlements(&self, license_id: Uuid) -> Result<Vec<LicenseEntitlement>> {
        let rows =
            sqlx::query_as::<_, LERow>("SELECT * FROM license_entitlements WHERE license_id = $1")
                .bind(license_id.to_string())
                .fetch_all(&self.pool)
                .await?;
        Ok(rows.into_iter().map(|r| r.into_domain()).collect())
    }

    async fn add_limit(&self, l: &LicenseLimit) -> Result<()> {
        sqlx::query("INSERT INTO license_limits (id,license_id,limit_definition_id,limit_key,max_value,created_at) VALUES ($1,$2,$3,$4,$5,$6)")
            .bind(l.id.to_string()).bind(l.license_id.to_string()).bind(l.limit_definition_id.to_string())
            .bind(&l.limit_key).bind(l.max_value).bind(l.created_at.to_rfc3339())
            .execute(&self.pool).await?;
        Ok(())
    }

    async fn list_limits(&self, license_id: Uuid) -> Result<Vec<LicenseLimit>> {
        let rows = sqlx::query_as::<_, LLRow>("SELECT * FROM license_limits WHERE license_id = $1")
            .bind(license_id.to_string())
            .fetch_all(&self.pool)
            .await?;
        Ok(rows.into_iter().map(|r| r.into_domain()).collect())
    }
}

#[derive(sqlx::FromRow)]
struct LicRow {
    id: String,
    product_id: String,
    organization_id: String,
    product_organization_id: String,
    edition_id: Option<String>,
    plan_id: Option<String>,
    product_key_id: Option<String>,
    status: String,
    issued_at: String,
    valid_from: String,
    valid_until: Option<String>,
    max_version: Option<String>,
    min_version: Option<String>,
    offline_allowed: bool,
    offline_grace_period_days: Option<i32>,
    verification_interval_hours: Option<i32>,
    max_activations: Option<i32>,
    renewal_state: String,
    suspended_at: Option<String>,
    revoked_at: Option<String>,
    revoked_by: Option<String>,
    revocation_reason: Option<String>,
    created_at: String,
    updated_at: String,
}

impl LicRow {
    fn into_domain(self) -> License {
        License {
            id: Uuid::parse_str(&self.id).unwrap(),
            product_id: Uuid::parse_str(&self.product_id).unwrap(),
            organization_id: Uuid::parse_str(&self.organization_id).unwrap(),
            product_organization_id: Uuid::parse_str(&self.product_organization_id).unwrap(),
            edition_id: self
                .edition_id
                .as_ref()
                .and_then(|v| Uuid::parse_str(v).ok()),
            plan_id: self.plan_id.as_ref().and_then(|v| Uuid::parse_str(v).ok()),
            product_key_id: self
                .product_key_id
                .as_ref()
                .and_then(|v| Uuid::parse_str(v).ok()),
            status: LicenseStatus::from_str(&self.status).unwrap_or(LicenseStatus::Active),
            issued_at: parse_dt(&self.issued_at),
            valid_from: parse_dt(&self.valid_from),
            valid_until: parse_opt_dt(&self.valid_until),
            max_version: self.max_version,
            min_version: self.min_version,
            offline_allowed: self.offline_allowed,
            offline_grace_period_days: self.offline_grace_period_days,
            verification_interval_hours: self.verification_interval_hours,
            max_activations: self.max_activations,
            renewal_state: RenewalState::from_str(&self.renewal_state)
                .unwrap_or(RenewalState::None),
            suspended_at: parse_opt_dt(&self.suspended_at),
            revoked_at: parse_opt_dt(&self.revoked_at),
            revoked_by: self.revoked_by,
            revocation_reason: self.revocation_reason,
            created_at: parse_dt(&self.created_at),
            updated_at: parse_dt(&self.updated_at),
        }
    }
}

#[derive(sqlx::FromRow)]
struct LERow {
    id: String,
    license_id: String,
    entitlement_definition_id: String,
    entitlement_key: String,
    granted: bool,
    created_at: String,
}
impl LERow {
    fn into_domain(self) -> LicenseEntitlement {
        LicenseEntitlement {
            id: Uuid::parse_str(&self.id).unwrap(),
            license_id: Uuid::parse_str(&self.license_id).unwrap(),
            entitlement_definition_id: Uuid::parse_str(&self.entitlement_definition_id).unwrap(),
            entitlement_key: self.entitlement_key,
            granted: self.granted,
            created_at: parse_dt(&self.created_at),
        }
    }
}

#[derive(sqlx::FromRow)]
struct LLRow {
    id: String,
    license_id: String,
    limit_definition_id: String,
    limit_key: String,
    max_value: i64,
    created_at: String,
}
impl LLRow {
    fn into_domain(self) -> LicenseLimit {
        LicenseLimit {
            id: Uuid::parse_str(&self.id).unwrap(),
            license_id: Uuid::parse_str(&self.license_id).unwrap(),
            limit_definition_id: Uuid::parse_str(&self.limit_definition_id).unwrap(),
            limit_key: self.limit_key,
            max_value: self.max_value,
            created_at: parse_dt(&self.created_at),
        }
    }
}
