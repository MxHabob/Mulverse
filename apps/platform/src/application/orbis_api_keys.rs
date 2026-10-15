use chrono::Utc;
use rand::RngCore;
use std::sync::Arc;
use uuid::Uuid;

use crate::domain::audit::{AuditEvent, AuditRepository};
use crate::domain::orbis_api_keys::{OrbisApiKey, OrbisApiKeyRepository};
use crate::domain::organizations::{
    OrganizationRepository, OrganizationStatus, ProductOrganizationStatus,
};
use crate::domain::products::{ProductRepository, ProductStatus};
use crate::error::{AppError, Result};

pub struct GeneratedOrbisApiKey {
    pub id: Uuid,
    pub organization_id: Uuid,
    pub product_organization_id: Uuid,
    pub created_at: chrono::DateTime<Utc>,
    pub raw_key: String,
}

pub struct OrbisApiKeyService {
    key_repo: Arc<dyn OrbisApiKeyRepository>,
    organization_repo: Arc<dyn OrganizationRepository>,
    product_repo: Arc<dyn ProductRepository>,
    audit_repo: Arc<dyn AuditRepository>,
}

impl OrbisApiKeyService {
    pub fn new(
        key_repo: Arc<dyn OrbisApiKeyRepository>,
        organization_repo: Arc<dyn OrganizationRepository>,
        product_repo: Arc<dyn ProductRepository>,
        audit_repo: Arc<dyn AuditRepository>,
    ) -> Self {
        Self {
            key_repo,
            organization_repo,
            product_repo,
            audit_repo,
        }
    }

    pub async fn issue(
        &self,
        organization_id: Uuid,
        product_organization_id: Uuid,
        actor_id: Uuid,
    ) -> Result<GeneratedOrbisApiKey> {
        let organization = self
            .organization_repo
            .find_by_id(organization_id)
            .await?
            .ok_or_else(|| AppError::not_found("Organization", organization_id.to_string()))?;
        let relationship = self
            .organization_repo
            .find_product_organization_by_id(product_organization_id)
            .await?
            .filter(|item| item.organization_id == organization_id)
            .ok_or_else(|| {
                AppError::not_found("Organization product", product_organization_id.to_string())
            })?;

        if organization.status != OrganizationStatus::Active
            || relationship.status != ProductOrganizationStatus::Active
        {
            return Err(AppError::conflict(
                "An active organization-product relationship is required",
            ));
        }
        let product = self
            .product_repo
            .find_by_id(relationship.product_id)
            .await?
            .filter(|product| {
                product.stable_key == "ORBIS" && product.status == ProductStatus::Active
            })
            .ok_or_else(|| {
                AppError::validation(
                    "Orbis API keys can only be issued for the active ORBIS product",
                )
            })?;

        let mut random = [0_u8; 32];
        rand::rngs::OsRng.fill_bytes(&mut random);
        let raw_key = format!(
            "orb_{}",
            random
                .iter()
                .map(|byte| format!("{byte:02x}"))
                .collect::<String>()
        );
        let id = Uuid::new_v4();
        let now = Utc::now();
        let key = OrbisApiKey {
            id,
            organization_id,
            product_organization_id,
            key_hash: blake3::hash(raw_key.as_bytes()).to_hex().to_string(),
            created_by: actor_id,
            created_at: now,
            revoked_at: None,
        };
        self.key_repo.create(&key).await?;

        self.audit_repo
            .create(
                &AuditEvent::new(
                    "ORBIS_API_KEY_ISSUED",
                    "OrbisApiKey",
                    id.to_string(),
                    "CREATE",
                )
                .with_actor(actor_id.to_string(), "user")
                .with_organization(organization_id)
                .with_product(product.id),
            )
            .await?;

        Ok(GeneratedOrbisApiKey {
            id,
            organization_id,
            product_organization_id,
            created_at: now,
            raw_key,
        })
    }

    pub async fn authenticate(&self, raw_key: &str) -> Result<OrbisApiKey> {
        let key_hash = blake3::hash(raw_key.as_bytes()).to_hex().to_string();
        let key = self
            .key_repo
            .find_active_by_hash(&key_hash)
            .await?
            .ok_or_else(|| AppError::unauthorized("Invalid or revoked Orbis API key"))?;
        let organization = self
            .organization_repo
            .find_by_id(key.organization_id)
            .await?
            .ok_or_else(|| AppError::forbidden("The linked organization is unavailable"))?;
        let relationship = self
            .organization_repo
            .find_product_organization_by_id(key.product_organization_id)
            .await?
            .filter(|item| item.organization_id == key.organization_id)
            .ok_or_else(|| AppError::forbidden("The linked product is unavailable"))?;
        if organization.status != OrganizationStatus::Active
            || relationship.status != ProductOrganizationStatus::Active
        {
            return Err(AppError::forbidden(
                "The linked organization-product relationship is inactive",
            ));
        }
        let product = self
            .product_repo
            .find_by_id(relationship.product_id)
            .await?
            .filter(|product| {
                product.stable_key == "ORBIS" && product.status == ProductStatus::Active
            })
            .ok_or_else(|| AppError::forbidden("The linked product is not active Orbis"))?;
        let _ = product;
        Ok(key)
    }

    pub async fn list_for_product_organization(
        &self,
        organization_id: Uuid,
        product_organization_id: Uuid,
    ) -> Result<Vec<OrbisApiKey>> {
        let relationship = self
            .organization_repo
            .find_product_organization_by_id(product_organization_id)
            .await?
            .filter(|item| item.organization_id == organization_id)
            .ok_or_else(|| {
                AppError::not_found("Organization product", product_organization_id.to_string())
            })?;
        let product = self
            .product_repo
            .find_by_id(relationship.product_id)
            .await?
            .filter(|product| {
                product.stable_key == "ORBIS" && product.status == ProductStatus::Active
            })
            .ok_or_else(|| AppError::validation("API keys are only available for Orbis"))?;
        let _ = product;
        self.key_repo
            .list_by_product_organization(product_organization_id)
            .await
    }

    pub async fn revoke(&self, id: Uuid, actor_id: Uuid) -> Result<()> {
        let key = self
            .key_repo
            .find_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("Orbis API key", id.to_string()))?;
        if key.revoked_at.is_some() {
            return Ok(());
        }
        self.key_repo.revoke(id, Utc::now()).await?;
        let relationship = self
            .organization_repo
            .find_product_organization_by_id(key.product_organization_id)
            .await?
            .ok_or_else(|| {
                AppError::not_found(
                    "Organization product",
                    key.product_organization_id.to_string(),
                )
            })?;
        self.audit_repo
            .create(
                &AuditEvent::new(
                    "ORBIS_API_KEY_REVOKED",
                    "OrbisApiKey",
                    id.to_string(),
                    "REVOKE",
                )
                .with_actor(actor_id.to_string(), "user")
                .with_organization(key.organization_id)
                .with_product(relationship.product_id),
            )
            .await?;
        Ok(())
    }
}
