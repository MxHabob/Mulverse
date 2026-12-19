use chrono::Utc;
use serde::{Deserialize, Serialize};
use std::sync::Arc;
use uuid::Uuid;

use crate::domain::activations::{Activation, ActivationRepository, ActivationStatus};
use crate::domain::application_keys::{ApplicationKeyRepository, ApplicationKeyStatus};
use crate::domain::audit::{AuditEvent, AuditRepository};
use crate::domain::catalog::CatalogRepository;
use crate::domain::customers::CustomerProfile;
use crate::domain::licenses::{License, LicenseRepository, LicenseStatus};
use crate::domain::signing::{
    EntitlementGrant, EntitlementPayload, LimitGrant, SignedEntitlement, SigningService,
};
use crate::error::{AppError, Result};

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct ActivateRequest {
    /// Application key string (e.g. "ORBIS-XXXXX-XXXXX-XXXXX-XXXXX")
    pub application_key: String,
    pub customer_id: Uuid,
    /// Unique application installation ID generated on the client machine
    pub installation_id: String,
    pub platform: String,
    pub app_version: Option<String>,
    pub machine_label: Option<String>,
    #[serde(default)]
    pub organization_profile: Option<CustomerProfile>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct DeactivateRequest {
    pub license_id: Uuid,
    pub installation_id: String,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct VerifyOrRefreshRequest {
    pub license_id: Uuid,
    pub installation_id: String,
    pub app_version: Option<String>,
    #[serde(default)]
    pub organization_profile: Option<CustomerProfile>,
}

#[derive(Debug, Serialize, utoipa::ToSchema)]
pub struct ActivationResponse {
    pub activation: Activation,
    pub signed_entitlement: SignedEntitlement,
}

fn validate_license_window(license: &License, now: chrono::DateTime<Utc>) -> Result<()> {
    if license.status != LicenseStatus::Active {
        return Err(AppError::forbidden(format!(
            "License is not active (status: {:?})",
            license.status
        )));
    }
    if license
        .valid_until
        .is_some_and(|valid_until| now >= valid_until)
    {
        return Err(AppError::forbidden("License has expired"));
    }
    if now < license.valid_from {
        return Err(AppError::forbidden("License is not yet valid"));
    }
    Ok(())
}

pub struct ActivationService {
    activation_repo: Arc<dyn ActivationRepository>,
    license_repo: Arc<dyn LicenseRepository>,
    application_key_repo: Arc<dyn ApplicationKeyRepository>,
    catalog_repo: Arc<dyn CatalogRepository>,
    signing_service: Arc<dyn SigningService>,
    audit_repo: Arc<dyn AuditRepository>,
}

impl ActivationService {
    pub fn new(
        activation_repo: Arc<dyn ActivationRepository>,
        license_repo: Arc<dyn LicenseRepository>,
        application_key_repo: Arc<dyn ApplicationKeyRepository>,
        catalog_repo: Arc<dyn CatalogRepository>,
        signing_service: Arc<dyn SigningService>,
        audit_repo: Arc<dyn AuditRepository>,
    ) -> Self {
        Self {
            activation_repo,
            license_repo,
            application_key_repo,
            catalog_repo,
            signing_service,
            audit_repo,
        }
    }

    async fn license_catalog_labels(
        &self,
        license: &License,
    ) -> Result<(Option<String>, Option<String>, Option<String>)> {
        let plan = match license.plan_id {
            Some(plan_id) => {
                let plan = self
                    .catalog_repo
                    .find_plan_by_id(plan_id)
                    .await?
                    .ok_or_else(|| AppError::not_found("ApplicationPlan", plan_id.to_string()))?;
                if plan.application_id != license.application_id
                    || license
                        .edition_id
                        .is_some_and(|edition_id| edition_id != plan.edition_id)
                {
                    return Err(AppError::validation(
                        "License plan and edition do not belong to the license application",
                    ));
                }
                Some(plan)
            }
            None => None,
        };
        let edition_id = plan
            .as_ref()
            .map(|plan| plan.edition_id)
            .or(license.edition_id);
        let edition_key = match edition_id {
            Some(edition_id) => {
                let edition = self
                    .catalog_repo
                    .find_edition_by_id(edition_id)
                    .await?
                    .ok_or_else(|| {
                        AppError::not_found("ApplicationEdition", edition_id.to_string())
                    })?;
                if edition.application_id != license.application_id {
                    return Err(AppError::validation(
                        "License edition does not belong to the license application",
                    ));
                }
                Some(edition.stable_key)
            }
            None => None,
        };
        Ok((
            edition_key,
            plan.as_ref().map(|plan| plan.stable_key.clone()),
            plan.map(|plan| plan.name),
        ))
    }

    pub async fn activate(&self, req: ActivateRequest) -> Result<ActivationResponse> {
        let installation_id = req.installation_id.trim().to_string();
        if installation_id.is_empty() {
            return Err(AppError::validation("installation_id cannot be empty"));
        }

        let normalized = crate::application::application_keys::ApplicationKeyService::normalize_key(
            &req.application_key,
        );
        let hash =
            crate::application::application_keys::ApplicationKeyService::hash_key(&normalized);

        let mut matched_key = self
            .application_key_repo
            .find_by_hash(&hash)
            .await?
            .ok_or_else(|| AppError::not_found("ApplicationKey", "Key not recognized"))?;

        if matched_key.status == ApplicationKeyStatus::Revoked {
            return Err(AppError::forbidden(format!(
                "Application key has been revoked: {}",
                matched_key
                    .revocation_reason
                    .as_deref()
                    .unwrap_or("No reason provided")
            )));
        }
        if matched_key.status == ApplicationKeyStatus::Expired {
            return Err(AppError::forbidden("Application key has expired"));
        }
        if !matched_key.status.can_activate() {
            return Err(AppError::forbidden("Application key is no longer usable"));
        }
        if matched_key.status != ApplicationKeyStatus::Activated
            && matched_key
                .expires_at
                .is_some_and(|expires_at| Utc::now() > expires_at)
        {
            return Err(AppError::forbidden("Application key has expired"));
        }

        let customer_id = matched_key.issued_to_customer_id.ok_or_else(|| {
            AppError::conflict(
                "This application key is not assigned to an customer. Claim it or assign it before activation.",
            )
        })?;
        let license = self
            .license_repo
            .find_by_application_key_id(matched_key.id)
            .await?
            .ok_or_else(|| {
                AppError::conflict(
                    "No license is assigned to this application key. Issue a license before activation.",
                )
            })?;

        if license.application_id != matched_key.application_id
            || license.customer_id != customer_id
        {
            return Err(AppError::conflict(
                "The license assigned to this application key does not match its application or customer.",
            ));
        }

        if license.customer_id != req.customer_id {
            return Err(AppError::forbidden(
                "The license is not assigned to the active customer",
            ));
        }

        let now = Utc::now();
        validate_license_window(&license, now)?;
        let (edition_key, plan_key, plan_name) = self.license_catalog_labels(&license).await?;
        let raw_limits = self.license_repo.list_limits(license.id).await?;
        let max_devices = raw_limits
            .iter()
            .find(|limit| limit.limit_key == "devices.max")
            .and_then(|limit| limit.max_value);

        // Check if this installation is already activated for this license
        let existing_activation = self
            .activation_repo
            .find_by_installation(license.id, &installation_id)
            .await?;

        let activation = match existing_activation {
            Some(mut act) => {
                if act.status == ActivationStatus::Revoked {
                    return Err(AppError::forbidden("Activation has been revoked"));
                }
                if act.status == ActivationStatus::Deactivated {
                    if let Some(max_devices) = max_devices {
                        let active_count = self
                            .license_repo
                            .count_active_activations(license.id)
                            .await?;
                        if i64::from(active_count) >= max_devices {
                            return Err(AppError::conflict(format!(
                                "License device limit reached ({}/{})",
                                active_count, max_devices
                            )));
                        }
                    }
                }
                act.status = ActivationStatus::Active;
                act.last_seen_at = Some(now);
                if req.app_version.is_some() {
                    act.app_version = req.app_version.clone();
                }
                if req.machine_label.is_some() {
                    act.machine_label = req.machine_label.clone();
                }
                act.updated_at = now;
                self.activation_repo.update(&act).await?;
                act
            }
            None => {
                if let Some(max_devices) = max_devices {
                    let current_acts = self
                        .license_repo
                        .count_active_activations(license.id)
                        .await?;
                    if i64::from(current_acts) >= max_devices {
                        return Err(AppError::conflict(format!(
                            "License device limit reached ({}/{})",
                            current_acts, max_devices
                        )));
                    }
                }

                let new_act = Activation {
                    id: Uuid::new_v4(),
                    license_id: license.id,
                    application_id: license.application_id,
                    customer_id: license.customer_id,
                    installation_id: installation_id.clone(),
                    platform: req.platform,
                    app_version: req.app_version,
                    status: ActivationStatus::Active,
                    activated_at: now,
                    last_seen_at: Some(now),
                    deactivated_at: None,
                    revoked_at: None,
                    machine_label: req.machine_label,
                    created_at: now,
                    updated_at: now,
                };

                self.activation_repo.create(&new_act).await?;

                // If key was in Generated/Issued, mark activated
                if matches!(
                    matched_key.status,
                    ApplicationKeyStatus::Generated | ApplicationKeyStatus::Issued
                ) {
                    matched_key.status = ApplicationKeyStatus::Activated;
                    matched_key.activated_at = Some(now);
                    let _ = self.application_key_repo.update(&matched_key).await;
                }

                new_act
            }
        };

        // Fetch license entitlements and limits
        let raw_entitlements = self.license_repo.list_entitlements(license.id).await?;
        let entitlements = raw_entitlements
            .into_iter()
            .map(|e| EntitlementGrant {
                key: e.entitlement_key,
                granted: e.granted,
                value: e.value,
            })
            .collect();

        let limits = raw_limits
            .into_iter()
            .map(|l| LimitGrant {
                key: l.limit_key,
                max_value: l.max_value,
            })
            .collect();

        let payload = EntitlementPayload {
            license_id: license.id.to_string(),
            application_key: matched_key.key_prefix,
            application_id: license.application_id.to_string(),
            customer_id: license.customer_id.to_string(),
            edition_key,
            plan_key,
            plan_name,
            entitlements,
            limits,
            activation_id: activation.id.to_string(),
            installation_id: activation.installation_id.clone(),
            issued_at: now,
            valid_from: license.valid_from,
            valid_until: license.valid_until,
            offline_allowed: license.offline_allowed,
            offline_grace_period_days: license.offline_grace_period_days,
            verification_interval_hours: license.verification_interval_hours,
        };

        let signed_entitlement = self.signing_service.sign_entitlement(payload).await?;

        let audit = AuditEvent::new(
            "LICENSE_ACTIVATED",
            "Activation",
            activation.id.to_string(),
            "ACTIVATE",
        )
        .with_application(license.application_id)
        .with_customer(license.customer_id)
        .with_details(format!(
            "Activated installation {} for license {}",
            activation.installation_id, license.id
        ));
        let _ = self.audit_repo.create(&audit).await;

        Ok(ActivationResponse {
            activation,
            signed_entitlement,
        })
    }

    pub async fn deactivate(&self, req: DeactivateRequest) -> Result<Activation> {
        let mut activation = self
            .activation_repo
            .find_by_installation(req.license_id, &req.installation_id)
            .await?
            .ok_or_else(|| {
                AppError::not_found(
                    "Activation",
                    format!("{}:{}", req.license_id, req.installation_id),
                )
            })?;

        let now = Utc::now();
        activation.status = ActivationStatus::Deactivated;
        activation.deactivated_at = Some(now);
        activation.updated_at = now;

        self.activation_repo.update(&activation).await?;

        let audit = AuditEvent::new(
            "LICENSE_DEACTIVATED",
            "Activation",
            activation.id.to_string(),
            "DEACTIVATE",
        )
        .with_application(activation.application_id)
        .with_customer(activation.customer_id)
        .with_details(format!(
            "Deactivated installation {} for license {}",
            activation.installation_id, req.license_id
        ));
        let _ = self.audit_repo.create(&audit).await;

        Ok(activation)
    }

    pub async fn deactivate_by_id(&self, activation_id: Uuid) -> Result<Activation> {
        let mut activation = self
            .activation_repo
            .find_by_id(activation_id)
            .await?
            .ok_or_else(|| AppError::not_found("Activation", activation_id.to_string()))?;

        let now = Utc::now();
        activation.status = ActivationStatus::Deactivated;
        activation.deactivated_at = Some(now);
        activation.updated_at = now;

        self.activation_repo.update(&activation).await?;

        let audit = AuditEvent::new(
            "LICENSE_DEACTIVATED",
            "Activation",
            activation.id.to_string(),
            "DEACTIVATE",
        )
        .with_application(activation.application_id)
        .with_customer(activation.customer_id)
        .with_details(format!(
            "Admin deactivated activation {} for license {}",
            activation.id, activation.license_id
        ));
        let _ = self.audit_repo.create(&audit).await;

        Ok(activation)
    }

    pub async fn verify_or_refresh(
        &self,
        req: VerifyOrRefreshRequest,
    ) -> Result<ActivationResponse> {
        let mut activation = self
            .activation_repo
            .find_by_installation(req.license_id, &req.installation_id)
            .await?
            .ok_or_else(|| {
                AppError::not_found(
                    "Activation",
                    format!("{}:{}", req.license_id, req.installation_id),
                )
            })?;

        if activation.status != ActivationStatus::Active {
            return Err(AppError::forbidden("Activation is no longer active"));
        }

        let license = self
            .license_repo
            .find_by_id(req.license_id)
            .await?
            .ok_or_else(|| AppError::not_found("License", req.license_id.to_string()))?;

        let now = Utc::now();
        validate_license_window(&license, now)?;
        let (edition_key, plan_key, plan_name) = self.license_catalog_labels(&license).await?;
        activation.last_seen_at = Some(now);
        if req.app_version.is_some() {
            activation.app_version = req.app_version;
        }
        activation.updated_at = now;
        self.activation_repo.update(&activation).await?;

        let raw_entitlements = self.license_repo.list_entitlements(license.id).await?;
        let raw_limits = self.license_repo.list_limits(license.id).await?;

        let entitlements = raw_entitlements
            .into_iter()
            .map(|e| EntitlementGrant {
                key: e.entitlement_key,
                granted: e.granted,
                value: e.value,
            })
            .collect();

        let limits = raw_limits
            .into_iter()
            .map(|l| LimitGrant {
                key: l.limit_key,
                max_value: l.max_value,
            })
            .collect();

        let payload = EntitlementPayload {
            license_id: license.id.to_string(),
            application_key: "REFRESH".to_string(),
            application_id: license.application_id.to_string(),
            customer_id: license.customer_id.to_string(),
            edition_key,
            plan_key,
            plan_name,
            entitlements,
            limits,
            activation_id: activation.id.to_string(),
            installation_id: activation.installation_id.clone(),
            issued_at: now,
            valid_from: license.valid_from,
            valid_until: license.valid_until,
            offline_allowed: license.offline_allowed,
            offline_grace_period_days: license.offline_grace_period_days,
            verification_interval_hours: license.verification_interval_hours,
        };

        let signed_entitlement = self.signing_service.sign_entitlement(payload).await?;

        Ok(ActivationResponse {
            activation,
            signed_entitlement,
        })
    }

    pub async fn list_by_license(&self, license_id: Uuid) -> Result<Vec<Activation>> {
        self.activation_repo.list_by_license(license_id).await
    }

    pub async fn list_by_application(&self, application_id: Uuid) -> Result<Vec<Activation>> {
        self.activation_repo
            .list_by_application(application_id)
            .await
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::application::application_keys::ApplicationKeyService;
    use crate::domain::activations::{Activation, ActivationRepository};
    use crate::domain::application_keys::{
        ApplicationKey, ApplicationKeyRepository, ApplicationKeyStatus, ApplicationKeyType,
    };
    use crate::domain::audit::AuditRepository;
    use crate::domain::catalog::{ApplicationEdition, ApplicationPlan, CatalogRepository};
    use crate::domain::licenses::{License, LicenseRepository, LicenseStatus, RenewalState};
    use crate::domain::signing::{EntitlementPayload, SignedEntitlement, SigningService};
    use async_trait::async_trait;
    use std::sync::{Arc, Mutex};

    #[test]
    fn activation_request_requires_a_application_key() {
        let request = serde_json::from_value::<ActivateRequest>(serde_json::json!({
            "license_id": Uuid::new_v4(),
            "customer_id": Uuid::new_v4(),
            "installation_id": "install-123",
            "platform": "windows"
        }));
        assert!(request.is_err());
    }

    #[derive(Clone, Default)]
    struct StubCatalogRepo;

    #[async_trait]
    impl CatalogRepository for StubCatalogRepo {
        async fn create_edition(&self, _: &ApplicationEdition) -> crate::error::Result<()> {
            Ok(())
        }

        async fn find_edition_by_id(
            &self,
            _: Uuid,
        ) -> crate::error::Result<Option<ApplicationEdition>> {
            Ok(None)
        }

        async fn list_editions_by_application(
            &self,
            _: Uuid,
        ) -> crate::error::Result<Vec<ApplicationEdition>> {
            Ok(vec![])
        }

        async fn update_edition(&self, _: &ApplicationEdition) -> crate::error::Result<()> {
            Ok(())
        }

        async fn delete_edition(&self, _: Uuid) -> crate::error::Result<()> {
            Ok(())
        }

        async fn create_plan(&self, _: &ApplicationPlan) -> crate::error::Result<()> {
            Ok(())
        }

        async fn find_plan_by_id(&self, _: Uuid) -> crate::error::Result<Option<ApplicationPlan>> {
            Ok(None)
        }

        async fn list_plans_by_edition(
            &self,
            _: Uuid,
        ) -> crate::error::Result<Vec<ApplicationPlan>> {
            Ok(vec![])
        }

        async fn list_plans_by_application(
            &self,
            _: Uuid,
        ) -> crate::error::Result<Vec<ApplicationPlan>> {
            Ok(vec![])
        }

        async fn update_plan(&self, _: &ApplicationPlan) -> crate::error::Result<()> {
            Ok(())
        }

        async fn delete_plan(&self, _: Uuid) -> crate::error::Result<()> {
            Ok(())
        }
    }

    #[derive(Clone, Default)]
    struct StubActivationRepo {
        activations: Arc<Mutex<Vec<Activation>>>,
    }

    #[async_trait]
    impl ActivationRepository for StubActivationRepo {
        async fn create(&self, activation: &Activation) -> crate::error::Result<()> {
            self.activations.lock().unwrap().push(activation.clone());
            Ok(())
        }

        async fn find_by_id(&self, _id: Uuid) -> crate::error::Result<Option<Activation>> {
            Ok(self
                .activations
                .lock()
                .unwrap()
                .iter()
                .cloned()
                .find(|a| a.id == _id))
        }

        async fn find_by_installation(
            &self,
            _license_id: Uuid,
            _installation_id: &str,
        ) -> crate::error::Result<Option<Activation>> {
            Ok(None)
        }

        async fn list_by_license(
            &self,
            _license_id: Uuid,
        ) -> crate::error::Result<Vec<Activation>> {
            Ok(self.activations.lock().unwrap().clone())
        }

        async fn list_by_application(
            &self,
            _application_id: Uuid,
        ) -> crate::error::Result<Vec<Activation>> {
            Ok(vec![])
        }

        async fn update(&self, activation: &Activation) -> crate::error::Result<()> {
            let mut acts = self.activations.lock().unwrap();
            if let Some(existing) = acts.iter_mut().find(|a| a.id == activation.id) {
                *existing = activation.clone();
            }
            Ok(())
        }

        async fn count_active_by_license(&self, _license_id: Uuid) -> crate::error::Result<i32> {
            Ok(0)
        }
    }

    #[derive(Clone)]
    struct StubLicenseRepo {
        licenses: Arc<Mutex<Vec<License>>>,
    }

    #[async_trait]
    impl LicenseRepository for StubLicenseRepo {
        async fn create(&self, license: &License) -> crate::error::Result<()> {
            self.licenses.lock().unwrap().push(license.clone());
            Ok(())
        }

        async fn create_with_grants(
            &self,
            license: &License,
            _entitlements: &[crate::domain::licenses::LicenseEntitlement],
            _limits: &[crate::domain::licenses::LicenseLimit],
        ) -> crate::error::Result<()> {
            self.licenses.lock().unwrap().push(license.clone());
            Ok(())
        }

        async fn find_by_id(&self, id: Uuid) -> crate::error::Result<Option<License>> {
            Ok(self
                .licenses
                .lock()
                .unwrap()
                .iter()
                .cloned()
                .find(|license| license.id == id))
        }

        async fn find_by_application_key_id(
            &self,
            application_key_id: Uuid,
        ) -> crate::error::Result<Option<License>> {
            Ok(self
                .licenses
                .lock()
                .unwrap()
                .iter()
                .find(|license| license.application_key_id == Some(application_key_id))
                .cloned())
        }

        async fn list_by_application(
            &self,
            application_id: Uuid,
        ) -> crate::error::Result<Vec<License>> {
            Ok(self
                .licenses
                .lock()
                .unwrap()
                .iter()
                .cloned()
                .filter(|license| license.application_id == application_id)
                .collect())
        }

        async fn list_by_customer(&self, customer_id: Uuid) -> crate::error::Result<Vec<License>> {
            Ok(self
                .licenses
                .lock()
                .unwrap()
                .iter()
                .cloned()
                .filter(|license| license.customer_id == customer_id)
                .collect())
        }

        async fn update(&self, license: &License) -> crate::error::Result<()> {
            let mut licenses = self.licenses.lock().unwrap();
            if let Some(existing) = licenses.iter_mut().find(|l| l.id == license.id) {
                *existing = license.clone();
            }
            Ok(())
        }

        async fn update_with_grants(
            &self,
            license: &License,
            _entitlements: &[crate::domain::licenses::LicenseEntitlement],
            _limits: &[crate::domain::licenses::LicenseLimit],
        ) -> crate::error::Result<()> {
            self.update(license).await
        }

        async fn count_active_activations(&self, _license_id: Uuid) -> crate::error::Result<i32> {
            Ok(0)
        }

        async fn add_entitlement(
            &self,
            _ent: &crate::domain::licenses::LicenseEntitlement,
        ) -> crate::error::Result<()> {
            Ok(())
        }

        async fn list_entitlements(
            &self,
            _license_id: Uuid,
        ) -> crate::error::Result<Vec<crate::domain::licenses::LicenseEntitlement>> {
            Ok(vec![])
        }

        async fn add_limit(
            &self,
            _limit: &crate::domain::licenses::LicenseLimit,
        ) -> crate::error::Result<()> {
            Ok(())
        }

        async fn list_limits(
            &self,
            _license_id: Uuid,
        ) -> crate::error::Result<Vec<crate::domain::licenses::LicenseLimit>> {
            Ok(vec![])
        }
    }

    #[derive(Clone)]
    struct StubApplicationKeyRepo {
        key: ApplicationKey,
    }

    #[async_trait]
    impl ApplicationKeyRepository for StubApplicationKeyRepo {
        async fn create(&self, _key: &ApplicationKey) -> crate::error::Result<()> {
            Ok(())
        }

        async fn find_by_id(&self, id: Uuid) -> crate::error::Result<Option<ApplicationKey>> {
            Ok((self.key.id == id).then_some(self.key.clone()))
        }

        async fn find_by_hash(
            &self,
            key_hash: &str,
        ) -> crate::error::Result<Option<ApplicationKey>> {
            Ok((self.key.key_hash == key_hash).then_some(self.key.clone()))
        }

        async fn list_by_application(
            &self,
            application_id: Uuid,
        ) -> crate::error::Result<Vec<crate::domain::application_keys::ApplicationKeyView>>
        {
            Ok((self.key.application_id == application_id)
                .then_some(vec![
                    crate::domain::application_keys::ApplicationKeyView::from(self.key.clone()),
                ])
                .unwrap_or_default())
        }

        async fn list_by_customer(
            &self,
            customer_id: Uuid,
        ) -> crate::error::Result<Vec<ApplicationKey>> {
            Ok((self.key.issued_to_customer_id == Some(customer_id))
                .then_some(vec![self.key.clone()])
                .unwrap_or_default())
        }

        async fn update(&self, key: &ApplicationKey) -> crate::error::Result<()> {
            let mut repo = self.clone();
            repo.key = key.clone();
            Ok(())
        }

        async fn bind_unassigned_to_customer(
            &self,
            key_id: Uuid,
            customer_id: Uuid,
        ) -> crate::error::Result<bool> {
            Ok(self.key.id == key_id
                && self.key.status == ApplicationKeyStatus::Issued
                && self.key.issued_to_customer_id.is_none()
                && customer_id != Uuid::nil())
        }
    }

    #[derive(Clone, Default)]
    struct StubAuditRepo;

    #[async_trait]
    impl AuditRepository for StubAuditRepo {
        async fn create(
            &self,
            _event: &crate::domain::audit::AuditEvent,
        ) -> crate::error::Result<()> {
            Ok(())
        }

        async fn list_by_application(
            &self,
            _application_id: Uuid,
            _limit: i64,
            _offset: i64,
        ) -> crate::error::Result<Vec<crate::domain::audit::AuditEvent>> {
            Ok(vec![])
        }

        async fn list_by_customer(
            &self,
            _customer_id: Uuid,
            _limit: i64,
            _offset: i64,
        ) -> crate::error::Result<Vec<crate::domain::audit::AuditEvent>> {
            Ok(vec![])
        }

        async fn list_by_resource(
            &self,
            _resource_type: &str,
            _resource_id: &str,
            _limit: i64,
            _offset: i64,
        ) -> crate::error::Result<Vec<crate::domain::audit::AuditEvent>> {
            Ok(vec![])
        }

        async fn list_recent(
            &self,
            _limit: i64,
            _offset: i64,
        ) -> crate::error::Result<Vec<crate::domain::audit::AuditEvent>> {
            Ok(vec![])
        }
    }

    #[derive(Clone, Default)]
    struct StubSigningService;

    #[async_trait]
    impl SigningService for StubSigningService {
        async fn sign_entitlement(
            &self,
            _payload: EntitlementPayload,
        ) -> crate::error::Result<SignedEntitlement> {
            Ok(SignedEntitlement {
                v: 1,
                kid: "test".to_string(),
                alg: "test".to_string(),
                payload: _payload,
                sig: "sig".to_string(),
            })
        }

        async fn verify_entitlement(
            &self,
            _document: &SignedEntitlement,
        ) -> crate::error::Result<bool> {
            Ok(true)
        }

        async fn get_active_public_key(&self) -> crate::error::Result<(String, String)> {
            Ok(("pub".to_string(), "key".to_string()))
        }

        async fn rotate_key(&self) -> crate::error::Result<crate::domain::signing::SigningKey> {
            unimplemented!()
        }
    }

    #[tokio::test]
    async fn activate_requires_license_to_be_explicitly_linked_to_application_key() {
        let application_id = Uuid::new_v4();
        let customer_id = Uuid::new_v4();
        let license_id = Uuid::new_v4();
        let now = Utc::now();
        let raw_key = "ORBIS-ABCD-EFGH-IJKL-MNOP";
        let key = ApplicationKey {
            id: Uuid::new_v4(),
            application_id,
            key_type: ApplicationKeyType::CustomerBound,
            edition_id: None,
            plan_id: None,
            key_hash: ApplicationKeyService::hash_key(&ApplicationKeyService::normalize_key(
                raw_key,
            )),
            key_prefix: "ORBIS-ABCD".to_string(),
            status: ApplicationKeyStatus::Issued,
            issued_to_customer_id: Some(customer_id),
            generated_at: now,
            issued_at: Some(now),
            activated_at: None,
            license_validity_days: None,
            revoked_at: None,
            revoked_by: None,
            revocation_reason: None,
            expires_at: None,
            created_at: now,
        };

        let license = License {
            id: license_id,
            application_id,
            customer_id,
            customer_name: None,
            application_customer_id: Uuid::new_v4(),
            edition_id: None,
            plan_id: None,
            application_key_id: None,
            status: LicenseStatus::Active,
            issued_at: now,
            valid_from: now - chrono::Duration::days(1),
            valid_until: None,
            max_version: None,
            min_version: None,
            offline_allowed: true,
            offline_grace_period_days: Some(14),
            verification_interval_hours: Some(24),
            renewal_state: RenewalState::None,
            suspended_at: None,
            revoked_at: None,
            revoked_by: None,
            revocation_reason: None,
            created_at: now,
            updated_at: now,
        };

        let repo = StubLicenseRepo {
            licenses: Arc::new(Mutex::new(vec![license.clone()])),
        };
        let service = ActivationService::new(
            Arc::new(StubActivationRepo::default()),
            Arc::new(repo.clone()),
            Arc::new(StubApplicationKeyRepo { key: key.clone() }),
            Arc::new(StubCatalogRepo),
            Arc::new(StubSigningService),
            Arc::new(StubAuditRepo),
        );

        let request = ActivateRequest {
            application_key: raw_key.to_string(),
            customer_id,
            installation_id: "install-123".to_string(),
            platform: "windows".to_string(),
            app_version: None,
            machine_label: None,
            organization_profile: None,
        };

        let result = service.activate(request).await;
        assert!(
            matches!(result, Err(crate::error::AppError::Conflict { .. })),
            "an unlinked license must not be selected by matching its customer/application: {:?}",
            result
        );

        let unchanged = repo.find_by_id(license_id).await.unwrap().unwrap();
        assert_eq!(unchanged.application_key_id, None);

        let mut explicitly_linked = unchanged;
        explicitly_linked.application_key_id = Some(key.id);
        repo.update(&explicitly_linked).await.unwrap();

        let mismatched_customer = service
            .activate(ActivateRequest {
                application_key: raw_key.to_string(),
                customer_id: Uuid::new_v4(),
                installation_id: "wrong-customer-install".to_string(),
                platform: "windows".to_string(),
                app_version: None,
                machine_label: None,
                organization_profile: None,
            })
            .await;
        assert!(
            matches!(
                mismatched_customer,
                Err(crate::error::AppError::Forbidden { .. })
            ),
            "activation must reject a license for a different active customer"
        );

        let result = service
            .activate(ActivateRequest {
                application_key: raw_key.to_string(),
                customer_id,
                installation_id: "install-123".to_string(),
                platform: "windows".to_string(),
                app_version: None,
                machine_label: None,
                organization_profile: None,
            })
            .await;
        assert!(
            result.is_ok(),
            "a license explicitly linked to the key should activate: {:?}",
            result
        );

        let updated = repo.find_by_id(license_id).await.unwrap().unwrap();
        assert_eq!(updated.application_key_id, Some(key.id));
    }
}
