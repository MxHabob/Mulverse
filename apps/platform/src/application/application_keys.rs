use chrono::{Duration, Utc};
use rand::Rng;
use serde::{Deserialize, Serialize};
use std::sync::Arc;
use uuid::Uuid;

use crate::domain::application_keys::{
    ApplicationKey, ApplicationKeyRepository, ApplicationKeyStatus, ApplicationKeyType,
    ApplicationKeyView,
};
use crate::domain::applications::ApplicationRepository;
use crate::domain::audit::{AuditEvent, AuditRepository};
use crate::domain::catalog::CatalogRepository;
use crate::domain::customers::CustomerProfile;
use crate::domain::customers::{CustomerRepository, CustomerStatus};
use crate::error::{AppError, Result};

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct GenerateKeyRequest {
    pub edition_id: Option<Uuid>,
    pub plan_id: Option<Uuid>,
    pub issued_to_customer_id: Option<Uuid>,
    pub validity_days: Option<i64>,
    pub license_validity_days: Option<i64>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct GenerateKeysBatchRequest {
    pub edition_id: Option<Uuid>,
    pub plan_id: Option<Uuid>,
    pub issued_to_customer_id: Option<Uuid>,
    pub validity_days: Option<i64>,
    pub license_validity_days: Option<i64>,
    pub quantity: u32,
}

#[derive(Debug, Serialize, utoipa::ToSchema)]
pub struct GeneratedKeyResponse {
    pub application_key: ApplicationKeyView,
    /// The raw key string is returned ONLY ONCE upon creation and never stored.
    pub raw_key: String,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct RevokeKeyRequest {
    pub reason: String,
    pub revoked_by: Option<String>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct UpdateApplicationKeyRequest {
    pub issued_to_customer_id: Option<Uuid>,
    pub expires_at: Option<chrono::DateTime<Utc>>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct ClaimApplicationKeyRequest {
    pub application_key: String,
    pub customer_id: Uuid,
    pub customer_name: String,
    pub customer_slug: String,
    pub customer_profile: CustomerProfile,
}

#[derive(Debug, Serialize, utoipa::ToSchema)]
pub struct ClaimApplicationKeyResponse {
    pub customer_id: Uuid,
    pub license_id: Uuid,
    pub valid_until: Option<chrono::DateTime<Utc>>,
}

pub struct ApplicationKeyService {
    application_key_repo: Arc<dyn ApplicationKeyRepository>,
    application_repo: Arc<dyn ApplicationRepository>,
    customer_repo: Arc<dyn CustomerRepository>,
    customer_service: Arc<crate::application::customers::CustomerService>,
    catalog_repo: Arc<dyn CatalogRepository>,
    audit_repo: Arc<dyn AuditRepository>,
    license_service: Arc<crate::application::licenses::LicenseService>,
}

impl ApplicationKeyService {
    fn expiration_after_days(
        now: chrono::DateTime<Utc>,
        days: Option<i64>,
        label: &str,
    ) -> Result<Option<chrono::DateTime<Utc>>> {
        let Some(days) = days else {
            return Ok(None);
        };
        let duration = Duration::try_days(days)
            .filter(|_| days > 0)
            .ok_or_else(|| {
                AppError::validation(format!(
                    "{label} validity must be greater than zero and within the supported range"
                ))
            })?;
        now.checked_add_signed(duration).map(Some).ok_or_else(|| {
            AppError::validation(format!("{label} expiration is outside the supported range"))
        })
    }

    pub fn new(
        application_key_repo: Arc<dyn ApplicationKeyRepository>,
        application_repo: Arc<dyn ApplicationRepository>,
        customer_repo: Arc<dyn CustomerRepository>,
        customer_service: Arc<crate::application::customers::CustomerService>,
        catalog_repo: Arc<dyn CatalogRepository>,
        audit_repo: Arc<dyn AuditRepository>,
        license_service: Arc<crate::application::licenses::LicenseService>,
    ) -> Self {
        Self {
            application_key_repo,
            application_repo,
            customer_repo,
            customer_service,
            catalog_repo,
            audit_repo,
            license_service,
        }
    }

    /// Generate a cryptographically secure random application key string.
    /// Format: `<PRODUCT_KEY>-XXXXX-XXXXX-XXXXX-XXXXX`
    fn generate_raw_key(application_prefix: &str) -> String {
        const CHARSET: &[u8] = b"23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // Crockford Base32-like (no 0, 1, I, O)
        let mut rng = rand::thread_rng();

        let mut groups = Vec::with_capacity(4);
        for _ in 0..4 {
            let chunk: String = (0..5)
                .map(|_| {
                    let idx = rng.gen_range(0..CHARSET.len());
                    CHARSET[idx] as char
                })
                .collect();
            groups.push(chunk);
        }

        format!("{}-{}", application_prefix.to_uppercase(), groups.join("-"))
    }

    /// Normalize a raw key string for hashing/lookup (strip whitespace and uppercase).
    pub fn normalize_key(raw: &str) -> String {
        raw.trim().to_uppercase()
    }

    /// Compute BLAKE3 hash of a normalized key.
    pub fn hash_key(normalized: &str) -> String {
        blake3::hash(normalized.as_bytes()).to_hex().to_string()
    }

    pub async fn generate_key(
        &self,
        application_id: Uuid,
        req: GenerateKeyRequest,
    ) -> Result<GeneratedKeyResponse> {
        let application = self
            .application_repo
            .find_by_id(application_id)
            .await?
            .ok_or_else(|| AppError::not_found("Application", application_id.to_string()))?;

        let edition_id = match req.plan_id {
            Some(plan_id) => {
                let plan = self
                    .catalog_repo
                    .find_plan_by_id(plan_id)
                    .await?
                    .ok_or_else(|| AppError::not_found("ApplicationPlan", plan_id.to_string()))?;
                if plan.application_id != application_id
                    || req
                        .edition_id
                        .is_some_and(|edition_id| edition_id != plan.edition_id)
                {
                    return Err(AppError::validation(
                        "Plan must belong to the selected application and edition",
                    ));
                }
                Some(plan.edition_id)
            }
            None => match req.edition_id {
                Some(edition_id) => {
                    let edition = self
                        .catalog_repo
                        .find_edition_by_id(edition_id)
                        .await?
                        .ok_or_else(|| {
                            AppError::not_found("ApplicationEdition", edition_id.to_string())
                        })?;
                    if edition.application_id != application_id {
                        return Err(AppError::validation(
                            "Edition does not belong to the selected application",
                        ));
                    }
                    Some(edition_id)
                }
                None => None,
            },
        };

        if let Some(customer_id) = req.issued_to_customer_id {
            let customer = self
                .customer_repo
                .find_by_id(customer_id)
                .await?
                .ok_or_else(|| AppError::not_found("Customer", customer_id.to_string()))?;
            if customer.status != CustomerStatus::Active {
                return Err(AppError::validation("Customer is not active"));
            }
        }

        let raw_key = Self::generate_raw_key(&application.stable_key);
        let normalized = Self::normalize_key(&raw_key);
        let key_hash = Self::hash_key(&normalized);
        let key_prefix = raw_key.chars().take(8).collect::<String>();

        let now = Utc::now();
        let expires_at = Self::expiration_after_days(now, req.validity_days, "Key")?;
        Self::expiration_after_days(now, req.license_validity_days, "License")?;
        let status = ApplicationKeyStatus::Issued;

        let application_key = ApplicationKey {
            id: Uuid::new_v4(),
            application_id,
            key_type: if req.issued_to_customer_id.is_some() {
                ApplicationKeyType::CustomerBound
            } else {
                ApplicationKeyType::Redeemable
            },
            edition_id,
            plan_id: req.plan_id,
            key_hash,
            key_prefix,
            status,
            issued_to_customer_id: req.issued_to_customer_id,
            generated_at: now,
            issued_at: Some(now),
            activated_at: None,
            license_validity_days: req.license_validity_days,
            revoked_at: None,
            revoked_by: None,
            revocation_reason: None,
            expires_at,
            created_at: now,
        };

        self.application_key_repo.create(&application_key).await?;

        let mut audit = AuditEvent::new(
            "PRODUCT_KEY_GENERATED",
            "ApplicationKey",
            application_key.id.to_string(),
            "GENERATE",
        )
        .with_application(application_id)
        .with_details(format!(
            "Generated key with prefix {}",
            application_key.key_prefix
        ));

        if let Some(customer_id) = req.issued_to_customer_id {
            audit = audit.with_customer(customer_id);
        }
        let _ = self.audit_repo.create(&audit).await;

        Ok(GeneratedKeyResponse {
            application_key: ApplicationKeyView::from(application_key),
            raw_key,
        })
    }

    pub async fn generate_keys_batch(
        &self,
        application_id: Uuid,
        req: GenerateKeysBatchRequest,
    ) -> Result<Vec<GeneratedKeyResponse>> {
        if req.quantity == 0 || req.quantity > 500 {
            return Err(AppError::validation(
                "Batch key quantity must be between 1 and 500",
            ));
        }
        let mut results = Vec::with_capacity(req.quantity as usize);
        for _ in 0..req.quantity {
            let single = GenerateKeyRequest {
                edition_id: req.edition_id,
                plan_id: req.plan_id,
                issued_to_customer_id: req.issued_to_customer_id,
                validity_days: req.validity_days,
                license_validity_days: req.license_validity_days,
            };
            results.push(self.generate_key(application_id, single).await?);
        }
        Ok(results)
    }

    pub async fn claim_key(
        &self,
        req: ClaimApplicationKeyRequest,
    ) -> Result<ClaimApplicationKeyResponse> {
        let normalized = Self::normalize_key(&req.application_key);
        if normalized.is_empty() || normalized.len() > 100 {
            return Err(AppError::validation("Application key is invalid"));
        }
        let key_hash = Self::hash_key(&normalized);
        let mut key = self
            .application_key_repo
            .find_by_hash(&key_hash)
            .await?
            .ok_or_else(|| AppError::not_found("ApplicationKey", "Key not recognized"))?;

        if key.status != ApplicationKeyStatus::Issued {
            return Err(AppError::conflict("This application key cannot be claimed"));
        }
        if key.key_type != ApplicationKeyType::Redeemable {
            return Err(AppError::validation(
                "Customer-bound application keys must be activated directly, not claimed",
            ));
        }
        if key
            .expires_at
            .is_some_and(|expires_at| expires_at <= Utc::now())
        {
            return Err(AppError::forbidden("This application key has expired"));
        }
        if key
            .issued_to_customer_id
            .is_some_and(|customer_id| customer_id != req.customer_id)
        {
            return Err(AppError::conflict(
                "This application key is assigned to another customer",
            ));
        }

        self.customer_service
            .ensure_claimed_customer(
                req.customer_id,
                &req.customer_name,
                &req.customer_slug,
                req.customer_profile,
            )
            .await?;

        match key.issued_to_customer_id {
            Some(customer_id) if customer_id != req.customer_id => {
                return Err(AppError::conflict(
                    "This application key is assigned to another customer",
                ));
            }
            Some(_) => {}
            None => {
                let bound = self
                    .application_key_repo
                    .bind_unassigned_to_customer(key.id, req.customer_id)
                    .await?;
                if !bound {
                    key = self
                        .application_key_repo
                        .find_by_id(key.id)
                        .await?
                        .ok_or_else(|| AppError::not_found("ApplicationKey", key.id.to_string()))?;
                    if key.issued_to_customer_id != Some(req.customer_id) {
                        return Err(AppError::conflict(
                            "This application key has already been claimed",
                        ));
                    }
                } else {
                    key.issued_to_customer_id = Some(req.customer_id);
                }
            }
        }

        let license = match self
            .license_service
            .find_by_application_key_id(key.id)
            .await?
        {
            Some(license) => {
                if license.customer_id != req.customer_id {
                    return Err(AppError::conflict(
                        "This application key is already linked to another customer license",
                    ));
                }
                license
            }
            None => {
                let now = Utc::now();
                let valid_until =
                    Self::expiration_after_days(now, key.license_validity_days, "License")?;
                match self
                    .license_service
                    .create_license(crate::application::licenses::CreateLicenseRequest {
                        application_id: key.application_id,
                        customer_id: req.customer_id,
                        edition_id: key.edition_id,
                        plan_id: key.plan_id,
                        application_key_id: key.id,
                        valid_from: Some(now),
                        valid_until,
                        max_version: None,
                        min_version: None,
                        offline_allowed: Some(true),
                        offline_grace_period_days: Some(14),
                        verification_interval_hours: Some(24),
                        entitlements: None,
                        limits: None,
                    })
                    .await
                {
                    Ok(details) => details.license,
                    Err(error) => {
                        if let Some(license) = self
                            .license_service
                            .find_by_application_key_id(key.id)
                            .await?
                        {
                            if license.customer_id == req.customer_id {
                                license
                            } else {
                                return Err(error);
                            }
                        } else {
                            return Err(error);
                        }
                    }
                }
            }
        };

        let audit = AuditEvent::new(
            "PRODUCT_KEY_CLAIMED",
            "ApplicationKey",
            key.id.to_string(),
            "CLAIM",
        )
        .with_application(key.application_id)
        .with_customer(req.customer_id)
        .with_details(format!("Claimed application key {}", key.key_prefix));
        let _ = self.audit_repo.create(&audit).await;

        Ok(ClaimApplicationKeyResponse {
            customer_id: req.customer_id,
            license_id: license.id,
            valid_until: license.valid_until,
        })
    }

    pub async fn get_key_by_id(&self, id: Uuid) -> Result<ApplicationKey> {
        self.application_key_repo
            .find_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("ApplicationKey", id.to_string()))
    }

    pub async fn find_by_raw_key(&self, raw_key: &str) -> Result<Option<ApplicationKey>> {
        let normalized = Self::normalize_key(raw_key);
        let hash = Self::hash_key(&normalized);
        self.application_key_repo.find_by_hash(&hash).await
    }

    pub async fn revoke_key(&self, id: Uuid, req: RevokeKeyRequest) -> Result<ApplicationKey> {
        let mut key = self.get_key_by_id(id).await?;

        if key.status == ApplicationKeyStatus::Revoked {
            return Ok(key);
        }

        let now = Utc::now();
        key.status = ApplicationKeyStatus::Revoked;
        key.revoked_at = Some(now);
        key.revoked_by = req.revoked_by;
        key.revocation_reason = Some(req.reason.clone());

        self.application_key_repo.update(&key).await?;

        let audit = AuditEvent::new(
            "PRODUCT_KEY_REVOKED",
            "ApplicationKey",
            key.id.to_string(),
            "REVOKE",
        )
        .with_application(key.application_id)
        .with_details(format!(
            "Revoked key prefix {}: {}",
            key.key_prefix, req.reason
        ));
        let _ = self.audit_repo.create(&audit).await;

        Ok(key)
    }

    pub async fn update_key(
        &self,
        id: Uuid,
        req: UpdateApplicationKeyRequest,
    ) -> Result<ApplicationKey> {
        let mut key = self.get_key_by_id(id).await?;
        if !matches!(
            key.status,
            ApplicationKeyStatus::Generated | ApplicationKeyStatus::Issued
        ) {
            return Err(AppError::conflict(
                "Only unactivated application keys can be edited",
            ));
        }
        if let Some(customer_id) = req.issued_to_customer_id {
            let customer = self
                .customer_repo
                .find_by_id(customer_id)
                .await?
                .ok_or_else(|| AppError::not_found("Customer", customer_id.to_string()))?;
            if customer.status != CustomerStatus::Active {
                return Err(AppError::validation(
                    "Application keys can only be assigned to active customers",
                ));
            }
            key.issued_to_customer_id = Some(customer_id);
        }
        if let Some(expires_at) = req.expires_at {
            if expires_at <= Utc::now() {
                return Err(AppError::validation("Key expiration must be in the future"));
            }
            key.expires_at = Some(expires_at);
        }
        self.application_key_repo.update(&key).await?;

        let mut audit = AuditEvent::new(
            "PRODUCT_KEY_UPDATED",
            "ApplicationKey",
            key.id.to_string(),
            "UPDATE",
        )
        .with_application(key.application_id)
        .with_details(format!("Updated key prefix {}", key.key_prefix));
        if let Some(customer_id) = key.issued_to_customer_id {
            audit = audit.with_customer(customer_id);
        }
        let _ = self.audit_repo.create(&audit).await;
        Ok(key)
    }

    pub async fn list_by_application(
        &self,
        application_id: Uuid,
    ) -> Result<Vec<ApplicationKeyView>> {
        self.application_key_repo
            .list_by_application(application_id)
            .await
    }

    pub async fn list_by_customer(&self, customer_id: Uuid) -> Result<Vec<ApplicationKey>> {
        self.application_key_repo
            .list_by_customer(customer_id)
            .await
    }
}

#[cfg(test)]
mod tests {
    use super::ApplicationKeyService;
    use chrono::Utc;

    #[test]
    fn generated_key_matches_orbis_format() {
        let key = ApplicationKeyService::generate_raw_key("ORBIS");
        let groups: Vec<_> = key.split('-').collect();

        assert_eq!(groups.len(), 5);
        assert_eq!(groups[0], "ORBIS");
        assert!(groups[1..].iter().all(|group| group.len() == 5));
    }

    #[test]
    fn validity_days_reject_nonpositive_and_unrepresentable_expirations() {
        assert!(ApplicationKeyService::expiration_after_days(Utc::now(), Some(0), "Key").is_err());
        assert!(
            ApplicationKeyService::expiration_after_days(Utc::now(), Some(i64::MAX), "Key")
                .is_err()
        );
    }
}
