use crate::domain::activations::*;
use crate::error::Result;
use sqlx::SqlitePool;
use uuid::Uuid;

pub struct SqliteActivationRepository {
    pool: SqlitePool,
}
impl SqliteActivationRepository {
    pub fn new(pool: SqlitePool) -> Self {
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
impl ActivationRepository for SqliteActivationRepository {
    async fn create(&self, a: &Activation) -> Result<()> {
        sqlx::query("INSERT INTO activations (id,license_id,product_id,organization_id,installation_id,platform,app_version,status,activated_at,last_seen_at,deactivated_at,revoked_at,machine_label,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
            .bind(a.id.to_string()).bind(a.license_id.to_string()).bind(a.product_id.to_string()).bind(a.organization_id.to_string())
            .bind(&a.installation_id).bind(&a.platform).bind(&a.app_version).bind(a.status.as_str())
            .bind(a.activated_at.to_rfc3339()).bind(a.last_seen_at.map(|v| v.to_rfc3339()))
            .bind(a.deactivated_at.map(|v| v.to_rfc3339())).bind(a.revoked_at.map(|v| v.to_rfc3339()))
            .bind(&a.machine_label).bind(a.created_at.to_rfc3339()).bind(a.updated_at.to_rfc3339())
            .execute(&self.pool).await?;
        Ok(())
    }

    async fn find_by_id(&self, id: Uuid) -> Result<Option<Activation>> {
        let row = sqlx::query_as::<_, ActRow>("SELECT * FROM activations WHERE id = ?")
            .bind(id.to_string())
            .fetch_optional(&self.pool)
            .await?;
        Ok(row.map(|r| r.into_domain()))
    }

    async fn find_by_installation(
        &self,
        license_id: Uuid,
        installation_id: &str,
    ) -> Result<Option<Activation>> {
        let row = sqlx::query_as::<_, ActRow>(
            "SELECT * FROM activations WHERE license_id = ? AND installation_id = ?",
        )
        .bind(license_id.to_string())
        .bind(installation_id)
        .fetch_optional(&self.pool)
        .await?;
        Ok(row.map(|r| r.into_domain()))
    }

    async fn list_by_license(&self, license_id: Uuid) -> Result<Vec<Activation>> {
        let rows = sqlx::query_as::<_, ActRow>(
            "SELECT * FROM activations WHERE license_id = ? ORDER BY activated_at DESC",
        )
        .bind(license_id.to_string())
        .fetch_all(&self.pool)
        .await?;
        Ok(rows.into_iter().map(|r| r.into_domain()).collect())
    }

    async fn list_by_product(&self, product_id: Uuid) -> Result<Vec<Activation>> {
        let rows = sqlx::query_as::<_, ActRow>(
            "SELECT * FROM activations WHERE product_id = ? ORDER BY activated_at DESC",
        )
        .bind(product_id.to_string())
        .fetch_all(&self.pool)
        .await?;
        Ok(rows.into_iter().map(|r| r.into_domain()).collect())
    }

    async fn update(&self, a: &Activation) -> Result<()> {
        sqlx::query("UPDATE activations SET status=?,app_version=?,last_seen_at=?,deactivated_at=?,revoked_at=?,machine_label=?,updated_at=? WHERE id=?")
            .bind(a.status.as_str()).bind(&a.app_version).bind(a.last_seen_at.map(|v| v.to_rfc3339()))
            .bind(a.deactivated_at.map(|v| v.to_rfc3339())).bind(a.revoked_at.map(|v| v.to_rfc3339()))
            .bind(&a.machine_label).bind(a.updated_at.to_rfc3339()).bind(a.id.to_string())
            .execute(&self.pool).await?;
        Ok(())
    }

    async fn count_active_by_license(&self, license_id: Uuid) -> Result<i32> {
        let count: i32 = sqlx::query_scalar(
            "SELECT COUNT(*) FROM activations WHERE license_id = ? AND status = 'active'",
        )
        .bind(license_id.to_string())
        .fetch_one(&self.pool)
        .await?;
        Ok(count)
    }
}

#[derive(sqlx::FromRow)]
struct ActRow {
    id: String,
    license_id: String,
    product_id: String,
    organization_id: String,
    installation_id: String,
    platform: String,
    app_version: Option<String>,
    status: String,
    activated_at: String,
    last_seen_at: Option<String>,
    deactivated_at: Option<String>,
    revoked_at: Option<String>,
    machine_label: Option<String>,
    created_at: String,
    updated_at: String,
}

impl ActRow {
    fn into_domain(self) -> Activation {
        Activation {
            id: Uuid::parse_str(&self.id).unwrap(),
            license_id: Uuid::parse_str(&self.license_id).unwrap(),
            product_id: Uuid::parse_str(&self.product_id).unwrap(),
            organization_id: Uuid::parse_str(&self.organization_id).unwrap(),
            installation_id: self.installation_id,
            platform: self.platform,
            app_version: self.app_version,
            status: ActivationStatus::from_str(&self.status).unwrap_or(ActivationStatus::Active),
            activated_at: parse_dt(&self.activated_at),
            last_seen_at: parse_opt_dt(&self.last_seen_at),
            deactivated_at: parse_opt_dt(&self.deactivated_at),
            revoked_at: parse_opt_dt(&self.revoked_at),
            machine_label: self.machine_label,
            created_at: parse_dt(&self.created_at),
            updated_at: parse_dt(&self.updated_at),
        }
    }
}
