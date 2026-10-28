use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

// ─── Entities ────────────────────────────────────────────────────────────────

/// An immutable audit event recording a security or commercial lifecycle change.
/// Audit records are append-only — they are never updated or deleted.
#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct AuditEvent {
    pub id: Uuid,
    pub event_type: String,
    pub actor_id: Option<String>,
    pub actor_type: Option<String>,
    pub application_id: Option<Uuid>,
    pub customer_id: Option<Uuid>,
    pub resource_type: String,
    pub resource_id: String,
    pub action: String,
    /// Structured details as JSON. Used sparingly for event-specific context.
    pub details: Option<String>,
    pub ip_address: Option<String>,
    pub timestamp: DateTime<Utc>,
}

impl AuditEvent {
    /// Create a new audit event with the current timestamp.
    pub fn new(
        event_type: impl Into<String>,
        resource_type: impl Into<String>,
        resource_id: impl Into<String>,
        action: impl Into<String>,
    ) -> Self {
        Self {
            id: Uuid::new_v4(),
            event_type: event_type.into(),
            actor_id: None,
            actor_type: None,
            application_id: None,
            customer_id: None,
            resource_type: resource_type.into(),
            resource_id: resource_id.into(),
            action: action.into(),
            details: None,
            ip_address: None,
            timestamp: Utc::now(),
        }
    }

    pub fn with_application(mut self, application_id: Uuid) -> Self {
        self.application_id = Some(application_id);
        self
    }

    pub fn with_customer(mut self, customer_id: Uuid) -> Self {
        self.customer_id = Some(customer_id);
        self
    }

    pub fn with_actor(
        mut self,
        actor_id: impl Into<String>,
        actor_type: impl Into<String>,
    ) -> Self {
        self.actor_id = Some(actor_id.into());
        self.actor_type = Some(actor_type.into());
        self
    }

    pub fn with_details(mut self, details: impl Into<String>) -> Self {
        self.details = Some(details.into());
        self
    }
}

// ─── Repository Trait ────────────────────────────────────────────────────────

#[async_trait::async_trait]
pub trait AuditRepository: Send + Sync {
    /// Append an audit event. Audit records are immutable — no update or delete.
    async fn create(&self, event: &AuditEvent) -> crate::error::Result<()>;

    async fn list_by_application(
        &self,
        application_id: Uuid,
        limit: i64,
        offset: i64,
    ) -> crate::error::Result<Vec<AuditEvent>>;

    async fn list_by_customer(
        &self,
        customer_id: Uuid,
        limit: i64,
        offset: i64,
    ) -> crate::error::Result<Vec<AuditEvent>>;

    async fn list_by_resource(
        &self,
        resource_type: &str,
        resource_id: &str,
        limit: i64,
        offset: i64,
    ) -> crate::error::Result<Vec<AuditEvent>>;

    async fn list_recent(&self, limit: i64, offset: i64) -> crate::error::Result<Vec<AuditEvent>>;
}
