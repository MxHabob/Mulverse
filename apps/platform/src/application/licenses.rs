use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use std::sync::Arc;
use uuid::Uuid;

use crate::domain::audit::{AuditEvent, AuditRepository};
use crate::domain::entitlements::EntitlementRepository;
use crate::domain::licenses::{
    License, LicenseEntitlement, LicenseLimit, LicenseRepository, LicenseStatus, RenewalState,
};
use crate::domain::organizations::OrganizationRepository;
use crate::domain::products::ProductRepository;
use crate::error::{AppError, Result};

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct CreateLicenseRequest {
    pub product_id: Uuid,
    pub organization_id: Uuid,
    pub edition_id: Option<Uuid>,
    pub plan_id: Option<Uuid>,
    pub product_key_id: Option<Uuid>,
    pub valid_from: Option<DateTime<Utc>>,
    pub valid_until: Option<DateTime<Utc>>,
    pub max_version: Option<String>,
    pub min_version: Option<String>,
    pub offline_allowed: Option<bool>,
    pub offline_grace_period_days: Option<i32>,
    pub verification_interval_hours: Option<i32>,
    pub max_activations: Option<i32>,
    pub entitlements: Option<Vec<GrantEntitlementInput>>,
    pub limits: Option<Vec<GrantLimitInput>>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct GrantEntitlementInput {
    pub entitlement_definition_id: Uuid,
    pub granted: bool,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct GrantLimitInput {
    pub limit_definition_id: Uuid,
    pub max_value: i64,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct RevokeLicenseRequest {
    pub reason: String,
    pub revoked_by: Option<String>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct RenewLicenseRequest {
    pub new_valid_until: DateTime<Utc>,
}

#[derive(Debug, Serialize, utoipa::ToSchema)]
pub struct LicenseDetails {
    pub license: License,
    pub entitlements: Vec<LicenseEntitlement>,
    pub limits: Vec<LicenseLimit>,
    pub active_activations_count: i32,
}

pub struct LicenseService {
    license_repo: Arc<dyn LicenseRepository>,
    product_repo: Arc<dyn ProductRepository>,
    org_repo: Arc<dyn OrganizationRepository>,
    entitlement_repo: Arc<dyn EntitlementRepository>,
    audit_repo: Arc<dyn AuditRepository>,
}

impl LicenseService {
    pub fn new(
        license_repo: Arc<dyn LicenseRepository>,
        product_repo: Arc<dyn ProductRepository>,
        org_repo: Arc<dyn OrganizationRepository>,
        entitlement_repo: Arc<dyn EntitlementRepository>,
        audit_repo: Arc<dyn AuditRepository>,
    ) -> Self {
        Self {
            license_repo,
            product_repo,
            org_repo,
            entitlement_repo,
            audit_repo,
        }
    }

    pub async fn create_license(&self, req: CreateLicenseRequest) -> Result<LicenseDetails> {
        let product = self
            .product_repo
            .find_by_id(req.product_id)
            .await?
            .ok_or_else(|| AppError::not_found("Product", req.product_id.to_string()))?;

        let org = self
            .org_repo
            .find_by_id(req.organization_id)
            .await?
            .ok_or_else(|| AppError::not_found("Organization", req.organization_id.to_string()))?;

        // Ensure product organization mapping exists or create one
        let po = match self
            .org_repo
            .find_product_organization(req.product_id, req.organization_id)
            .await?
        {
            Some(po) => po,
            None => {
                let po = crate::domain::organizations::ProductOrganization {
                    id: Uuid::new_v4(),
                    product_id: req.product_id,
                    organization_id: req.organization_id,
                    status: crate::domain::organizations::ProductOrganizationStatus::Active,
                    environment: Some("production".to_string()),
                    created_at: Utc::now(),
                    updated_at: Utc::now(),
                };
                self.org_repo.create_product_organization(&po).await?;
                po
            }
        };

        let now = Utc::now();
        let valid_from = req.valid_from.unwrap_or(now);

        let license = License {
            id: Uuid::new_v4(),
            product_id: req.product_id,
            organization_id: req.organization_id,
            product_organization_id: po.id,
            edition_id: req.edition_id,
            plan_id: req.plan_id,
            product_key_id: req.product_key_id,
            status: LicenseStatus::Active,
            issued_at: now,
            valid_from,
            valid_until: req.valid_until,
            max_version: req.max_version,
            min_version: req.min_version,
            offline_allowed: req.offline_allowed.unwrap_or(true),
            offline_grace_period_days: req.offline_grace_period_days.or(Some(14)),
            verification_interval_hours: req.verification_interval_hours.or(Some(24)),
            max_activations: req.max_activations.or(Some(1)),
            renewal_state: RenewalState::None,
            suspended_at: None,
            revoked_at: None,
            revoked_by: None,
            revocation_reason: None,
            created_at: now,
            updated_at: now,
        };

        self.license_repo.create(&license).await?;

        // Add entitlements
        let mut granted_entitlements = Vec::new();
        if let Some(ents) = req.entitlements {
            for item in ents {
                let def = self
                    .entitlement_repo
                    .find_entitlement_by_id(item.entitlement_definition_id)
                    .await?
                    .ok_or_else(|| {
                        AppError::not_found(
                            "EntitlementDefinition",
                            item.entitlement_definition_id.to_string(),
                        )
                    })?;

                let grant = LicenseEntitlement {
                    id: Uuid::new_v4(),
                    license_id: license.id,
                    entitlement_definition_id: def.id,
                    entitlement_key: def.stable_key,
                    granted: item.granted,
                    created_at: now,
                };
                self.license_repo.add_entitlement(&grant).await?;
                granted_entitlements.push(grant);
            }
        }

        // Add limits
        let mut granted_limits = Vec::new();
        if let Some(limits) = req.limits {
            for item in limits {
                let def = self
                    .entitlement_repo
                    .find_limit_by_id(item.limit_definition_id)
                    .await?
                    .ok_or_else(|| {
                        AppError::not_found("LimitDefinition", item.limit_definition_id.to_string())
                    })?;

                let limit = LicenseLimit {
                    id: Uuid::new_v4(),
                    license_id: license.id,
                    limit_definition_id: def.id,
                    limit_key: def.stable_key,
                    max_value: item.max_value,
                    created_at: now,
                };
                self.license_repo.add_limit(&limit).await?;
                granted_limits.push(limit);
            }
        }

        let audit = AuditEvent::new(
            "LICENSE_CREATED",
            "License",
            license.id.to_string(),
            "CREATE",
        )
        .with_product(product.id)
        .with_organization(org.id)
        .with_details(format!(
            "Issued license for product {} to {}",
            product.name, org.name
        ));
        let _ = self.audit_repo.create(&audit).await;

        Ok(LicenseDetails {
            license,
            entitlements: granted_entitlements,
            limits: granted_limits,
            active_activations_count: 0,
        })
    }

    pub async fn get_license_details(&self, id: Uuid) -> Result<LicenseDetails> {
        let license = self
            .license_repo
            .find_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("License", id.to_string()))?;

        let entitlements = self.license_repo.list_entitlements(id).await?;
        let limits = self.license_repo.list_limits(id).await?;
        let active_activations_count = self.license_repo.count_active_activations(id).await?;

        Ok(LicenseDetails {
            license,
            entitlements,
            limits,
            active_activations_count,
        })
    }

    pub async fn revoke_license(&self, id: Uuid, req: RevokeLicenseRequest) -> Result<License> {
        let mut license = self
            .license_repo
            .find_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("License", id.to_string()))?;

        if license.status == LicenseStatus::Revoked {
            return Ok(license);
        }

        let now = Utc::now();
        license.status = LicenseStatus::Revoked;
        license.revoked_at = Some(now);
        license.revoked_by = req.revoked_by;
        license.revocation_reason = Some(req.reason.clone());
        license.updated_at = now;

        self.license_repo.update(&license).await?;

        let audit = AuditEvent::new(
            "LICENSE_REVOKED",
            "License",
            license.id.to_string(),
            "REVOKE",
        )
        .with_product(license.product_id)
        .with_organization(license.organization_id)
        .with_details(format!("Revoked license: {}", req.reason));
        let _ = self.audit_repo.create(&audit).await;

        Ok(license)
    }

    pub async fn suspend_license(&self, id: Uuid, reason: Option<String>) -> Result<License> {
        let mut license = self
            .license_repo
            .find_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("License", id.to_string()))?;

        let now = Utc::now();
        license.status = LicenseStatus::Suspended;
        license.suspended_at = Some(now);
        license.updated_at = now;

        self.license_repo.update(&license).await?;

        let audit = AuditEvent::new(
            "LICENSE_SUSPENDED",
            "License",
            license.id.to_string(),
            "SUSPEND",
        )
        .with_product(license.product_id)
        .with_organization(license.organization_id)
        .with_details(reason.unwrap_or_else(|| "License suspended".to_string()));
        let _ = self.audit_repo.create(&audit).await;

        Ok(license)
    }

    pub async fn renew_license(&self, id: Uuid, req: RenewLicenseRequest) -> Result<License> {
        let mut license = self
            .license_repo
            .find_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("License", id.to_string()))?;

        let now = Utc::now();
        license.valid_until = Some(req.new_valid_until);
        license.renewal_state = RenewalState::Renewed;
        license.status = LicenseStatus::Active;
        license.updated_at = now;

        self.license_repo.update(&license).await?;

        let audit = AuditEvent::new(
            "LICENSE_RENEWED",
            "License",
            license.id.to_string(),
            "RENEW",
        )
        .with_product(license.product_id)
        .with_organization(license.organization_id)
        .with_details(format!("Renewed until {}", req.new_valid_until));
        let _ = self.audit_repo.create(&audit).await;

        Ok(license)
    }

    pub async fn list_by_product(&self, product_id: Uuid) -> Result<Vec<License>> {
        self.license_repo.list_by_product(product_id).await
    }

    pub async fn list_by_organization(&self, org_id: Uuid) -> Result<Vec<License>> {
        self.license_repo.list_by_organization(org_id).await
    }
}
