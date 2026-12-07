use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use std::sync::Arc;
use uuid::Uuid;

use crate::domain::application_keys::{ApplicationKeyRepository, ApplicationKeyStatus};
use crate::domain::applications::ApplicationRepository;
use crate::domain::audit::{AuditEvent, AuditRepository};
use crate::domain::catalog::{ApplicationPlan, CatalogRepository};
use crate::domain::customers::{ApplicationCustomerStatus, CustomerRepository, CustomerStatus};
use crate::domain::entitlements::{EntitlementRepository, EntitlementType};
use crate::domain::licenses::{
    License, LicenseEntitlement, LicenseLimit, LicenseRepository, LicenseStatus, RenewalState,
};
use crate::error::{AppError, Result};
use std::collections::HashSet;

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct CreateLicenseRequest {
    pub application_id: Uuid,
    pub customer_id: Uuid,
    pub edition_id: Option<Uuid>,
    pub plan_id: Option<Uuid>,
    pub application_key_id: Uuid,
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
    #[serde(default)]
    pub value: Option<String>,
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
    application_repo: Arc<dyn ApplicationRepository>,
    org_repo: Arc<dyn CustomerRepository>,
    application_key_repo: Arc<dyn ApplicationKeyRepository>,
    entitlement_repo: Arc<dyn EntitlementRepository>,
    audit_repo: Arc<dyn AuditRepository>,
}

impl LicenseService {
    pub fn new(
        license_repo: Arc<dyn LicenseRepository>,
        catalog_repo: Arc<dyn CatalogRepository>,
        application_repo: Arc<dyn ApplicationRepository>,
        org_repo: Arc<dyn CustomerRepository>,
        application_key_repo: Arc<dyn ApplicationKeyRepository>,
        entitlement_repo: Arc<dyn EntitlementRepository>,
        audit_repo: Arc<dyn AuditRepository>,
    ) -> Self {
        Self {
            license_repo,
            catalog_repo,
            application_repo,
            org_repo,
            application_key_repo,
            entitlement_repo,
            audit_repo,
        }
    }

    pub async fn create_license(&self, req: CreateLicenseRequest) -> Result<LicenseDetails> {
        let application = self
            .application_repo
            .find_by_id(req.application_id)
            .await?
            .ok_or_else(|| AppError::not_found("Application", req.application_id.to_string()))?;

        let key = self
            .application_key_repo
            .find_by_id(req.application_key_id)
            .await?
            .ok_or_else(|| {
                AppError::not_found("ApplicationKey", req.application_key_id.to_string())
            })?;
        if key.application_id != req.application_id
            || key.issued_to_customer_id != Some(req.customer_id)
        {
            return Err(AppError::validation(
                "Application key must belong to the selected application and customer",
            ));
        }

        let selected_plan_id = req.plan_id.or(key.plan_id);
        if req.plan_id.is_some()
            && key
                .plan_id
                .is_some_and(|key_plan_id| Some(key_plan_id) != req.plan_id)
        {
            return Err(AppError::validation(
                "Selected plan does not match the application key",
            ));
        }
        let plan = match selected_plan_id {
            Some(plan_id) => {
                let plan = self
                    .catalog_repo
                    .find_plan_by_id(plan_id)
                    .await?
                    .ok_or_else(|| AppError::not_found("ApplicationPlan", plan_id.to_string()))?;
                if plan.application_id != req.application_id
                    || req
                        .edition_id
                        .is_some_and(|edition_id| edition_id != plan.edition_id)
                    || plan.status != crate::domain::catalog::CatalogItemStatus::Active
                {
                    return Err(AppError::validation(
                        "Plan must belong to the selected application and edition",
                    ));
                }
                Some(plan)
            }
            None => None,
        };
        let edition_id = req
            .edition_id
            .or_else(|| plan.as_ref().map(|plan| plan.edition_id))
            .or(key.edition_id);

        let org = self
            .org_repo
            .find_by_id(req.customer_id)
            .await?
            .ok_or_else(|| AppError::not_found("Customer", req.customer_id.to_string()))?;
        if org.status != CustomerStatus::Active {
            return Err(AppError::validation("Customer is not active"));
        }

        if req.offline_grace_period_days.is_some_and(|value| value < 0)
            || req
                .verification_interval_hours
                .is_some_and(|value| value <= 0)
        {
            return Err(AppError::validation("License limits must be positive"));
        }

        // Ensure application customer mapping exists or create one
        let po = match self
            .org_repo
            .find_application_customer(req.application_id, req.customer_id)
            .await?
        {
            Some(po) => po,
            None => {
                let po = crate::domain::customers::ApplicationCustomer {
                    id: Uuid::new_v4(),
                    application_id: req.application_id,
                    customer_id: req.customer_id,
                    status: crate::domain::customers::ApplicationCustomerStatus::Active,
                    environment: Some("applicationion".to_string()),
                    created_at: Utc::now(),
                    updated_at: Utc::now(),
                };
                self.org_repo.create_application_customer(&po).await?;
                po
            }
        };

        if po.status != ApplicationCustomerStatus::Active {
            return Err(AppError::validation(
                "Application is not active for this customer",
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

        if key.status != ApplicationKeyStatus::Issued
            || key.expires_at.is_some_and(|expires_at| expires_at <= now)
        {
            return Err(AppError::validation(
                "Application key is not available for a license",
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
                "License edition and plan must match the application key",
            ));
        }
        if self
            .license_repo
            .list_by_application(req.application_id)
            .await?
            .iter()
            .any(|license| license.application_key_id == Some(key.id))
        {
            return Err(AppError::conflict(
                "Application key is already assigned to a license",
            ));
        }

        let license = License {
            id: Uuid::new_v4(),
            application_id: req.application_id,
            customer_id: req.customer_id,
            customer_name: None,
            application_customer_id: po.id,
            edition_id,
            plan_id: selected_plan_id,
            application_key_id: Some(req.application_key_id),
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
                application.id,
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
        .with_application(application.id)
        .with_customer(org.id)
        .with_details(format!(
            "Issued license for application {} to {}",
            application.name, org.name
        ));
        let _ = self.audit_repo.create(&audit).await;

        Ok(LicenseDetails {
            license,
            entitlements: granted_entitlements,
            limits: granted_limits,
            active_activations_count: 0,
        })
    }

    pub async fn find_by_application_key_id(
        &self,
        application_key_id: Uuid,
    ) -> Result<Option<License>> {
        self.license_repo
            .find_by_application_key_id(application_key_id)
            .await
    }

    async fn resolve_license_grants(
        &self,
        application_id: Uuid,
        plan: Option<&ApplicationPlan>,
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
                if definition.application_id != application_id {
                    return Err(AppError::validation(
                        "Plan entitlement must belong to the selected application",
                    ));
                }
                let value = if entitlement_overrides.iter().any(|override_item| {
                    override_item.entitlement_definition_id == item.entitlement_definition_id
                }) {
                    item.value.clone()
                } else {
                    validate_entitlement_value(
                        definition.entitlement_type,
                        item.granted,
                        item.value.clone(),
                    )?
                };
                entitlements.push(LicenseEntitlement {
                    id: Uuid::new_v4(),
                    license_id,
                    entitlement_definition_id: definition.id,
                    entitlement_key: definition.stable_key,
                    granted: item.granted,
                    value,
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
            if definition.application_id != application_id {
                return Err(AppError::validation(
                    "Entitlement must belong to the selected application",
                ));
            }
            let value =
                validate_entitlement_value(definition.entitlement_type, item.granted, item.value)?;
            if let Some(existing) = entitlements
                .iter_mut()
                .find(|grant| grant.entitlement_definition_id == definition.id)
            {
                existing.granted = item.granted;
                existing.value = value;
            } else {
                entitlements.push(LicenseEntitlement {
                    id: Uuid::new_v4(),
                    license_id,
                    entitlement_definition_id: definition.id,
                    entitlement_key: definition.stable_key,
                    granted: item.granted,
                    value,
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
                if definition.application_id != application_id {
                    return Err(AppError::validation(
                        "Plan limit must belong to the selected application",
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
            if definition.application_id != application_id {
                return Err(AppError::validation(
                    "Limit must belong to the selected application",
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
                    .ok_or_else(|| AppError::not_found("ApplicationPlan", plan_id.to_string()))?;
                if plan.application_id != license.application_id
                    || req
                        .edition_id
                        .is_some_and(|edition| edition != plan.edition_id)
                    || plan.status != crate::domain::catalog::CatalogItemStatus::Active
                {
                    return Err(AppError::validation(
                        "Plan must belong to the license application and selected edition",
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
                .ok_or_else(|| AppError::not_found("ApplicationEdition", edition_id.to_string()))?;
            if edition.application_id != license.application_id {
                return Err(AppError::validation(
                    "Edition must belong to the license application",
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
                license.application_id,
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
        .with_application(license.application_id)
        .with_customer(license.customer_id)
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

        let reason = req.reason.trim();
        if reason.is_empty() {
            return Err(AppError::validation("A revocation reason is required"));
        }
        if license.status == LicenseStatus::Revoked {
            return Ok(license);
        }

        let now = Utc::now();
        license.status = LicenseStatus::Revoked;
        license.revoked_at = Some(now);
        license.revoked_by = req.revoked_by;
        license.revocation_reason = Some(reason.to_owned());
        license.updated_at = now;

        self.license_repo.update(&license).await?;

        let audit = AuditEvent::new(
            "LICENSE_REVOKED",
            "License",
            license.id.to_string(),
            "REVOKE",
        )
        .with_application(license.application_id)
        .with_customer(license.customer_id)
        .with_details(format!("Revoked license: {reason}"));
        let _ = self.audit_repo.create(&audit).await;

        Ok(license)
    }

    pub async fn suspend_license(&self, id: Uuid, reason: Option<String>) -> Result<License> {
        let mut license = self
            .license_repo
            .find_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("License", id.to_string()))?;

        if license.status != LicenseStatus::Active {
            return Err(AppError::conflict(
                "Only an active license can be suspended",
            ));
        }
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
        .with_application(license.application_id)
        .with_customer(license.customer_id)
        .with_details(reason.unwrap_or_else(|| "License suspended".to_string()));
        let _ = self.audit_repo.create(&audit).await;

        Ok(license)
    }

    pub async fn reactivate_license(&self, id: Uuid) -> Result<License> {
        let mut license = self
            .license_repo
            .find_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("License", id.to_string()))?;

        if license.status != LicenseStatus::Suspended {
            return Err(AppError::conflict(
                "Only a suspended license can be reactivated",
            ));
        }
        let now = Utc::now();
        license.status = LicenseStatus::Active;
        license.suspended_at = None;
        license.updated_at = now;

        self.license_repo.update(&license).await?;

        let audit = AuditEvent::new(
            "LICENSE_REACTIVATED",
            "License",
            license.id.to_string(),
            "REACTIVATE",
        )
        .with_application(license.application_id)
        .with_customer(license.customer_id)
        .with_details("License reactivated");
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
        .with_application(license.application_id)
        .with_customer(license.customer_id)
        .with_details(format!("Renewed until {}", req.new_valid_until));
        let _ = self.audit_repo.create(&audit).await;

        Ok(license)
    }

    pub async fn list_by_application(&self, application_id: Uuid) -> Result<Vec<License>> {
        self.license_repo.list_by_application(application_id).await
    }

    pub async fn list_by_customer(&self, customer_id: Uuid) -> Result<Vec<License>> {
        self.license_repo.list_by_customer(customer_id).await
    }
}

fn validate_entitlement_value(
    entitlement_type: EntitlementType,
    granted: bool,
    value: Option<String>,
) -> Result<Option<String>> {
    let value = value.map(|item| item.trim().to_owned());
    match (entitlement_type, granted, value) {
        (EntitlementType::Boolean, _, None) | (EntitlementType::Tier, false, None) => Ok(None),
        (EntitlementType::Boolean, _, Some(_)) => Err(AppError::validation(
            "Boolean entitlements cannot have a tier value",
        )),
        (EntitlementType::Tier, true, Some(value)) if !value.is_empty() => Ok(Some(value)),
        (EntitlementType::Tier, true, _) => Err(AppError::validation(
            "A value is required for a granted tier entitlement",
        )),
        (EntitlementType::Tier, false, Some(_)) => Err(AppError::validation(
            "A denied tier entitlement cannot have a value",
        )),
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

    use super::{resolve_valid_until, validate_entitlement_value};
    use crate::domain::entitlements::EntitlementType;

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

    #[test]
    fn license_tier_values_are_trimmed_and_required_when_granted() {
        assert_eq!(
            validate_entitlement_value(EntitlementType::Tier, true, Some(" pro ".to_owned()))
                .unwrap(),
            Some("pro".to_owned())
        );
        assert!(
            validate_entitlement_value(EntitlementType::Tier, true, Some("  ".to_owned())).is_err()
        );
        assert!(
            validate_entitlement_value(EntitlementType::Tier, false, Some("pro".to_owned()))
                .is_err()
        );
    }
}
