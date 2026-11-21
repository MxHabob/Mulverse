use chrono::Utc;
use serde::Deserialize;
use std::sync::Arc;
use uuid::Uuid;

use crate::domain::applications::{
    Application, ApplicationDashboard, ApplicationInstanceSummary, ApplicationMetrics,
    ApplicationRepository, ApplicationStatus, ApplicationType,
};
use crate::domain::audit::{AuditEvent, AuditRepository};
use crate::error::{AppError, Result};

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct CreateApplicationRequest {
    pub stable_key: String,
    pub name: String,
    pub slug: String,
    pub description: Option<String>,
    pub application_type: ApplicationType,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct UpdateApplicationRequest {
    pub name: Option<String>,
    pub description: Option<String>,
    pub status: Option<ApplicationStatus>,
    pub application_type: Option<ApplicationType>,
}

pub struct ApplicationService {
    application_repo: Arc<dyn ApplicationRepository>,
    audit_repo: Arc<dyn AuditRepository>,
}

impl ApplicationService {
    pub fn new(
        application_repo: Arc<dyn ApplicationRepository>,
        audit_repo: Arc<dyn AuditRepository>,
    ) -> Self {
        Self {
            application_repo,
            audit_repo,
        }
    }

    pub async fn create_application(&self, req: CreateApplicationRequest) -> Result<Application> {
        let stable_key = req.stable_key.trim().to_uppercase();
        if stable_key.is_empty() {
            return Err(AppError::validation(
                "Application stable_key cannot be empty",
            ));
        }
        let slug = req.slug.trim().to_lowercase();
        if slug.is_empty() {
            return Err(AppError::validation("Application slug cannot be empty"));
        }
        let name = req.name.trim().to_string();
        if name.is_empty() {
            return Err(AppError::validation("Application name cannot be empty"));
        }

        if let Some(existing) = self
            .application_repo
            .find_by_stable_key(&stable_key)
            .await?
        {
            return Err(AppError::conflict(format!(
                "Application with stable_key '{stable_key}' already exists (ID: {})",
                existing.id
            )));
        }

        if let Some(existing) = self.application_repo.find_by_slug(&slug).await? {
            return Err(AppError::conflict(format!(
                "Application with slug '{slug}' already exists (ID: {})",
                existing.id
            )));
        }

        let now = Utc::now();
        let application = Application {
            id: Uuid::new_v4(),
            stable_key,
            name,
            slug,
            description: req.description,
            status: ApplicationStatus::Active,
            application_type: req.application_type,
            created_at: now,
            updated_at: now,
        };

        self.application_repo.create(&application).await?;

        let audit = AuditEvent::new(
            "PRODUCT_CREATED",
            "Application",
            application.id.to_string(),
            "CREATE",
        )
        .with_application(application.id)
        .with_details(format!("Created application {}", application.name));
        let _ = self.audit_repo.create(&audit).await;

        Ok(application)
    }

    pub async fn get_application(&self, id: Uuid) -> Result<Application> {
        self.application_repo
            .find_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("Application", id.to_string()))
    }

    pub async fn get_application_by_key(&self, key: &str) -> Result<Application> {
        self.application_repo
            .find_by_stable_key(key)
            .await?
            .ok_or_else(|| AppError::not_found("Application", key))
    }

    pub async fn get_application_by_slug(&self, slug: &str) -> Result<Application> {
        self.application_repo
            .find_by_slug(slug)
            .await?
            .ok_or_else(|| AppError::not_found("Application", slug))
    }

    pub async fn list_applications(&self) -> Result<Vec<Application>> {
        self.application_repo.list_all().await
    }

    pub async fn list_application_dashboards(&self) -> Result<Vec<ApplicationDashboard>> {
        let applications = self.application_repo.list_all().await?;
        let metrics = self.application_repo.dashboard_metrics(None, None).await?;

        Ok(applications
            .into_iter()
            .map(|application| ApplicationDashboard {
                metrics: metrics.get(&application.id).cloned().unwrap_or_default(),
                application,
            })
            .collect())
    }

    pub async fn get_application_dashboard(
        &self,
        id: Uuid,
        instance_id: Option<Uuid>,
    ) -> Result<ApplicationDashboard> {
        let application = self.get_application(id).await?;
        let metrics = self
            .application_repo
            .dashboard_metrics(Some(id), instance_id)
            .await?
            .remove(&id)
            .unwrap_or_else(ApplicationMetrics::default);

        if let Some(instance_id) = instance_id
            && metrics.customers == 0
        {
            return Err(AppError::not_found(
                "Application instance",
                instance_id.to_string(),
            ));
        }

        Ok(ApplicationDashboard {
            application,
            metrics,
        })
    }

    pub async fn list_application_instances(
        &self,
        id: Uuid,
    ) -> Result<Vec<ApplicationInstanceSummary>> {
        self.get_application(id).await?;
        self.application_repo.list_application_instances(id).await
    }

    pub async fn update_application(
        &self,
        id: Uuid,
        req: UpdateApplicationRequest,
    ) -> Result<Application> {
        let mut application = self.get_application(id).await?;

        if let Some(name) = req.name {
            let name = name.trim().to_string();
            if !name.is_empty() {
                application.name = name;
            }
        }
        if req.description.is_some() {
            application.description = req.description;
        }
        if let Some(status) = req.status {
            application.status = status;
        }
        if let Some(pt) = req.application_type {
            application.application_type = pt;
        }
        application.updated_at = Utc::now();

        self.application_repo.update(&application).await?;

        let audit = AuditEvent::new(
            "PRODUCT_UPDATED",
            "Application",
            application.id.to_string(),
            "UPDATE",
        )
        .with_application(application.id)
        .with_details(format!("Updated application {}", application.name));
        let _ = self.audit_repo.create(&audit).await;

        Ok(application)
    }

    pub async fn delete_application(&self, id: Uuid) -> Result<()> {
        let application = self.get_application(id).await?;
        self.application_repo.delete(id).await?;

        let audit = AuditEvent::new("PRODUCT_DELETED", "Application", id.to_string(), "DELETE")
            .with_details(format!("Deleted application {}", application.name));
        let _ = self.audit_repo.create(&audit).await;

        Ok(())
    }
}
