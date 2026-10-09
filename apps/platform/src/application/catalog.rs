use chrono::Utc;
use serde::Deserialize;
use std::sync::Arc;
use uuid::Uuid;

use crate::domain::audit::{AuditEvent, AuditRepository};
use crate::domain::catalog::{
    CatalogItemStatus, CatalogRepository, PlanEntitlement, PlanLimit, ProductEdition, ProductPlan,
};
use crate::domain::entitlements::EntitlementRepository;
use crate::domain::products::ProductRepository;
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
    product_repo: Arc<dyn ProductRepository>,
    audit_repo: Arc<dyn AuditRepository>,
}

impl CatalogService {
    pub fn new(
        catalog_repo: Arc<dyn CatalogRepository>,
        entitlement_repo: Arc<dyn EntitlementRepository>,
        product_repo: Arc<dyn ProductRepository>,
        audit_repo: Arc<dyn AuditRepository>,
    ) -> Self {
        Self {
            catalog_repo,
            entitlement_repo,
            product_repo,
            audit_repo,
        }
    }

    // ── Editions ─────────────────────────────────────────────────────────────

    pub async fn create_edition(
        &self,
        product_id: Uuid,
        req: CreateEditionRequest,
    ) -> Result<ProductEdition> {
        let product = self
            .product_repo
            .find_by_id(product_id)
            .await?
            .ok_or_else(|| AppError::not_found("Product", product_id.to_string()))?;

        let stable_key = req.stable_key.trim().to_uppercase();
        if stable_key.is_empty() {
            return Err(AppError::validation("Edition stable_key cannot be empty"));
        }

        let existing_editions = self
            .catalog_repo
            .list_editions_by_product(product_id)
            .await?;
        if existing_editions.iter().any(|e| e.stable_key == stable_key) {
            return Err(AppError::conflict(format!(
                "Edition with stable_key '{stable_key}' already exists for product '{}'",
                product.name
            )));
        }

        let now = Utc::now();
        let edition = ProductEdition {
            id: Uuid::new_v4(),
            product_id,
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
            "ProductEdition",
            edition.id.to_string(),
            "CREATE",
        )
        .with_product(product_id)
        .with_details(format!(
            "Created edition {} for product {}",
            edition.name, product.name
        ));
        let _ = self.audit_repo.create(&audit).await;

        Ok(edition)
    }

    pub async fn get_edition(&self, id: Uuid) -> Result<ProductEdition> {
        self.catalog_repo
            .find_edition_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("ProductEdition", id.to_string()))
    }

    pub async fn list_editions(&self, product_id: Uuid) -> Result<Vec<ProductEdition>> {
        self.catalog_repo.list_editions_by_product(product_id).await
    }

    pub async fn update_edition(
        &self,
        id: Uuid,
        req: UpdateEditionRequest,
    ) -> Result<ProductEdition> {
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
            "ProductEdition",
            edition.id.to_string(),
            "UPDATE",
        )
        .with_product(edition.product_id)
        .with_details(format!("Updated edition {}", edition.name));
        let _ = self.audit_repo.create(&audit).await;

        Ok(edition)
    }

    pub async fn delete_edition(&self, id: Uuid) -> Result<()> {
        let edition = self.get_edition(id).await?;
        self.catalog_repo.delete_edition(id).await?;

        let audit = AuditEvent::new(
            "EDITION_DELETED",
            "ProductEdition",
            id.to_string(),
            "DELETE",
        )
        .with_product(edition.product_id)
        .with_details(format!("Deleted edition {}", edition.name));
        let _ = self.audit_repo.create(&audit).await;

        Ok(())
    }

    // ── Plans ────────────────────────────────────────────────────────────────

    pub async fn create_plan(
        &self,
        product_id: Uuid,
        req: CreatePlanRequest,
    ) -> Result<ProductPlan> {
        let _product = self
            .product_repo
            .find_by_id(product_id)
            .await?
            .ok_or_else(|| AppError::not_found("Product", product_id.to_string()))?;

        let edition = self.get_edition(req.edition_id).await?;
        if edition.product_id != product_id {
            return Err(AppError::validation(
                "Edition does not belong to specified product",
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

        for item in &req.entitlements {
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
            if definition.product_id != product_id {
                return Err(AppError::validation(
                    "Entitlement does not belong to specified product",
                ));
            }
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
            if definition.product_id != product_id {
                return Err(AppError::validation(
                    "Limit does not belong to specified product",
                ));
            }
        }

        let now = Utc::now();
        let plan = ProductPlan {
            id: Uuid::new_v4(),
            product_id,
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

        let audit = AuditEvent::new("PLAN_CREATED", "ProductPlan", plan.id.to_string(), "CREATE")
            .with_product(product_id)
            .with_details(format!(
                "Created plan {} for edition {}",
                plan.name, edition.name
            ));
        let _ = self.audit_repo.create(&audit).await;

        Ok(plan)
    }

    pub async fn get_plan(&self, id: Uuid) -> Result<ProductPlan> {
        self.catalog_repo
            .find_plan_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("ProductPlan", id.to_string()))
    }

    pub async fn list_plans_by_edition(&self, edition_id: Uuid) -> Result<Vec<ProductPlan>> {
        self.catalog_repo.list_plans_by_edition(edition_id).await
    }

    pub async fn list_plans_by_product(&self, product_id: Uuid) -> Result<Vec<ProductPlan>> {
        self.catalog_repo.list_plans_by_product(product_id).await
    }

    pub async fn update_plan(&self, id: Uuid, req: UpdatePlanRequest) -> Result<ProductPlan> {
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
        if let Some(entitlements) = req.entitlements {
            for item in &entitlements {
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
                if definition.product_id != plan.product_id {
                    return Err(AppError::validation(
                        "Entitlement does not belong to specified product",
                    ));
                }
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
                if definition.product_id != plan.product_id {
                    return Err(AppError::validation(
                        "Limit does not belong to specified product",
                    ));
                }
            }
            plan.limits = limits;
        }
        plan.updated_at = Utc::now();

        self.catalog_repo.update_plan(&plan).await?;

        let audit = AuditEvent::new("PLAN_UPDATED", "ProductPlan", plan.id.to_string(), "UPDATE")
            .with_product(plan.product_id)
            .with_details(format!("Updated plan {}", plan.name));
        let _ = self.audit_repo.create(&audit).await;

        Ok(plan)
    }

    pub async fn delete_plan(&self, id: Uuid) -> Result<()> {
        let plan = self.get_plan(id).await?;
        self.catalog_repo.delete_plan(id).await?;

        let audit = AuditEvent::new("PLAN_DELETED", "ProductPlan", id.to_string(), "DELETE")
            .with_product(plan.product_id)
            .with_details(format!("Deleted plan {}", plan.name));
        let _ = self.audit_repo.create(&audit).await;

        Ok(())
    }
}
