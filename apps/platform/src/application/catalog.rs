use chrono::Utc;
use serde::Deserialize;
use std::sync::Arc;
use uuid::Uuid;

use crate::domain::applications::ApplicationRepository;
use crate::domain::audit::{AuditEvent, AuditRepository};
use crate::domain::catalog::{
    ApplicationEdition, ApplicationPlan, CatalogItemStatus, CatalogRepository, PlanEntitlement,
    PlanLimit,
};
use crate::domain::entitlements::{EntitlementRepository, EntitlementType};
use crate::error::{AppError, Result};

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct CreateEditionRequest {
    pub stable_key: String,
    pub name: String,
    pub description: Option<String>,
    pub display_order: Option<i32>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct UpdateEditionRequest {
    pub name: Option<String>,
    pub description: Option<String>,
    pub status: Option<CatalogItemStatus>,
    pub display_order: Option<i32>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct CreatePlanRequest {
    pub edition_id: Uuid,
    pub stable_key: String,
    pub name: String,
    pub description: Option<String>,
    pub display_order: Option<i32>,
    #[serde(default)]
    pub entitlements: Vec<PlanEntitlement>,
    #[serde(default)]
    pub limits: Vec<PlanLimit>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct UpdatePlanRequest {
    pub name: Option<String>,
    pub description: Option<String>,
    pub status: Option<CatalogItemStatus>,
    pub display_order: Option<i32>,
    pub entitlements: Option<Vec<PlanEntitlement>>,
    pub limits: Option<Vec<PlanLimit>>,
}

pub struct CatalogService {
    catalog_repo: Arc<dyn CatalogRepository>,
    entitlement_repo: Arc<dyn EntitlementRepository>,
    application_repo: Arc<dyn ApplicationRepository>,
    audit_repo: Arc<dyn AuditRepository>,
}

impl CatalogService {
    pub fn new(
        catalog_repo: Arc<dyn CatalogRepository>,
        entitlement_repo: Arc<dyn EntitlementRepository>,
        application_repo: Arc<dyn ApplicationRepository>,
        audit_repo: Arc<dyn AuditRepository>,
    ) -> Self {
        Self {
            catalog_repo,
            entitlement_repo,
            application_repo,
            audit_repo,
        }
    }

    // ── Editions ─────────────────────────────────────────────────────────────

    pub async fn create_edition(
        &self,
        application_id: Uuid,
        req: CreateEditionRequest,
    ) -> Result<ApplicationEdition> {
        let application = self
            .application_repo
            .find_by_id(application_id)
            .await?
            .ok_or_else(|| AppError::not_found("Application", application_id.to_string()))?;

        let stable_key = req.stable_key.trim().to_uppercase();
        if stable_key.is_empty() {
            return Err(AppError::validation("Edition stable_key cannot be empty"));
        }

        let existing_editions = self
            .catalog_repo
            .list_editions_by_application(application_id)
            .await?;
        if existing_editions.iter().any(|e| e.stable_key == stable_key) {
            return Err(AppError::conflict(format!(
                "Edition with stable_key '{stable_key}' already exists for application '{}'",
                application.name
            )));
        }

        let now = Utc::now();
        let edition = ApplicationEdition {
            id: Uuid::new_v4(),
            application_id,
            stable_key,
            name: req.name.trim().to_string(),
            description: req.description,
            status: CatalogItemStatus::Active,
            display_order: req.display_order.unwrap_or(0),
            created_at: now,
            updated_at: now,
        };

        self.catalog_repo.create_edition(&edition).await?;

        let audit = AuditEvent::new(
            "EDITION_CREATED",
            "ApplicationEdition",
            edition.id.to_string(),
            "CREATE",
        )
        .with_application(application_id)
        .with_details(format!(
            "Created edition {} for application {}",
            edition.name, application.name
        ));
        let _ = self.audit_repo.create(&audit).await;

        Ok(edition)
    }

    pub async fn get_edition(&self, id: Uuid) -> Result<ApplicationEdition> {
        self.catalog_repo
            .find_edition_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("ApplicationEdition", id.to_string()))
    }

    pub async fn list_editions(&self, application_id: Uuid) -> Result<Vec<ApplicationEdition>> {
        self.catalog_repo
            .list_editions_by_application(application_id)
            .await
    }

    pub async fn update_edition(
        &self,
        id: Uuid,
        req: UpdateEditionRequest,
    ) -> Result<ApplicationEdition> {
        let mut edition = self.get_edition(id).await?;

        if let Some(name) = req.name {
            edition.name = name.trim().to_string();
        }
        if req.description.is_some() {
            edition.description = req.description;
        }
        if let Some(status) = req.status {
            edition.status = status;
        }
        if let Some(order) = req.display_order {
            edition.display_order = order;
        }
        edition.updated_at = Utc::now();

        self.catalog_repo.update_edition(&edition).await?;

        let audit = AuditEvent::new(
            "EDITION_UPDATED",
            "ApplicationEdition",
            edition.id.to_string(),
            "UPDATE",
        )
        .with_application(edition.application_id)
        .with_details(format!("Updated edition {}", edition.name));
        let _ = self.audit_repo.create(&audit).await;

        Ok(edition)
    }

    pub async fn delete_edition(&self, id: Uuid) -> Result<()> {
        let edition = self.get_edition(id).await?;
        self.catalog_repo.delete_edition(id).await?;

        let audit = AuditEvent::new(
            "EDITION_DELETED",
            "ApplicationEdition",
            id.to_string(),
            "DELETE",
        )
        .with_application(edition.application_id)
        .with_details(format!("Deleted edition {}", edition.name));
        let _ = self.audit_repo.create(&audit).await;

        Ok(())
    }

    // ── Plans ────────────────────────────────────────────────────────────────

    pub async fn create_plan(
        &self,
        application_id: Uuid,
        mut req: CreatePlanRequest,
    ) -> Result<ApplicationPlan> {
        let _application = self
            .application_repo
            .find_by_id(application_id)
            .await?
            .ok_or_else(|| AppError::not_found("Application", application_id.to_string()))?;

        let edition = self.get_edition(req.edition_id).await?;
        if edition.application_id != application_id {
            return Err(AppError::validation(
                "Edition does not belong to specified application",
            ));
        }

        let stable_key = req.stable_key.trim().to_uppercase();
        if stable_key.is_empty() {
            return Err(AppError::validation("Plan stable_key cannot be empty"));
        }

        let existing_plans = self.catalog_repo.list_plans_by_edition(edition.id).await?;
        if existing_plans.iter().any(|p| p.stable_key == stable_key) {
            return Err(AppError::conflict(format!(
                "Plan with stable_key '{stable_key}' already exists in edition '{}'",
                edition.name
            )));
        }

        for item in &mut req.entitlements {
            let definition = self
                .entitlement_repo
                .find_entitlement_by_id(item.entitlement_definition_id)
                .await?
                .ok_or_else(|| {
                    AppError::not_found(
                        "EntitlementDefinition",
                        item.entitlement_definition_id.to_string(),
                    )
                })?;
            if definition.application_id != application_id {
                return Err(AppError::validation(
                    "Entitlement does not belong to specified application",
                ));
            }
            if let Some(value) = &mut item.value {
                *value = value.trim().to_owned();
            }
            validate_entitlement_value(
                definition.entitlement_type,
                item.granted,
                item.value.as_deref(),
            )?;
        }
        for item in &req.limits {
            if item.max_value.is_some_and(|value| value < 0) {
                return Err(AppError::validation("Plan limits cannot be negative"));
            }
            let definition = self
                .entitlement_repo
                .find_limit_by_id(item.limit_definition_id)
                .await?
                .ok_or_else(|| {
                    AppError::not_found("LimitDefinition", item.limit_definition_id.to_string())
                })?;
            if definition.application_id != application_id {
                return Err(AppError::validation(
                    "Limit does not belong to specified application",
                ));
            }
        }

        let now = Utc::now();
        let plan = ApplicationPlan {
            id: Uuid::new_v4(),
            application_id,
            edition_id: edition.id,
            stable_key,
            name: req.name.trim().to_string(),
            description: req.description,
            status: CatalogItemStatus::Active,
            display_order: req.display_order.unwrap_or(0),
            entitlements: req.entitlements,
            limits: req.limits,
            created_at: now,
            updated_at: now,
        };

        self.catalog_repo.create_plan(&plan).await?;

        let audit = AuditEvent::new(
            "PLAN_CREATED",
            "ApplicationPlan",
            plan.id.to_string(),
            "CREATE",
        )
        .with_application(application_id)
        .with_details(format!(
            "Created plan {} for edition {}",
            plan.name, edition.name
        ));
        let _ = self.audit_repo.create(&audit).await;

        Ok(plan)
    }

    pub async fn get_plan(&self, id: Uuid) -> Result<ApplicationPlan> {
        self.catalog_repo
            .find_plan_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("ApplicationPlan", id.to_string()))
    }

    pub async fn list_plans_by_edition(&self, edition_id: Uuid) -> Result<Vec<ApplicationPlan>> {
        self.catalog_repo.list_plans_by_edition(edition_id).await
    }

    pub async fn list_plans_by_application(
        &self,
        application_id: Uuid,
    ) -> Result<Vec<ApplicationPlan>> {
        self.catalog_repo
            .list_plans_by_application(application_id)
            .await
    }

    pub async fn update_plan(&self, id: Uuid, req: UpdatePlanRequest) -> Result<ApplicationPlan> {
        let mut plan = self.get_plan(id).await?;

        if let Some(name) = req.name {
            plan.name = name.trim().to_string();
        }
        if req.description.is_some() {
            plan.description = req.description;
        }
        if let Some(status) = req.status {
            plan.status = status;
        }
        if let Some(order) = req.display_order {
            plan.display_order = order;
        }
        if let Some(mut entitlements) = req.entitlements {
            for item in &mut entitlements {
                let definition = self
                    .entitlement_repo
                    .find_entitlement_by_id(item.entitlement_definition_id)
                    .await?
                    .ok_or_else(|| {
                        AppError::not_found(
                            "EntitlementDefinition",
                            item.entitlement_definition_id.to_string(),
                        )
                    })?;
                if definition.application_id != plan.application_id {
                    return Err(AppError::validation(
                        "Entitlement does not belong to specified application",
                    ));
                }
                if let Some(value) = &mut item.value {
                    *value = value.trim().to_owned();
                }
                validate_entitlement_value(
                    definition.entitlement_type,
                    item.granted,
                    item.value.as_deref(),
                )?;
            }
            plan.entitlements = entitlements;
        }

        if let Some(limits) = req.limits {
            for item in &limits {
                if item.max_value.is_some_and(|value| value < 0) {
                    return Err(AppError::validation("Plan limits cannot be negative"));
                }
                let definition = self
                    .entitlement_repo
                    .find_limit_by_id(item.limit_definition_id)
                    .await?
                    .ok_or_else(|| {
                        AppError::not_found("LimitDefinition", item.limit_definition_id.to_string())
                    })?;
                if definition.application_id != plan.application_id {
                    return Err(AppError::validation(
                        "Limit does not belong to specified application",
                    ));
                }
            }

            plan.limits = limits;
        }
        plan.updated_at = Utc::now();

        self.catalog_repo.update_plan(&plan).await?;

        let audit = AuditEvent::new(
            "PLAN_UPDATED",
            "ApplicationPlan",
            plan.id.to_string(),
            "UPDATE",
        )
        .with_application(plan.application_id)
        .with_details(format!("Updated plan {}", plan.name));
        let _ = self.audit_repo.create(&audit).await;

        Ok(plan)
    }

    pub async fn delete_plan(&self, id: Uuid) -> Result<()> {
        let plan = self.get_plan(id).await?;
        self.catalog_repo.delete_plan(id).await?;

        let audit = AuditEvent::new("PLAN_DELETED", "ApplicationPlan", id.to_string(), "DELETE")
            .with_application(plan.application_id)
            .with_details(format!("Deleted plan {}", plan.name));
        let _ = self.audit_repo.create(&audit).await;

        Ok(())
    }
}

fn validate_entitlement_value(
    entitlement_type: EntitlementType,
    granted: bool,
    value: Option<&str>,
) -> Result<()> {
    match (entitlement_type, granted, value) {
        (EntitlementType::Boolean, _, None) | (EntitlementType::Tier, false, None) => Ok(()),
        (EntitlementType::Boolean, _, Some(_)) => Err(AppError::validation(
            "Boolean entitlements cannot have a tier value",
        )),
        (EntitlementType::Tier, true, Some(value)) if !value.trim().is_empty() => Ok(()),
        (EntitlementType::Tier, true, _) => Err(AppError::validation(
            "A value is required for a granted tier entitlement",
        )),
        (EntitlementType::Tier, false, Some(_)) => Err(AppError::validation(
            "A denied tier entitlement cannot have a value",
        )),
    }
}

#[cfg(test)]
mod tests {
    use super::validate_entitlement_value;
    use crate::domain::entitlements::EntitlementType;

    #[test]
    fn tier_entitlements_require_values_only_when_granted() {
        assert!(validate_entitlement_value(EntitlementType::Tier, true, Some("pro")).is_ok());
        assert!(validate_entitlement_value(EntitlementType::Tier, false, None).is_ok());
        assert!(validate_entitlement_value(EntitlementType::Tier, true, None).is_err());
        assert!(validate_entitlement_value(EntitlementType::Tier, false, Some("pro")).is_err());
    }

    #[test]
    fn boolean_entitlements_reject_tier_values() {
        assert!(validate_entitlement_value(EntitlementType::Boolean, true, None).is_ok());
        assert!(validate_entitlement_value(EntitlementType::Boolean, true, Some("pro")).is_err());
    }
}
