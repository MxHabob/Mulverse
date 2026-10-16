use chrono::Utc;
use serde::Deserialize;
use std::sync::Arc;
use uuid::Uuid;

use crate::domain::audit::{AuditEvent, AuditRepository};
use crate::domain::organizations::{
    Organization, OrganizationProfile, OrganizationRepository, OrganizationStatus,
    ProductOrganization, ProductOrganizationStatus,
};
use crate::domain::products::ProductRepository;
use crate::error::{AppError, Result};

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct CreateOrganizationRequest {
    pub name: String,
    pub slug: String,
    pub profile: Option<OrganizationProfile>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct UpdateOrganizationRequest {
    pub name: Option<String>,
    pub slug: Option<String>,
    pub status: Option<OrganizationStatus>,
    pub profile: Option<OrganizationProfile>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct AttachProductRequest {
    pub product_id: Uuid,
    pub environment: Option<String>,
}

pub struct OrganizationService {
    org_repo: Arc<dyn OrganizationRepository>,
    product_repo: Arc<dyn ProductRepository>,
    audit_repo: Arc<dyn AuditRepository>,
}

impl OrganizationService {
    pub fn new(
        org_repo: Arc<dyn OrganizationRepository>,
        product_repo: Arc<dyn ProductRepository>,
        audit_repo: Arc<dyn AuditRepository>,
    ) -> Self {
        Self {
            org_repo,
            product_repo,
            audit_repo,
        }
    }

    pub async fn create_organization(
        &self,
        req: CreateOrganizationRequest,
    ) -> Result<Organization> {
        let name = req.name.trim().to_string();
        if name.is_empty() {
            return Err(AppError::validation("Organization name cannot be empty"));
        }
        let slug = req.slug.trim().to_lowercase();
        if slug.is_empty() {
            return Err(AppError::validation("Organization slug cannot be empty"));
        }

        if let Some(existing) = self.org_repo.find_by_slug(&slug).await? {
            return Err(AppError::conflict(format!(
                "Organization with slug '{slug}' already exists (ID: {})",
                existing.id
            )));
        }

        let now = Utc::now();
        let org = Organization {
            id: Uuid::new_v4(),
            name,
            slug,
            profile: req.profile,
            status: OrganizationStatus::Active,
            created_at: now,
            updated_at: now,
        };

        self.org_repo.create(&org).await?;

        let audit = AuditEvent::new(
            "ORGANIZATION_CREATED",
            "Organization",
            org.id.to_string(),
            "CREATE",
        )
        .with_organization(org.id)
        .with_details(format!("Created organization {}", org.name));
        let _ = self.audit_repo.create(&audit).await;

        Ok(org)
    }

    pub async fn ensure_claimed_organization(
        &self,
        id: Uuid,
        name: &str,
        slug: &str,
        profile: OrganizationProfile,
    ) -> Result<Organization> {
        let name = name.trim();
        let slug = slug.trim().to_lowercase();
        if name.is_empty() || name.chars().count() > 200 {
            return Err(AppError::validation(
                "Organization name must contain 1 to 200 characters",
            ));
        }
        if slug.is_empty()
            || slug.chars().count() > 100
            || !slug
                .chars()
                .all(|character| character.is_ascii_alphanumeric() || character == '-')
        {
            return Err(AppError::validation(
                "Organization slug must contain up to 100 letters, numbers, or hyphens",
            ));
        }
        Self::validate_claimed_profile(&profile)?;

        if let Some(mut organization) = self.org_repo.find_by_id(id).await? {
            if organization.status != OrganizationStatus::Active {
                return Err(AppError::forbidden(
                    "The claimed organization is not active",
                ));
            }
            if organization.name != name || organization.slug != slug {
                return Err(AppError::conflict(
                    "The organization identity does not match the existing organization",
                ));
            }
            if organization.profile.as_ref() != Some(&profile) {
                organization.profile = Some(profile);
                organization.updated_at = Utc::now();
                self.org_repo.update(&organization).await?;
            }
            return Ok(organization);
        }

        if let Some(existing) = self.org_repo.find_by_slug(&slug).await? {
            return Err(AppError::conflict(format!(
                "Organization slug '{slug}' is already assigned to {}",
                existing.id
            )));
        }

        let now = Utc::now();
        let organization = Organization {
            id,
            name: name.to_owned(),
            slug,
            profile: Some(profile),
            status: OrganizationStatus::Active,
            created_at: now,
            updated_at: now,
        };
        self.org_repo.create(&organization).await?;
        Ok(organization)
    }

    pub async fn get_organization(&self, id: Uuid) -> Result<Organization> {
        self.org_repo
            .find_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("Organization", id.to_string()))
    }

    fn validate_claimed_profile(profile: &OrganizationProfile) -> Result<()> {
        if profile.institution_type.trim().is_empty()
            || profile.institution_type.chars().count() > 50
            || profile
                .name_ar
                .as_ref()
                .is_some_and(|value| value.chars().count() > 200)
            || profile
                .organization_size
                .as_ref()
                .is_some_and(|value| value.chars().count() > 50)
            || profile
                .educational_track
                .as_ref()
                .is_some_and(|value| value.chars().count() > 100)
            || profile
                .country_code
                .as_ref()
                .is_some_and(|value| value.chars().count() > 10)
            || profile
                .country_name
                .as_ref()
                .is_some_and(|value| value.chars().count() > 100)
            || profile
                .region_name
                .as_ref()
                .is_some_and(|value| value.chars().count() > 100)
            || profile
                .city
                .as_ref()
                .is_some_and(|value| value.chars().count() > 100)
            || profile
                .latitude
                .is_some_and(|value| !value.is_finite() || !(-90.0..=90.0).contains(&value))
            || profile.longitude.is_some_and(|value| {
                !value.is_finite() || !(-180.0..=180.0).contains(&value)
            })
            || profile.latitude.is_some() != profile.longitude.is_some()
        {
            return Err(AppError::validation(
                "Organization profile contains missing or oversized fields",
            ));
        }
        Ok(())
    }

    pub async fn get_organization_by_slug(&self, slug: &str) -> Result<Organization> {
        self.org_repo
            .find_by_slug(slug)
            .await?
            .ok_or_else(|| AppError::not_found("Organization", slug))
    }

    pub async fn list_organizations(&self) -> Result<Vec<Organization>> {
        self.org_repo.list_all().await
    }

    pub async fn update_organization(
        &self,
        id: Uuid,
        req: UpdateOrganizationRequest,
    ) -> Result<Organization> {
        let mut org = self.get_organization(id).await?;

        if let Some(name) = req.name {
            let name = name.trim().to_string();
            if !name.is_empty() {
                org.name = name;
            }
        }
        if let Some(slug) = req.slug {
            let slug = slug.trim().to_lowercase();
            if slug.is_empty()
                || slug.chars().count() > 100
                || !slug
                    .chars()
                    .all(|character| character.is_ascii_alphanumeric() || character == '-')
            {
                return Err(AppError::validation(
                    "Organization slug must contain up to 100 letters, numbers, or hyphens",
                ));
            }
            if slug != org.slug {
                if let Some(existing) = self.org_repo.find_by_slug(&slug).await? {
                    return Err(AppError::conflict(format!(
                        "Organization with slug '{slug}' already exists (ID: {})",
                        existing.id
                    )));
                }
                org.slug = slug;
            }
        }
        if let Some(status) = req.status {
            org.status = status;
        }
        if let Some(profile) = req.profile {
            Self::validate_claimed_profile(&profile)?;
            org.profile = Some(profile);
        }
        org.updated_at = Utc::now();

        self.org_repo.update(&org).await?;

        let audit = AuditEvent::new(
            "ORGANIZATION_UPDATED",
            "Organization",
            org.id.to_string(),
            "UPDATE",
        )
        .with_organization(org.id)
        .with_details(format!("Updated organization {}", org.name));
        let _ = self.audit_repo.create(&audit).await;

        Ok(org)
    }

    pub async fn terminate_organization(&self, id: Uuid) -> Result<Organization> {
        let mut org = self.get_organization(id).await?;
        if org.status == OrganizationStatus::Terminated {
            return Ok(org);
        }
        org.status = OrganizationStatus::Terminated;
        org.updated_at = Utc::now();
        self.org_repo.update(&org).await?;

        let audit = AuditEvent::new(
            "ORGANIZATION_TERMINATED",
            "Organization",
            org.id.to_string(),
            "TERMINATE",
        )
        .with_organization(org.id)
        .with_details(format!("Terminated organization {}", org.name));
        let _ = self.audit_repo.create(&audit).await;

        Ok(org)
    }

    pub async fn attach_product(
        &self,
        org_id: Uuid,
        req: AttachProductRequest,
    ) -> Result<ProductOrganization> {
        // Validate org exists
        let org = self.get_organization(org_id).await?;

        // Validate product exists
        let product = self
            .product_repo
            .find_by_id(req.product_id)
            .await?
            .ok_or_else(|| AppError::not_found("Product", req.product_id.to_string()))?;

        // Check if already attached
        if let Some(existing) = self
            .org_repo
            .find_product_organization(req.product_id, org_id)
            .await?
        {
            return Ok(existing);
        }

        let now = Utc::now();
        let po = ProductOrganization {
            id: Uuid::new_v4(),
            product_id: product.id,
            organization_id: org.id,
            status: ProductOrganizationStatus::Active,
            environment: req.environment,
            created_at: now,
            updated_at: now,
        };

        self.org_repo.create_product_organization(&po).await?;

        let audit = AuditEvent::new(
            "PRODUCT_ORGANIZATION_ATTACHED",
            "ProductOrganization",
            po.id.to_string(),
            "ATTACH",
        )
        .with_product(product.id)
        .with_organization(org.id)
        .with_details(format!(
            "Attached product {} to organization {}",
            product.name, org.name
        ));
        let _ = self.audit_repo.create(&audit).await;

        Ok(po)
    }

    pub async fn list_product_organizations_for_org(
        &self,
        org_id: Uuid,
    ) -> Result<Vec<ProductOrganization>> {
        self.org_repo.list_by_organization(org_id).await
    }

    pub async fn list_product_organizations_for_product(
        &self,
        product_id: Uuid,
    ) -> Result<Vec<ProductOrganization>> {
        self.org_repo.list_by_product(product_id).await
    }
}
