use crate::domain::audit::*;
use crate::error::Result;
use crate::infrastructure::database::entities::audit_events::{ActiveModel, Column, Entity, Model};
use sea_orm::{
    ActiveModelTrait, ColumnTrait, DatabaseConnection, EntityTrait, QueryFilter, QueryOrder,
    QuerySelect, Set,
};
use uuid::Uuid;

pub struct PgAuditRepository {
    pool: DatabaseConnection,
}
impl PgAuditRepository {
    pub fn new(pool: DatabaseConnection) -> Self {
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
        ActiveModel {
            id: Set(e.id.to_string()),
            event_type: Set(e.event_type.clone()),
            actor_id: Set(e.actor_id.clone()),
            actor_type: Set(e.actor_type.clone()),
            application_id: Set(e.application_id.map(|v| v.to_string())),
            customer_id: Set(e.customer_id.map(|v| v.to_string())),
            resource_type: Set(e.resource_type.clone()),
            resource_id: Set(e.resource_id.clone()),
            action: Set(e.action.clone()),
            details: Set(e.details.clone()),
            ip_address: Set(e.ip_address.clone()),
            timestamp: Set(e.timestamp.to_rfc3339()),
        }
        .insert(&self.pool)
        .await?;
        Ok(())
    }

    async fn list_by_application(
        &self,
        pid: Uuid,
        limit: i64,
        offset: i64,
    ) -> Result<Vec<AuditEvent>> {
        let models = Entity::find()
            .filter(Column::ApplicationId.eq(pid.to_string()))
            .order_by_desc(Column::Timestamp)
            .limit(limit.max(0) as u64)
            .offset(offset.max(0) as u64)
            .all(&self.pool)
            .await?;
        Ok(models.into_iter().map(Model::into_domain).collect())
    }

    async fn list_by_customer(
        &self,
        oid: Uuid,
        limit: i64,
        offset: i64,
    ) -> Result<Vec<AuditEvent>> {
        let models = Entity::find()
            .filter(Column::CustomerId.eq(oid.to_string()))
            .order_by_desc(Column::Timestamp)
            .limit(limit.max(0) as u64)
            .offset(offset.max(0) as u64)
            .all(&self.pool)
            .await?;
        Ok(models.into_iter().map(Model::into_domain).collect())
    }

    async fn list_by_resource(
        &self,
        resource_type: &str,
        resource_id: &str,
        limit: i64,
        offset: i64,
    ) -> Result<Vec<AuditEvent>> {
        let models = Entity::find()
            .filter(Column::ResourceType.eq(resource_type))
            .filter(Column::ResourceId.eq(resource_id))
            .order_by_desc(Column::Timestamp)
            .limit(limit.max(0) as u64)
            .offset(offset.max(0) as u64)
            .all(&self.pool)
            .await?;
        Ok(models.into_iter().map(Model::into_domain).collect())
    }

    async fn list_recent(&self, limit: i64, offset: i64) -> Result<Vec<AuditEvent>> {
        let models = Entity::find()
            .order_by_desc(Column::Timestamp)
            .limit(limit.max(0) as u64)
            .offset(offset.max(0) as u64)
            .all(&self.pool)
            .await?;
        Ok(models.into_iter().map(Model::into_domain).collect())
    }
}

impl Model {
    fn into_domain(self) -> AuditEvent {
        AuditEvent {
            id: Uuid::parse_str(&self.id).unwrap(),
            event_type: self.event_type,
            actor_id: self.actor_id,
            actor_type: self.actor_type,
            application_id: self
                .application_id
                .as_ref()
                .and_then(|v| Uuid::parse_str(v).ok()),
            customer_id: self
                .customer_id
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
