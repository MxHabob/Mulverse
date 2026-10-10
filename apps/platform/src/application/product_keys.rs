use chrono::{Duration, Utc};
use rand::Rng;
use serde::{Deserialize, Serialize};
use std::sync::Arc;
use uuid::Uuid;

use crate::domain::audit::{AuditEvent, AuditRepository};
use crate::domain::catalog::CatalogRepository;
use crate::domain::organizations::OrganizationProfile;
use crate::domain::organizations::{OrganizationRepository, OrganizationStatus};
use crate::domain::product_keys::{
    ProductKey, ProductKeyRepository, ProductKeyStatus, ProductKeyType,
};
use crate::domain::products::ProductRepository;
use crate::error::{AppError, Result};

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct GenerateKeyRequest {
    pub edition_id: Option<Uuid>,
    pub plan_id: Option<Uuid>,
    pub issued_to_organization_id: Option<Uuid>,
    pub validity_days: Option<i64>,
    pub license_validity_days: Option<i64>,
}

#[derive(Debug, Serialize, utoipa::ToSchema)]
pub struct GeneratedKeyResponse {
    pub product_key: ProductKey,
    /// The raw key string is returned ONLY ONCE upon creation and never stored.
    pub raw_key: String,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct RevokeKeyRequest {
    pub reason: String,
    pub revoked_by: Option<String>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct UpdateProductKeyRequest {
    pub issued_to_organization_id: Option<Uuid>,
    pub expires_at: Option<chrono::DateTime<Utc>>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct ClaimProductKeyRequest {
    pub product_key: String,
    pub organization_id: Uuid,
    pub organization_name: String,
    pub organization_slug: String,
    pub organization_profile: OrganizationProfile,
}

#[derive(Debug, Serialize, utoipa::ToSchema)]
pub struct ClaimProductKeyResponse {
    pub organization_id: Uuid,
    pub license_id: Uuid,
    pub valid_until: Option<chrono::DateTime<Utc>>,
}

pub struct ProductKeyService {
    product_key_repo: Arc<dyn ProductKeyRepository>,
    product_repo: Arc<dyn ProductRepository>,
    organization_repo: Arc<dyn OrganizationRepository>,
    organization_service: Arc<crate::application::organizations::OrganizationService>,
    catalog_repo: Arc<dyn CatalogRepository>,
    audit_repo: Arc<dyn AuditRepository>,
    license_service: Arc<crate::application::licenses::LicenseService>,
}

impl ProductKeyService {
    pub fn new(
        product_key_repo: Arc<dyn ProductKeyRepository>,
        product_repo: Arc<dyn ProductRepository>,
        organization_repo: Arc<dyn OrganizationRepository>,
        organization_service: Arc<crate::application::organizations::OrganizationService>,
        catalog_repo: Arc<dyn CatalogRepository>,
        audit_repo: Arc<dyn AuditRepository>,
        license_service: Arc<crate::application::licenses::LicenseService>,
    ) -> Self {
        Self {
            product_key_repo,
            product_repo,
            organization_repo,
            organization_service,
            catalog_repo,
            audit_repo,
            license_service,
        }
    }

    /// Generate a cryptographically secure random product key string.
    /// Format: `<PRODUCT_KEY>-XXXXX-XXXXX-XXXXX-XXXXX`
    fn generate_raw_key(product_prefix: &str) -> String {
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

        format!("{}-{}", product_prefix.to_uppercase(), groups.join("-"))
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
        product_id: Uuid,
        req: GenerateKeyRequest,
    ) -> Result<GeneratedKeyResponse> {
        let product = self
            .product_repo
            .find_by_id(product_id)
            .await?
            .ok_or_else(|| AppError::not_found("Product", product_id.to_string()))?;

        let edition_id = match req.plan_id {
            Some(plan_id) => {
                let plan = self
                    .catalog_repo
                    .find_plan_by_id(plan_id)
                    .await?
                    .ok_or_else(|| AppError::not_found("ProductPlan", plan_id.to_string()))?;
                if plan.product_id != product_id
                    || req
                        .edition_id
                        .is_some_and(|edition_id| edition_id != plan.edition_id)
                {
                    return Err(AppError::validation(
                        "Plan must belong to the selected product and edition",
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
                            AppError::not_found("ProductEdition", edition_id.to_string())
                        })?;
                    if edition.product_id != product_id {
                        return Err(AppError::validation(
                            "Edition does not belong to the selected product",
                        ));
                    }
                    Some(edition_id)
                }
                None => None,
            },
        };

        if req.validity_days.is_some_and(|days| days <= 0)
            || req.license_validity_days.is_some_and(|days| days <= 0)
        {
            return Err(AppError::validation(
                "Key and license validity must be greater than zero days",
            ));
        }
        if let Some(organization_id) = req.issued_to_organization_id {
            let organization = self
                .organization_repo
                .find_by_id(organization_id)
                .await?
                .ok_or_else(|| AppError::not_found("Organization", organization_id.to_string()))?;
            if organization.status != OrganizationStatus::Active {
                return Err(AppError::validation("Organization is not active"));
            }
        }

        let raw_key = Self::generate_raw_key(&product.stable_key);
        let normalized = Self::normalize_key(&raw_key);
        let key_hash = Self::hash_key(&normalized);
        let key_prefix = raw_key.chars().take(8).collect::<String>();

        let now = Utc::now();
        let expires_at = req.validity_days.map(|days| now + Duration::days(days));
        let status = ProductKeyStatus::Issued;

        let product_key = ProductKey {
            id: Uuid::new_v4(),
            product_id,
            key_type: if req.issued_to_organization_id.is_some() {
                ProductKeyType::OrganizationBound
            } else {
                ProductKeyType::Redeemable
            },
            edition_id,
            plan_id: req.plan_id,
            key_hash,
            key_prefix,
            status,
            issued_to_organization_id: req.issued_to_organization_id,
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

        self.product_key_repo.create(&product_key).await?;

        let mut audit = AuditEvent::new(
            "PRODUCT_KEY_GENERATED",
            "ProductKey",
            product_key.id.to_string(),
            "GENERATE",
        )
        .with_product(product_id)
        .with_details(format!(
            "Generated key with prefix {}",
            product_key.key_prefix
        ));

        if let Some(organization_id) = req.issued_to_organization_id {
            audit = audit.with_organization(organization_id);
        }
        let _ = self.audit_repo.create(&audit).await;

        Ok(GeneratedKeyResponse {
            product_key,
            raw_key,
        })
    }

    pub async fn claim_key(&self, req: ClaimProductKeyRequest) -> Result<ClaimProductKeyResponse> {
        let normalized = Self::normalize_key(&req.product_key);
        if normalized.is_empty() || normalized.len() > 100 {
            return Err(AppError::validation("Product key is invalid"));
        }
        let key_hash = Self::hash_key(&normalized);
        let mut key = self
            .product_key_repo
            .find_by_hash(&key_hash)
            .await?
            .ok_or_else(|| AppError::not_found("ProductKey", "Key not recognized"))?;

        if key.status != ProductKeyStatus::Issued {
            return Err(AppError::conflict("This product key cannot be claimed"));
        }
        if key.key_type != ProductKeyType::Redeemable {
            return Err(AppError::validation(
                "Organization-bound product keys must be activated directly, not claimed",
            ));
        }
        if key
            .expires_at
            .is_some_and(|expires_at| expires_at <= Utc::now())
        {
            return Err(AppError::forbidden("This product key has expired"));
        }
        if key
            .issued_to_organization_id
            .is_some_and(|organization_id| organization_id != req.organization_id)
        {
            return Err(AppError::conflict(
                "This product key is assigned to another organization",
            ));
        }

        self.organization_service
            .ensure_claimed_organization(
                req.organization_id,
                &req.organization_name,
                &req.organization_slug,
                req.organization_profile,
            )
            .await?;

        match key.issued_to_organization_id {
            Some(organization_id) if organization_id != req.organization_id => {
                return Err(AppError::conflict(
                    "This product key is assigned to another organization",
                ));
            }
            Some(_) => {}
            None => {
                let bound = self
                    .product_key_repo
                    .bind_unassigned_to_organization(key.id, req.organization_id)
                    .await?;
                if !bound {
                    key = self
                        .product_key_repo
                        .find_by_id(key.id)
                        .await?
                        .ok_or_else(|| AppError::not_found("ProductKey", key.id.to_string()))?;
                    if key.issued_to_organization_id != Some(req.organization_id) {
                        return Err(AppError::conflict(
                            "This product key has already been claimed",
                        ));
                    }
                } else {
                    key.issued_to_organization_id = Some(req.organization_id);
                }
            }
        }

        let license = match self.license_service.find_by_product_key_id(key.id).await? {
            Some(license) => {
                if license.organization_id != req.organization_id {
                    return Err(AppError::conflict(
                        "This product key is already linked to another organization license",
                    ));
                }
                license
            }
            None => {
                let now = Utc::now();
                match self
                    .license_service
                    .create_license(crate::application::licenses::CreateLicenseRequest {
                        product_id: key.product_id,
                        organization_id: req.organization_id,
                        edition_id: key.edition_id,
                        plan_id: key.plan_id,
                        product_key_id: key.id,
                        valid_from: Some(now),
                        valid_until: key
                            .license_validity_days
                            .map(|days| now + Duration::days(days)),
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
                        if let Some(license) =
                            self.license_service.find_by_product_key_id(key.id).await?
                        {
                            if license.organization_id == req.organization_id {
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
            "ProductKey",
            key.id.to_string(),
            "CLAIM",
        )
        .with_product(key.product_id)
        .with_organization(req.organization_id)
        .with_details(format!("Claimed product key {}", key.key_prefix));
        let _ = self.audit_repo.create(&audit).await;

        Ok(ClaimProductKeyResponse {
            organization_id: req.organization_id,
            license_id: license.id,
            valid_until: license.valid_until,
        })
    }

    pub async fn get_key_by_id(&self, id: Uuid) -> Result<ProductKey> {
        self.product_key_repo
            .find_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("ProductKey", id.to_string()))
    }

    pub async fn find_by_raw_key(&self, raw_key: &str) -> Result<Option<ProductKey>> {
        let normalized = Self::normalize_key(raw_key);
        let hash = Self::hash_key(&normalized);
        self.product_key_repo.find_by_hash(&hash).await
    }

    pub async fn revoke_key(&self, id: Uuid, req: RevokeKeyRequest) -> Result<ProductKey> {
        let mut key = self.get_key_by_id(id).await?;

        if key.status == ProductKeyStatus::Revoked {
            return Ok(key);
        }

        let now = Utc::now();
        key.status = ProductKeyStatus::Revoked;
        key.revoked_at = Some(now);
        key.revoked_by = req.revoked_by;
        key.revocation_reason = Some(req.reason.clone());

        self.product_key_repo.update(&key).await?;

        let audit = AuditEvent::new(
            "PRODUCT_KEY_REVOKED",
            "ProductKey",
            key.id.to_string(),
            "REVOKE",
        )
        .with_product(key.product_id)
        .with_details(format!(
            "Revoked key prefix {}: {}",
            key.key_prefix, req.reason
        ));
        let _ = self.audit_repo.create(&audit).await;

        Ok(key)
    }

    pub async fn update_key(&self, id: Uuid, req: UpdateProductKeyRequest) -> Result<ProductKey> {
        let mut key = self.get_key_by_id(id).await?;
        if !matches!(
            key.status,
            ProductKeyStatus::Generated | ProductKeyStatus::Issued
        ) {
            return Err(AppError::conflict(
                "Only unactivated product keys can be edited",
            ));
        }
        if let Some(organization_id) = req.issued_to_organization_id {
            let organization = self
                .organization_repo
                .find_by_id(organization_id)
                .await?
                .ok_or_else(|| AppError::not_found("Organization", organization_id.to_string()))?;
            if organization.status != OrganizationStatus::Active {
                return Err(AppError::validation(
                    "Product keys can only be assigned to active organizations",
                ));
            }
            key.issued_to_organization_id = Some(organization_id);
        }
        if let Some(expires_at) = req.expires_at {
            if expires_at <= Utc::now() {
                return Err(AppError::validation("Key expiration must be in the future"));
            }
            key.expires_at = Some(expires_at);
        }
        self.product_key_repo.update(&key).await?;

        let mut audit = AuditEvent::new(
            "PRODUCT_KEY_UPDATED",
            "ProductKey",
            key.id.to_string(),
            "UPDATE",
        )
        .with_product(key.product_id)
        .with_details(format!("Updated key prefix {}", key.key_prefix));
        if let Some(organization_id) = key.issued_to_organization_id {
            audit = audit.with_organization(organization_id);
        }
        let _ = self.audit_repo.create(&audit).await;
        Ok(key)
    }

    pub async fn list_by_product(&self, product_id: Uuid) -> Result<Vec<ProductKey>> {
        self.product_key_repo.list_by_product(product_id).await
    }

    pub async fn list_by_organization(&self, org_id: Uuid) -> Result<Vec<ProductKey>> {
        self.product_key_repo.list_by_organization(org_id).await
    }
}

#[cfg(test)]
mod tests {
    use super::ProductKeyService;

    #[test]
    fn generated_key_matches_orbis_format() {
        let key = ProductKeyService::generate_raw_key("ORBIS");
        let groups: Vec<_> = key.split('-').collect();

        assert_eq!(groups.len(), 5);
        assert_eq!(groups[0], "ORBIS");
        assert!(groups[1..].iter().all(|group| group.len() == 5));
    }
}
