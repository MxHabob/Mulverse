use chrono::Utc;
use serde::{Deserialize, Serialize};
use std::sync::Arc;
use uuid::Uuid;

use crate::domain::activations::{Activation, ActivationRepository, ActivationStatus};
use crate::domain::audit::{AuditEvent, AuditRepository};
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
    signing_service: Arc<dyn SigningService>,
    audit_repo: Arc<dyn AuditRepository>,
}

impl ActivationService {
    pub fn new(
        activation_repo: Arc<dyn ActivationRepository>,
        license_repo: Arc<dyn LicenseRepository>,
        product_key_repo: Arc<dyn ProductKeyRepository>,
        signing_service: Arc<dyn SigningService>,
        audit_repo: Arc<dyn AuditRepository>,
    ) -> Self {
        Self {
            activation_repo,
            license_repo,
            product_key_repo,
            signing_service,
            audit_repo,
        }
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

            // Find license associated with this key or org
            let org_id = key.issued_to_organization_id.ok_or_else(|| {
                AppError::validation("Product key is not assigned to an organization")
            })?;

            let licenses = self.license_repo.list_by_organization(org_id).await?;
            let found_lic = licenses
                .into_iter()
                .find(|license| {
                    license.product_id == key.product_id
                        && license.organization_id == org_id
                        && license.product_key_id == Some(key.id)
                })
                .ok_or_else(|| {
                    AppError::not_found("License", "No license is assigned to this product key")
                })?;

            license = found_lic;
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

        let now = Utc::now();
        validate_license_window(&license, now)?;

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
                    if let Some(max_activations) = license.max_activations {
                        let active_count = self
                            .license_repo
                            .count_active_activations(license.id)
                            .await?;
                        if active_count >= max_activations {
                            return Err(AppError::conflict(format!(
                                "License maximum activation limit reached ({}/{})",
                                active_count, max_activations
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
                // Check activation seat limit
                if let Some(max_acts) = license.max_activations {
                    let current_acts = self
                        .license_repo
                        .count_active_activations(license.id)
                        .await?;
                    if current_acts >= max_acts {
                        return Err(AppError::conflict(format!(
                            "License maximum activation limit reached ({}/{})",
                            current_acts, max_acts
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
            product_key: matched_key
                .map(|k| k.key_prefix)
                .unwrap_or_else(|| "DIRECT".to_string()),
            product_id: license.product_id.to_string(),
            organization_id: license.organization_id.to_string(),
            edition_key: None,
            plan_key: None,
            entitlements,
            limits,
            activation_id: activation.id.to_string(),
            installation_id: activation.installation_id.clone(),
            issued_at: now.to_rfc3339(),
            valid_from: license.valid_from.to_rfc3339(),
            valid_until: license.valid_until.map(|v| v.to_rfc3339()),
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
            edition_key: None,
            plan_key: None,
            entitlements,
            limits,
            activation_id: activation.id.to_string(),
            installation_id: activation.installation_id.clone(),
            issued_at: now.to_rfc3339(),
            valid_from: license.valid_from.to_rfc3339(),
            valid_until: license.valid_until.map(|v| v.to_rfc3339()),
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
