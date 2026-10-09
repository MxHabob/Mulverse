use crate::domain::audit::*;
use crate::error::Result;
use sqlx::PgPool;
use uuid::Uuid;

pub struct PgAuditRepository {
    pool: PgPool,
}
impl PgAuditRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }
}

fn parse_dt(s: &str) -> chrono::DateTime<chrono::Utc> {
    chrono::DateTime::parse_from_rfc3339(s)
        .map(|dt| dt.with_timezone(&chrono::Utc))
        .unwrap_or_else(|_| chrono::Utc::now())
}

#[async_trait::async_trait]
impl AuditRepository for PgAuditRepository {
    async fn create(&self, e: &AuditEvent) -> Result<()> {
        sqlx::query("INSERT INTO audit_events (id,event_type,actor_id,actor_type,product_id,organization_id,resource_type,resource_id,action,details,ip_address,timestamp) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)")
            .bind(e.id.to_string()).bind(&e.event_type).bind(&e.actor_id).bind(&e.actor_type)
            .bind(e.product_id.map(|v| v.to_string())).bind(e.organization_id.map(|v| v.to_string()))
            .bind(&e.resource_type).bind(&e.resource_id).bind(&e.action).bind(&e.details).bind(&e.ip_address)
            .bind(e.timestamp.to_rfc3339())
            .execute(&self.pool).await?;
        Ok(())
    }

    async fn list_by_product(&self, pid: Uuid, limit: i64, offset: i64) -> Result<Vec<AuditEvent>> {
        let rows = sqlx::query_as::<_, EvRow>("SELECT * FROM audit_events WHERE product_id = $1 ORDER BY timestamp DESC LIMIT $2 OFFSET $3")
            .bind(pid.to_string()).bind(limit).bind(offset).fetch_all(&self.pool).await?;
        Ok(rows.into_iter().map(|r| r.into_domain()).collect())
    }

    async fn list_by_organization(
        &self,
        oid: Uuid,
        limit: i64,
        offset: i64,
    ) -> Result<Vec<AuditEvent>> {
        let rows = sqlx::query_as::<_, EvRow>("SELECT * FROM audit_events WHERE organization_id = $1 ORDER BY timestamp DESC LIMIT $2 OFFSET $3")
            .bind(oid.to_string()).bind(limit).bind(offset).fetch_all(&self.pool).await?;
        Ok(rows.into_iter().map(|r| r.into_domain()).collect())
    }

    async fn list_by_resource(
        &self,
        resource_type: &str,
        resource_id: &str,
        limit: i64,
        offset: i64,
    ) -> Result<Vec<AuditEvent>> {
        let rows = sqlx::query_as::<_, EvRow>("SELECT * FROM audit_events WHERE resource_type = $1 AND resource_id = $2 ORDER BY timestamp DESC LIMIT $3 OFFSET $4")
            .bind(resource_type).bind(resource_id).bind(limit).bind(offset).fetch_all(&self.pool).await?;
        Ok(rows.into_iter().map(|r| r.into_domain()).collect())
    }

    async fn list_recent(&self, limit: i64, offset: i64) -> Result<Vec<AuditEvent>> {
        let rows = sqlx::query_as::<_, EvRow>(
            "SELECT * FROM audit_events ORDER BY timestamp DESC LIMIT $1 OFFSET $2",
        )
        .bind(limit)
        .bind(offset)
        .fetch_all(&self.pool)
        .await?;
        Ok(rows.into_iter().map(|r| r.into_domain()).collect())
    }
}

#[derive(sqlx::FromRow)]
struct EvRow {
    id: String,
    event_type: String,
    actor_id: Option<String>,
    actor_type: Option<String>,
    product_id: Option<String>,
    organization_id: Option<String>,
    resource_type: String,
    resource_id: String,
    action: String,
    details: Option<String>,
    ip_address: Option<String>,
    timestamp: String,
}

impl EvRow {
    fn into_domain(self) -> AuditEvent {
        AuditEvent {
            id: Uuid::parse_str(&self.id).unwrap(),
            event_type: self.event_type,
            actor_id: self.actor_id,
            actor_type: self.actor_type,
            product_id: self
                .product_id
                .as_ref()
                .and_then(|v| Uuid::parse_str(v).ok()),
            organization_id: self
                .organization_id
                .as_ref()
                .and_then(|v| Uuid::parse_str(v).ok()),
            resource_type: self.resource_type,
            resource_id: self.resource_id,
            action: self.action,
            details: self.details,
            ip_address: self.ip_address,
            timestamp: parse_dt(&self.timestamp),
        }
    }
}
