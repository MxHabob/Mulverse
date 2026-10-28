use std::sync::Arc;
use uuid::Uuid;

use crate::domain::audit::{AuditEvent, AuditRepository};
use crate::error::Result;

pub struct AuditService {
    audit_repo: Arc<dyn AuditRepository>,
}

impl AuditService {
    pub fn new(audit_repo: Arc<dyn AuditRepository>) -> Self {
        Self { audit_repo }
    }

    pub async fn record(&self, event: &AuditEvent) -> Result<()> {
        self.audit_repo.create(event).await
    }

    pub async fn list_recent(
        &self,
        limit: Option<i64>,
        offset: Option<i64>,
    ) -> Result<Vec<AuditEvent>> {
        let limit = limit.unwrap_or(50).clamp(1, 200);
        let offset = offset.unwrap_or(0).max(0);
        self.audit_repo.list_recent(limit, offset).await
    }

    pub async fn list_by_application(
        &self,
        application_id: Uuid,
        limit: Option<i64>,
        offset: Option<i64>,
    ) -> Result<Vec<AuditEvent>> {
        let limit = limit.unwrap_or(50).clamp(1, 200);
        let offset = offset.unwrap_or(0).max(0);
        self.audit_repo
            .list_by_application(application_id, limit, offset)
            .await
    }

    pub async fn list_by_customer(
        &self,
        customer_id: Uuid,
        limit: Option<i64>,
        offset: Option<i64>,
    ) -> Result<Vec<AuditEvent>> {
        let limit = limit.unwrap_or(50).clamp(1, 200);
        let offset = offset.unwrap_or(0).max(0);
        self.audit_repo
            .list_by_customer(customer_id, limit, offset)
            .await
    }

    pub async fn list_by_resource(
        &self,
        resource_type: &str,
        resource_id: &str,
        limit: Option<i64>,
        offset: Option<i64>,
    ) -> Result<Vec<AuditEvent>> {
        let limit = limit.unwrap_or(50).clamp(1, 200);
        let offset = offset.unwrap_or(0).max(0);
        self.audit_repo
            .list_by_resource(resource_type, resource_id, limit, offset)
            .await
    }
}
