use chrono::Utc;
use serde::Deserialize;
use std::sync::Arc;
use uuid::Uuid;

use crate::domain::applications::ApplicationRepository;
use crate::domain::audit::{AuditEvent, AuditRepository};
use crate::domain::entitlements::{
    DefinitionStatus, EntitlementDefinition, EntitlementRepository, EntitlementType,
    LimitDefinition,
};
use crate::error::{AppError, Result};

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct CreateEntitlementRequest {
    pub stable_key: String,
    pub name: String,
    pub description: Option<String>,
    pub entitlement_type: EntitlementType,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct UpdateEntitlementRequest {
    pub name: Option<String>,
    pub description: Option<String>,
    pub status: Option<DefinitionStatus>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct CreateLimitRequest {
    pub stable_key: String,
    pub name: String,
    pub description: Option<String>,
    pub unit: Option<String>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct UpdateLimitRequest {
    pub name: Option<String>,
    pub description: Option<String>,
    pub unit: Option<String>,
    pub status: Option<DefinitionStatus>,
}

pub struct EntitlementService {
    entitlement_repo: Arc<dyn EntitlementRepository>,
    application_repo: Arc<dyn ApplicationRepository>,
    audit_repo: Arc<dyn AuditRepository>,
}

impl EntitlementService {
    pub fn new(
        entitlement_repo: Arc<dyn EntitlementRepository>,
        application_repo: Arc<dyn ApplicationRepository>,
        audit_repo: Arc<dyn AuditRepository>,
    ) -> Self {
        Self {
            entitlement_repo,
            application_repo,
            audit_repo,
        }
    }

    // ── Entitlements ─────────────────────────────────────────────────────────

    pub async fn create_entitlement(
        &self,
        application_id: Uuid,
        req: CreateEntitlementRequest,
    ) -> Result<EntitlementDefinition> {
        let application = self
            .application_repo
            .find_by_id(application_id)
            .await?
            .ok_or_else(|| AppError::not_found("Application", application_id.to_string()))?;

        let stable_key = req.stable_key.trim().to_lowercase();
        if stable_key.is_empty() {
            return Err(AppError::validation(
                "Entitlement stable_key cannot be empty",
            ));
        }

        if let Some(existing) = self
            .entitlement_repo
            .find_entitlement_by_key(application_id, &stable_key)
            .await?
        {
            return Err(AppError::conflict(format!(
                "Entitlement '{stable_key}' already defined for application '{}' (ID: {})",
                application.name, existing.id
            )));
        }

        let now = Utc::now();
        let def = EntitlementDefinition {
            id: Uuid::new_v4(),
            application_id,
            stable_key,
            name: req.name.trim().to_string(),
            description: req.description,
            entitlement_type: req.entitlement_type,
            status: DefinitionStatus::Active,
            created_at: now,
            updated_at: now,
        };

        self.entitlement_repo.create_entitlement(&def).await?;

        let audit = AuditEvent::new(
            "ENTITLEMENT_DEFINITION_CREATED",
            "EntitlementDefinition",
            def.id.to_string(),
            "CREATE",
        )
        .with_application(application_id)
        .with_details(format!(
            "Created entitlement definition {} for application {}",
            def.name, application.name
        ));
        let _ = self.audit_repo.create(&audit).await;

        Ok(def)
    }

    pub async fn get_entitlement(&self, id: Uuid) -> Result<EntitlementDefinition> {
        self.entitlement_repo
            .find_entitlement_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("EntitlementDefinition", id.to_string()))
    }

    pub async fn list_entitlements(
        &self,
        application_id: Uuid,
    ) -> Result<Vec<EntitlementDefinition>> {
        self.entitlement_repo
            .list_entitlements_by_application(application_id)
            .await
    }

    pub async fn update_entitlement(
        &self,
        id: Uuid,
        req: UpdateEntitlementRequest,
    ) -> Result<EntitlementDefinition> {
        let mut def = self.get_entitlement(id).await?;

        if let Some(name) = req.name {
            def.name = name.trim().to_string();
        }
        if req.description.is_some() {
            def.description = req.description;
        }
        if let Some(status) = req.status {
            def.status = status;
        }
        def.updated_at = Utc::now();

        self.entitlement_repo.update_entitlement(&def).await?;

        let audit = AuditEvent::new(
            "ENTITLEMENT_DEFINITION_UPDATED",
            "EntitlementDefinition",
            def.id.to_string(),
            "UPDATE",
        )
        .with_application(def.application_id)
        .with_details(format!("Updated entitlement definition {}", def.name));
        let _ = self.audit_repo.create(&audit).await;

        Ok(def)
    }

    pub async fn delete_entitlement(&self, id: Uuid) -> Result<()> {
        let definition = self.get_entitlement(id).await?;
        self.entitlement_repo.delete_entitlement(id).await?;

        let audit = AuditEvent::new(
            "ENTITLEMENT_DEFINITION_DELETED",
            "EntitlementDefinition",
            id.to_string(),
            "DELETE",
        )
        .with_application(definition.application_id)
        .with_details(format!(
            "Deleted entitlement definition {}",
            definition.name
        ));
        let _ = self.audit_repo.create(&audit).await;

        Ok(())
    }

    // ── Limits ───────────────────────────────────────────────────────────────

    pub async fn create_limit(
        &self,
        application_id: Uuid,
        req: CreateLimitRequest,
    ) -> Result<LimitDefinition> {
        let application = self
            .application_repo
            .find_by_id(application_id)
            .await?
            .ok_or_else(|| AppError::not_found("Application", application_id.to_string()))?;

        let stable_key = req.stable_key.trim().to_lowercase();
        if stable_key.is_empty() {
            return Err(AppError::validation("Limit stable_key cannot be empty"));
        }

        if let Some(existing) = self
            .entitlement_repo
            .find_limit_by_key(application_id, &stable_key)
            .await?
        {
            return Err(AppError::conflict(format!(
                "Limit '{stable_key}' already defined for application '{}' (ID: {})",
                application.name, existing.id
            )));
        }

        let now = Utc::now();
        let def = LimitDefinition {
            id: Uuid::new_v4(),
            application_id,
            stable_key,
            name: req.name.trim().to_string(),
            description: req.description,
            unit: req.unit,
            status: DefinitionStatus::Active,
            created_at: now,
            updated_at: now,
        };

        self.entitlement_repo.create_limit(&def).await?;

        let audit = AuditEvent::new(
            "LIMIT_DEFINITION_CREATED",
            "LimitDefinition",
            def.id.to_string(),
            "CREATE",
        )
        .with_application(application_id)
        .with_details(format!(
            "Created limit definition {} for application {}",
            def.name, application.name
        ));
        let _ = self.audit_repo.create(&audit).await;

        Ok(def)
    }

    pub async fn get_limit(&self, id: Uuid) -> Result<LimitDefinition> {
        self.entitlement_repo
            .find_limit_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("LimitDefinition", id.to_string()))
    }

    pub async fn list_limits(&self, application_id: Uuid) -> Result<Vec<LimitDefinition>> {
        self.entitlement_repo
            .list_limits_by_application(application_id)
            .await
    }

    pub async fn update_limit(&self, id: Uuid, req: UpdateLimitRequest) -> Result<LimitDefinition> {
        let mut def = self.get_limit(id).await?;

        if let Some(name) = req.name {
            def.name = name.trim().to_string();
        }
        if req.description.is_some() {
            def.description = req.description;
        }
        if req.unit.is_some() {
            def.unit = req.unit;
        }
        if let Some(status) = req.status {
            def.status = status;
        }
        def.updated_at = Utc::now();

        self.entitlement_repo.update_limit(&def).await?;

        let audit = AuditEvent::new(
            "LIMIT_DEFINITION_UPDATED",
            "LimitDefinition",
            def.id.to_string(),
            "UPDATE",
        )
        .with_application(def.application_id)
        .with_details(format!("Updated limit definition {}", def.name));
        let _ = self.audit_repo.create(&audit).await;

        Ok(def)
    }

    pub async fn delete_limit(&self, id: Uuid) -> Result<()> {
        let def = self.get_limit(id).await?;
        self.entitlement_repo.delete_limit(id).await?;

        let audit = AuditEvent::new(
            "LIMIT_DEFINITION_DELETED",
            "LimitDefinition",
            def.id.to_string(),
            "DELETE",
        )
        .with_application(def.application_id)
        .with_details(format!("Deleted limit definition {}", def.name));
        let _ = self.audit_repo.create(&audit).await;

        Ok(())
    }
}
