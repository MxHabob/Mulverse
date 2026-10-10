use chrono::Utc;
use serde::{Deserialize, Serialize};
use std::sync::Arc;
use uuid::Uuid;

use crate::domain::activations::{Activation, ActivationRepository, ActivationStatus};
use crate::domain::audit::{AuditEvent, AuditRepository};
use crate::domain::catalog::CatalogRepository;
use crate::domain::licenses::{License, LicenseRepository, LicenseStatus};
use crate::domain::product_keys::{ProductKey, ProductKeyRepository, ProductKeyStatus};
use crate::domain::signing::{
    EntitlementGrant, EntitlementPayload, LimitGrant, SignedEntitlement, SigningService,
};
use crate::error::{AppError, Result};

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct ActivateRequest {
    /// Product key string (e.g. "ORBIS-XXXXX-XXXXX-XXXXX-XXXXX") OR direct license ID
    pub product_key: Option<String>,
    pub license_id: Option<Uuid>,
    pub organization_id: Uuid,
    /// Unique application installation ID generated on the client machine
    pub installation_id: String,
    pub platform: String,
    pub app_version: Option<String>,
    pub machine_label: Option<String>,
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
    product_key_repo: Arc<dyn ProductKeyRepository>,
    catalog_repo: Arc<dyn CatalogRepository>,
    signing_service: Arc<dyn SigningService>,
    audit_repo: Arc<dyn AuditRepository>,
}

impl ActivationService {
    pub fn new(
        activation_repo: Arc<dyn ActivationRepository>,
        license_repo: Arc<dyn LicenseRepository>,
        product_key_repo: Arc<dyn ProductKeyRepository>,
        catalog_repo: Arc<dyn CatalogRepository>,
        signing_service: Arc<dyn SigningService>,
        audit_repo: Arc<dyn AuditRepository>,
    ) -> Self {
        Self {
            activation_repo,
            license_repo,
            product_key_repo,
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
                    .ok_or_else(|| AppError::not_found("ProductPlan", plan_id.to_string()))?;
                if plan.product_id != license.product_id
                    || license
                        .edition_id
                        .is_some_and(|edition_id| edition_id != plan.edition_id)
                {
                    return Err(AppError::validation(
                        "License plan and edition do not belong to the license product",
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
                    .ok_or_else(|| AppError::not_found("ProductEdition", edition_id.to_string()))?;
                if edition.product_id != license.product_id {
                    return Err(AppError::validation(
                        "License edition does not belong to the license product",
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

        let mut matched_key: Option<ProductKey> = None;
        let license: License;

        if let Some(key_str) = &req.product_key {
            let normalized =
                crate::application::product_keys::ProductKeyService::normalize_key(key_str);
            let hash = crate::application::product_keys::ProductKeyService::hash_key(&normalized);

            let key = self
                .product_key_repo
                .find_by_hash(&hash)
                .await?
                .ok_or_else(|| AppError::not_found("ProductKey", "Key not recognized"))?;

            if key.status == ProductKeyStatus::Revoked {
                return Err(AppError::forbidden(format!(
                    "Product key has been revoked: {}",
                    key.revocation_reason
                        .as_deref()
                        .unwrap_or("No reason provided")
                )));
            }

            if key.status == ProductKeyStatus::Expired {
                return Err(AppError::forbidden("Product key has expired"));
            }
            if !key.status.can_activate() {
                return Err(AppError::forbidden("Product key is no longer usable"));
            }

            if key.status != ProductKeyStatus::Activated
                && let Some(expires_at) = key.expires_at
            {
                if Utc::now() > expires_at {
                    return Err(AppError::forbidden("Product key has expired"));
                }
            }

            let organization_id = key.issued_to_organization_id.ok_or_else(|| {
                AppError::conflict(
                    "This product key is not assigned to an organization. Assign it before activation.",
                )
            })?;
            let assigned_license = self
                .license_repo
                .find_by_product_key_id(key.id)
                .await?
                .ok_or_else(|| {
                    AppError::conflict(
                        "No license is assigned to this product key. Issue a license and explicitly select this key.",
                    )
                })?;

            if assigned_license.product_id != key.product_id
                || assigned_license.organization_id != organization_id
            {
                return Err(AppError::conflict(
                    "The license assigned to this product key does not match its product or organization.",
                ));
            }

            license = assigned_license;
            matched_key = Some(key);
        } else if let Some(lic_id) = req.license_id {
            license = self
                .license_repo
                .find_by_id(lic_id)
                .await?
                .ok_or_else(|| AppError::not_found("License", lic_id.to_string()))?;
        } else {
            return Err(AppError::validation(
                "Either product_key or license_id must be provided",
            ));
        }

        if license.organization_id != req.organization_id {
            return Err(AppError::forbidden(
                "The license is not assigned to the active organization",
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
                    product_id: license.product_id,
                    organization_id: license.organization_id,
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
                if let Some(mut key) = matched_key.clone() {
                    if key.status == ProductKeyStatus::Generated
                        || key.status == ProductKeyStatus::Issued
                    {
                        key.status = ProductKeyStatus::Activated;
                        key.activated_at = Some(now);
                        let _ = self.product_key_repo.update(&key).await;
                    }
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
            product_key: matched_key
                .map(|k| k.key_prefix)
                .unwrap_or_else(|| "DIRECT".to_string()),
            product_id: license.product_id.to_string(),
            organization_id: license.organization_id.to_string(),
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
        .with_product(license.product_id)
        .with_organization(license.organization_id)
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
        .with_product(activation.product_id)
        .with_organization(activation.organization_id)
        .with_details(format!(
            "Deactivated installation {} for license {}",
            activation.installation_id, req.license_id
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
            product_key: "REFRESH".to_string(),
            product_id: license.product_id.to_string(),
            organization_id: license.organization_id.to_string(),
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
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::application::product_keys::ProductKeyService;
    use crate::domain::activations::{Activation, ActivationRepository};
    use crate::domain::audit::AuditRepository;
    use crate::domain::catalog::{CatalogRepository, ProductEdition, ProductPlan};
    use crate::domain::licenses::{License, LicenseRepository, LicenseStatus, RenewalState};
    use crate::domain::product_keys::{ProductKey, ProductKeyRepository, ProductKeyStatus};
    use crate::domain::signing::{EntitlementPayload, SignedEntitlement, SigningService};
    use async_trait::async_trait;
    use std::sync::{Arc, Mutex};

    #[derive(Clone, Default)]
    struct StubCatalogRepo;

    #[async_trait]
    impl CatalogRepository for StubCatalogRepo {
        async fn create_edition(&self, _: &ProductEdition) -> crate::error::Result<()> {
            Ok(())
        }

        async fn find_edition_by_id(
            &self,
            _: Uuid,
        ) -> crate::error::Result<Option<ProductEdition>> {
            Ok(None)
        }

        async fn list_editions_by_product(
            &self,
            _: Uuid,
        ) -> crate::error::Result<Vec<ProductEdition>> {
            Ok(vec![])
        }

        async fn update_edition(&self, _: &ProductEdition) -> crate::error::Result<()> {
            Ok(())
        }

        async fn delete_edition(&self, _: Uuid) -> crate::error::Result<()> {
            Ok(())
        }

        async fn create_plan(&self, _: &ProductPlan) -> crate::error::Result<()> {
            Ok(())
        }

        async fn find_plan_by_id(&self, _: Uuid) -> crate::error::Result<Option<ProductPlan>> {
            Ok(None)
        }

        async fn list_plans_by_edition(&self, _: Uuid) -> crate::error::Result<Vec<ProductPlan>> {
            Ok(vec![])
        }

        async fn list_plans_by_product(&self, _: Uuid) -> crate::error::Result<Vec<ProductPlan>> {
            Ok(vec![])
        }

        async fn update_plan(&self, _: &ProductPlan) -> crate::error::Result<()> {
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

        async fn list_by_product(
            &self,
            _product_id: Uuid,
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

        async fn find_by_product_key_id(
            &self,
            product_key_id: Uuid,
        ) -> crate::error::Result<Option<License>> {
            Ok(self
                .licenses
                .lock()
                .unwrap()
                .iter()
                .find(|license| license.product_key_id == Some(product_key_id))
                .cloned())
        }

        async fn list_by_product(&self, product_id: Uuid) -> crate::error::Result<Vec<License>> {
            Ok(self
                .licenses
                .lock()
                .unwrap()
                .iter()
                .cloned()
                .filter(|license| license.product_id == product_id)
                .collect())
        }

        async fn list_by_organization(
            &self,
            organization_id: Uuid,
        ) -> crate::error::Result<Vec<License>> {
            Ok(self
                .licenses
                .lock()
                .unwrap()
                .iter()
                .cloned()
                .filter(|license| license.organization_id == organization_id)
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
    struct StubProductKeyRepo {
        key: ProductKey,
    }

    #[async_trait]
    impl ProductKeyRepository for StubProductKeyRepo {
        async fn create(&self, _key: &ProductKey) -> crate::error::Result<()> {
            Ok(())
        }

        async fn find_by_id(&self, id: Uuid) -> crate::error::Result<Option<ProductKey>> {
            Ok((self.key.id == id).then_some(self.key.clone()))
        }

        async fn find_by_hash(&self, key_hash: &str) -> crate::error::Result<Option<ProductKey>> {
            Ok((self.key.key_hash == key_hash).then_some(self.key.clone()))
        }

        async fn list_by_product(&self, product_id: Uuid) -> crate::error::Result<Vec<ProductKey>> {
            Ok((self.key.product_id == product_id)
                .then_some(vec![self.key.clone()])
                .unwrap_or_default())
        }

        async fn list_by_organization(
            &self,
            organization_id: Uuid,
        ) -> crate::error::Result<Vec<ProductKey>> {
            Ok(
                (self.key.issued_to_organization_id == Some(organization_id))
                    .then_some(vec![self.key.clone()])
                    .unwrap_or_default(),
            )
        }

        async fn update(&self, key: &ProductKey) -> crate::error::Result<()> {
            let mut repo = self.clone();
            repo.key = key.clone();
            Ok(())
        }

        async fn bind_unassigned_to_organization(
            &self,
            key_id: Uuid,
            organization_id: Uuid,
        ) -> crate::error::Result<bool> {
            Ok(self.key.id == key_id
                && self.key.status == ProductKeyStatus::Issued
                && self.key.issued_to_organization_id.is_none()
                && organization_id != Uuid::nil())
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

        async fn list_by_product(
            &self,
            _product_id: Uuid,
            _limit: i64,
            _offset: i64,
        ) -> crate::error::Result<Vec<crate::domain::audit::AuditEvent>> {
            Ok(vec![])
        }

        async fn list_by_organization(
            &self,
            _organization_id: Uuid,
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
    async fn activate_requires_license_to_be_explicitly_linked_to_product_key() {
        let product_id = Uuid::new_v4();
        let organization_id = Uuid::new_v4();
        let license_id = Uuid::new_v4();
        let now = Utc::now();
        let raw_key = "ORBIS-ABCD-EFGH-IJKL-MNOP";
        let key = ProductKey {
            id: Uuid::new_v4(),
            product_id,
            edition_id: None,
            plan_id: None,
            key_hash: ProductKeyService::hash_key(&ProductKeyService::normalize_key(raw_key)),
            key_prefix: "ORBIS-ABCD".to_string(),
            status: ProductKeyStatus::Issued,
            issued_to_organization_id: Some(organization_id),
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
            product_id,
            organization_id,
            product_organization_id: Uuid::new_v4(),
            edition_id: None,
            plan_id: None,
            product_key_id: None,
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
            Arc::new(StubProductKeyRepo { key: key.clone() }),
            Arc::new(StubCatalogRepo),
            Arc::new(StubSigningService),
            Arc::new(StubAuditRepo),
        );

        let request = ActivateRequest {
            product_key: Some(raw_key.to_string()),
            license_id: None,
            organization_id,
            installation_id: "install-123".to_string(),
            platform: "windows".to_string(),
            app_version: None,
            machine_label: None,
        };

        let result = service.activate(request).await;
        assert!(
            matches!(result, Err(crate::error::AppError::Conflict { .. })),
            "an unlinked license must not be selected by matching its organization/product: {:?}",
            result
        );

        let unchanged = repo.find_by_id(license_id).await.unwrap().unwrap();
        assert_eq!(unchanged.product_key_id, None);

        let mut explicitly_linked = unchanged;
        explicitly_linked.product_key_id = Some(key.id);
        repo.update(&explicitly_linked).await.unwrap();

        let mismatched_organization = service
            .activate(ActivateRequest {
                product_key: Some(raw_key.to_string()),
                license_id: None,
                organization_id: Uuid::new_v4(),
                installation_id: "wrong-organization-install".to_string(),
                platform: "windows".to_string(),
                app_version: None,
                machine_label: None,
            })
            .await;
        assert!(
            matches!(
                mismatched_organization,
                Err(crate::error::AppError::Forbidden { .. })
            ),
            "activation must reject a license for a different active organization"
        );

        let result = service
            .activate(ActivateRequest {
                product_key: Some(raw_key.to_string()),
                license_id: None,
                organization_id,
                installation_id: "install-123".to_string(),
                platform: "windows".to_string(),
                app_version: None,
                machine_label: None,
            })
            .await;
        assert!(
            result.is_ok(),
            "a license explicitly linked to the key should activate: {:?}",
            result
        );

        let updated = repo.find_by_id(license_id).await.unwrap().unwrap();
        assert_eq!(updated.product_key_id, Some(key.id));
    }
}
