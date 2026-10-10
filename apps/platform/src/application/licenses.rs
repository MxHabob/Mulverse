use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use std::sync::Arc;
use uuid::Uuid;

use crate::domain::audit::{AuditEvent, AuditRepository};
use crate::domain::catalog::{CatalogRepository, ProductPlan};
use crate::domain::entitlements::EntitlementRepository;
use crate::domain::licenses::{
    License, LicenseEntitlement, LicenseLimit, LicenseRepository, LicenseStatus, RenewalState,
};
use crate::domain::organizations::{
    OrganizationRepository, OrganizationStatus, ProductOrganizationStatus,
};
use crate::domain::product_keys::{ProductKeyRepository, ProductKeyStatus};
use crate::domain::products::ProductRepository;
use crate::error::{AppError, Result};
use std::collections::HashSet;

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
    pub max_value: Option<i64>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct UpdateLicenseRequest {
    pub edition_id: Option<Uuid>,
    pub plan_id: Option<Uuid>,
    pub valid_from: DateTime<Utc>,
    pub valid_until: Option<DateTime<Utc>>,
    pub max_version: Option<String>,
    pub min_version: Option<String>,
    pub offline_allowed: bool,
    pub offline_grace_period_days: Option<i32>,
    pub verification_interval_hours: Option<i32>,
    pub entitlements: Vec<GrantEntitlementInput>,
    pub limits: Vec<GrantLimitInput>,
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
    catalog_repo: Arc<dyn CatalogRepository>,
    product_repo: Arc<dyn ProductRepository>,
    org_repo: Arc<dyn OrganizationRepository>,
    product_key_repo: Arc<dyn ProductKeyRepository>,
    entitlement_repo: Arc<dyn EntitlementRepository>,
    audit_repo: Arc<dyn AuditRepository>,
}

impl LicenseService {
    pub fn new(
        license_repo: Arc<dyn LicenseRepository>,
        catalog_repo: Arc<dyn CatalogRepository>,
        product_repo: Arc<dyn ProductRepository>,
        org_repo: Arc<dyn OrganizationRepository>,
        product_key_repo: Arc<dyn ProductKeyRepository>,
        entitlement_repo: Arc<dyn EntitlementRepository>,
        audit_repo: Arc<dyn AuditRepository>,
    ) -> Self {
        Self {
            license_repo,
            catalog_repo,
            product_repo,
            org_repo,
            product_key_repo,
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

        let key = match req.product_key_id {
            Some(key_id) => Some(
                self.product_key_repo
                    .find_by_id(key_id)
                    .await?
                    .ok_or_else(|| AppError::not_found("ProductKey", key_id.to_string()))?,
            ),
            None => None,
        };
        if key.as_ref().is_some_and(|key| {
            key.product_id != req.product_id
                || key.issued_to_organization_id != Some(req.organization_id)
        }) {
            return Err(AppError::validation(
                "Product key must belong to the selected product and organization",
            ));
        }

        let selected_plan_id = req
            .plan_id
            .or_else(|| key.as_ref().and_then(|key| key.plan_id));
        if req.plan_id.is_some()
            && key
                .as_ref()
                .and_then(|key| key.plan_id)
                .is_some_and(|key_plan_id| Some(key_plan_id) != req.plan_id)
        {
            return Err(AppError::validation(
                "Selected plan does not match the product key",
            ));
        }
        let plan = match selected_plan_id {
            Some(plan_id) => {
                let plan = self
                    .catalog_repo
                    .find_plan_by_id(plan_id)
                    .await?
                    .ok_or_else(|| AppError::not_found("ProductPlan", plan_id.to_string()))?;
                if plan.product_id != req.product_id
                    || req
                        .edition_id
                        .is_some_and(|edition_id| edition_id != plan.edition_id)
                    || plan.status != crate::domain::catalog::CatalogItemStatus::Active
                {
                    return Err(AppError::validation(
                        "Plan must belong to the selected product and edition",
                    ));
                }
                Some(plan)
            }
            None => None,
        };
        let edition_id = req
            .edition_id
            .or_else(|| plan.as_ref().map(|plan| plan.edition_id))
            .or_else(|| key.as_ref().and_then(|key| key.edition_id));

        let org = self
            .org_repo
            .find_by_id(req.organization_id)
            .await?
            .ok_or_else(|| AppError::not_found("Organization", req.organization_id.to_string()))?;
        if org.status != OrganizationStatus::Active {
            return Err(AppError::validation("Organization is not active"));
        }

        if req.offline_grace_period_days.is_some_and(|value| value < 0)
            || req
                .verification_interval_hours
                .is_some_and(|value| value <= 0)
        {
            return Err(AppError::validation("License limits must be positive"));
        }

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

        if po.status != ProductOrganizationStatus::Active {
            return Err(AppError::validation(
                "Product is not active for this organization",
            ));
        }

        let now = Utc::now();
        let valid_from = req.valid_from.unwrap_or(now);
        let valid_until = resolve_valid_until(
            plan.as_ref().map(|plan| plan.stable_key.as_str()),
            req.valid_until,
            valid_from,
        );
        if valid_until.is_some_and(|valid_until| valid_until <= valid_from) {
            return Err(AppError::validation(
                "License expiration must be after its start date",
            ));
        }

        if let Some(key) = key.as_ref() {
            if key.product_id != req.product_id
                || key.issued_to_organization_id != Some(req.organization_id)
            {
                return Err(AppError::validation(
                    "Product key must belong to the selected product and organization",
                ));
            }
            if key.status != ProductKeyStatus::Issued
                || key.expires_at.is_some_and(|expires_at| expires_at <= now)
            {
                return Err(AppError::validation(
                    "Product key is not available for a license",
                ));
            }
            if key
                .edition_id
                .is_some_and(|key_edition_id| Some(key_edition_id) != edition_id)
                || key
                    .plan_id
                    .is_some_and(|plan_id| Some(plan_id) != selected_plan_id)
            {
                return Err(AppError::validation(
                    "License edition and plan must match the product key",
                ));
            }
            if self
                .license_repo
                .list_by_product(req.product_id)
                .await?
                .iter()
                .any(|license| license.product_key_id == Some(key.id))
            {
                return Err(AppError::conflict(
                    "Product key is already assigned to a license",
                ));
            }
        }

        let license = License {
            id: Uuid::new_v4(),
            product_id: req.product_id,
            organization_id: req.organization_id,
            product_organization_id: po.id,
            edition_id,
            plan_id: selected_plan_id,
            product_key_id: req.product_key_id,
            status: LicenseStatus::Active,
            issued_at: now,
            valid_from,
            valid_until,
            max_version: req.max_version,
            min_version: req.min_version,
            offline_allowed: req.offline_allowed.unwrap_or(true),
            offline_grace_period_days: req.offline_grace_period_days.or(Some(14)),
            verification_interval_hours: req.verification_interval_hours.or(Some(24)),
            renewal_state: RenewalState::None,
            suspended_at: None,
            revoked_at: None,
            revoked_by: None,
            revocation_reason: None,
            created_at: now,
            updated_at: now,
        };

        let (granted_entitlements, granted_limits) = self
            .resolve_license_grants(
                product.id,
                plan.as_ref(),
                req.entitlements.unwrap_or_default(),
                req.limits.unwrap_or_default(),
                license.id,
                now,
            )
            .await?;

        self.license_repo
            .create_with_grants(&license, &granted_entitlements, &granted_limits)
            .await?;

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

    pub async fn find_by_product_key_id(
        &self,
        product_key_id: Uuid,
    ) -> Result<Option<License>> {
        self.license_repo
            .find_by_product_key_id(product_key_id)
            .await
    }

    async fn resolve_license_grants(
        &self,
        product_id: Uuid,
        plan: Option<&ProductPlan>,
        entitlement_overrides: Vec<GrantEntitlementInput>,
        limit_overrides: Vec<GrantLimitInput>,
        license_id: Uuid,
        now: DateTime<Utc>,
    ) -> Result<(Vec<LicenseEntitlement>, Vec<LicenseLimit>)> {
        let mut entitlements = Vec::new();
        if let Some(plan) = plan {
            for item in &plan.entitlements {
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
                        "Plan entitlement must belong to the selected product",
                    ));
                }
                entitlements.push(LicenseEntitlement {
                    id: Uuid::new_v4(),
                    license_id,
                    entitlement_definition_id: definition.id,
                    entitlement_key: definition.stable_key,
                    granted: item.granted,
                    created_at: now,
                });
            }
        }

        let mut seen_entitlements = HashSet::new();
        for item in entitlement_overrides {
            if !seen_entitlements.insert(item.entitlement_definition_id) {
                return Err(AppError::validation(
                    "Each entitlement can be overridden only once",
                ));
            }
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
                    "Entitlement must belong to the selected product",
                ));
            }
            if let Some(existing) = entitlements
                .iter_mut()
                .find(|grant| grant.entitlement_definition_id == definition.id)
            {
                existing.granted = item.granted;
            } else {
                entitlements.push(LicenseEntitlement {
                    id: Uuid::new_v4(),
                    license_id,
                    entitlement_definition_id: definition.id,
                    entitlement_key: definition.stable_key,
                    granted: item.granted,
                    created_at: now,
                });
            }
        }

        let mut limits = Vec::new();
        if let Some(plan) = plan {
            for item in &plan.limits {
                let definition = self
                    .entitlement_repo
                    .find_limit_by_id(item.limit_definition_id)
                    .await?
                    .ok_or_else(|| {
                        AppError::not_found("LimitDefinition", item.limit_definition_id.to_string())
                    })?;
                if definition.product_id != product_id {
                    return Err(AppError::validation(
                        "Plan limit must belong to the selected product",
                    ));
                }
                limits.push(LicenseLimit {
                    id: Uuid::new_v4(),
                    license_id,
                    limit_definition_id: definition.id,
                    limit_key: definition.stable_key,
                    max_value: item.max_value,
                    created_at: now,
                });
            }
        }

        let mut seen_limits = HashSet::new();
        for item in limit_overrides {
            if !seen_limits.insert(item.limit_definition_id) {
                return Err(AppError::validation(
                    "Each limit can be overridden only once",
                ));
            }
            if item.max_value.is_some_and(|value| value < 0) {
                return Err(AppError::validation("Limit values cannot be negative"));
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
                    "Limit must belong to the selected product",
                ));
            }
            if let Some(existing) = limits
                .iter_mut()
                .find(|grant| grant.limit_definition_id == definition.id)
            {
                existing.max_value = item.max_value;
            } else {
                limits.push(LicenseLimit {
                    id: Uuid::new_v4(),
                    license_id,
                    limit_definition_id: definition.id,
                    limit_key: definition.stable_key,
                    max_value: item.max_value,
                    created_at: now,
                });
            }
        }

        Ok((entitlements, limits))
    }

    pub async fn update_license(
        &self,
        id: Uuid,
        req: UpdateLicenseRequest,
    ) -> Result<LicenseDetails> {
        let mut license = self
            .license_repo
            .find_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("License", id.to_string()))?;
        if license.status == LicenseStatus::Revoked {
            return Err(AppError::conflict("A revoked license cannot be modified"));
        }
        if req.offline_grace_period_days.is_some_and(|days| days < 0)
            || req
                .verification_interval_hours
                .is_some_and(|hours| hours <= 0)
            || req.valid_until.is_some_and(|end| end <= req.valid_from)
        {
            return Err(AppError::validation(
                "License settings or validity range are invalid",
            ));
        }

        let plan = match req.plan_id {
            Some(plan_id) => {
                let plan = self
                    .catalog_repo
                    .find_plan_by_id(plan_id)
                    .await?
                    .ok_or_else(|| AppError::not_found("ProductPlan", plan_id.to_string()))?;
                if plan.product_id != license.product_id
                    || req
                        .edition_id
                        .is_some_and(|edition| edition != plan.edition_id)
                    || plan.status != crate::domain::catalog::CatalogItemStatus::Active
                {
                    return Err(AppError::validation(
                        "Plan must belong to the license product and selected edition",
                    ));
                }
                Some(plan)
            }
            None => None,
        };
        let edition_id = match (req.edition_id, plan.as_ref()) {
            (Some(edition_id), Some(plan)) if edition_id != plan.edition_id => {
                return Err(AppError::validation(
                    "Plan must belong to the selected edition",
                ));
            }
            (_, Some(plan)) => Some(plan.edition_id),
            (edition_id, None) => edition_id,
        };
        if plan.is_none()
            && let Some(edition_id) = edition_id
        {
            let edition = self
                .catalog_repo
                .find_edition_by_id(edition_id)
                .await?
                .ok_or_else(|| AppError::not_found("ProductEdition", edition_id.to_string()))?;
            if edition.product_id != license.product_id {
                return Err(AppError::validation(
                    "Edition must belong to the license product",
                ));
            }
        }

        let now = Utc::now();
        license.valid_from = req.valid_from;
        license.valid_until = req.valid_until;
        license.max_version = req.max_version;
        license.min_version = req.min_version;
        license.offline_allowed = req.offline_allowed;
        license.offline_grace_period_days = req.offline_grace_period_days;
        license.verification_interval_hours = req.verification_interval_hours;
        license.updated_at = now;

        let (entitlements, limits) = self
            .resolve_license_grants(
                license.product_id,
                plan.as_ref(),
                req.entitlements,
                req.limits,
                license.id,
                now,
            )
            .await?;
        let active_activations_count = self.license_repo.count_active_activations(id).await?;
        if let Some(device_limit) = limits
            .iter()
            .find(|limit| limit.limit_key == "devices.max")
            .and_then(|limit| limit.max_value)
            && i64::from(active_activations_count) > device_limit
        {
            return Err(AppError::validation(
                "Device limit cannot be lower than the number of currently active devices",
            ));
        }
        license.edition_id = edition_id;
        license.plan_id = req.plan_id;
        self.license_repo
            .update_with_grants(&license, &entitlements, &limits)
            .await?;

        let audit = AuditEvent::new(
            "LICENSE_UPDATED",
            "License",
            license.id.to_string(),
            "UPDATE",
        )
        .with_product(license.product_id)
        .with_organization(license.organization_id)
        .with_details(format!(
            "Updated license terms; plan: {:?}",
            license.plan_id
        ));
        let _ = self.audit_repo.create(&audit).await;

        Ok(LicenseDetails {
            license,
            entitlements,
            limits,
            active_activations_count,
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
        if license.status == LicenseStatus::Revoked {
            return Err(AppError::conflict("A revoked license cannot be renewed"));
        }
        if req.new_valid_until <= now || req.new_valid_until <= license.valid_until.unwrap_or(now) {
            return Err(AppError::validation(
                "Renewal expiration must extend the current license term",
            ));
        }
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

fn resolve_valid_until(
    plan_key: Option<&str>,
    requested: Option<DateTime<Utc>>,
    valid_from: DateTime<Utc>,
) -> Option<DateTime<Utc>> {
    if plan_key == Some("TRIAL") {
        let trial_expiration = valid_from + chrono::Duration::days(30);
        Some(requested.map_or(trial_expiration, |requested| {
            requested.min(trial_expiration)
        }))
    } else {
        requested
    }
}

#[cfg(test)]
mod tests {
    use chrono::{Duration, Utc};

    use super::resolve_valid_until;

    #[test]
    fn trial_license_defaults_to_thirty_days_and_cannot_exceed_them() {
        let valid_from = Utc::now();
        let requested = valid_from + Duration::days(90);

        assert_eq!(
            resolve_valid_until(Some("TRIAL"), None, valid_from),
            Some(valid_from + Duration::days(30))
        );
        assert_eq!(
            resolve_valid_until(Some("TRIAL"), Some(requested), valid_from),
            Some(valid_from + Duration::days(30))
        );
    }

    #[test]
    fn non_trial_license_keeps_requested_expiration() {
        let valid_from = Utc::now();
        let requested = valid_from + Duration::days(365);

        assert_eq!(
            resolve_valid_until(Some("PROFESSIONAL"), Some(requested), valid_from),
            Some(requested)
        );
        assert_eq!(
            resolve_valid_until(Some("PROFESSIONAL"), None, valid_from),
            None
        );
    }
}
