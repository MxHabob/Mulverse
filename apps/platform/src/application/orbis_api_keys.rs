use chrono::Utc;
use rand::RngCore;
use std::sync::Arc;
use uuid::Uuid;

use crate::domain::audit::{AuditEvent, AuditRepository};
use crate::domain::orbis_api_keys::{OrbisApiKey, OrbisApiKeyRepository};
use crate::domain::customers::{
    CustomerRepository, CustomerStatus, ApplicationCustomerStatus,
};
use crate::domain::applications::{ApplicationRepository, ApplicationStatus};
use crate::error::{AppError, Result};

pub struct GeneratedOrbisApiKey {
    pub id: Uuid,
    pub customer_id: Uuid,
    pub application_customer_id: Uuid,
    pub created_at: chrono::DateTime<Utc>,
    pub raw_key: String,
}

pub struct OrbisApiKeyService {
    key_repo: Arc<dyn OrbisApiKeyRepository>,
    customer_repo: Arc<dyn CustomerRepository>,
    application_repo: Arc<dyn ApplicationRepository>,
    audit_repo: Arc<dyn AuditRepository>,
}

impl OrbisApiKeyService {
    pub fn new(
        key_repo: Arc<dyn OrbisApiKeyRepository>,
        customer_repo: Arc<dyn CustomerRepository>,
        application_repo: Arc<dyn ApplicationRepository>,
        audit_repo: Arc<dyn AuditRepository>,
    ) -> Self {
        Self {
            key_repo,
            customer_repo,
            application_repo,
            audit_repo,
        }
    }

    pub async fn issue(
        &self,
        customer_id: Uuid,
        application_customer_id: Uuid,
        actor_id: Uuid,
    ) -> Result<GeneratedOrbisApiKey> {
        let customer = self
            .customer_repo
            .find_by_id(customer_id)
            .await?
            .ok_or_else(|| AppError::not_found("Customer", customer_id.to_string()))?;
        let relationship = self
            .customer_repo
            .find_application_customer_by_id(application_customer_id)
            .await?
            .filter(|item| item.customer_id == customer_id)
            .ok_or_else(|| {
                AppError::not_found("Customer application", application_customer_id.to_string())
            })?;

        if customer.status != CustomerStatus::Active
            || relationship.status != ApplicationCustomerStatus::Active
        {
            return Err(AppError::conflict(
                "An active customer-application relationship is required",
            ));
        }
        let application = self
            .application_repo
            .find_by_id(relationship.application_id)
            .await?
            .filter(|application| {
                application.stable_key == "ORBIS" && application.status == ApplicationStatus::Active
            })
            .ok_or_else(|| {
                AppError::validation(
                    "Orbis API keys can only be issued for the active ORBIS application",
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
            customer_id,
            application_customer_id,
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
                .with_customer(customer_id)
                .with_application(application.id),
            )
            .await?;

        Ok(GeneratedOrbisApiKey {
            id,
            customer_id,
            application_customer_id,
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
        let customer = self
            .customer_repo
            .find_by_id(key.customer_id)
            .await?
            .ok_or_else(|| AppError::forbidden("The linked customer is unavailable"))?;
        let relationship = self
            .customer_repo
            .find_application_customer_by_id(key.application_customer_id)
            .await?
            .filter(|item| item.customer_id == key.customer_id)
            .ok_or_else(|| AppError::forbidden("The linked application is unavailable"))?;
        if customer.status != CustomerStatus::Active
            || relationship.status != ApplicationCustomerStatus::Active
        {
            return Err(AppError::forbidden(
                "The linked customer-application relationship is inactive",
            ));
        }
        let application = self
            .application_repo
            .find_by_id(relationship.application_id)
            .await?
            .filter(|application| {
                application.stable_key == "ORBIS" && application.status == ApplicationStatus::Active
            })
            .ok_or_else(|| AppError::forbidden("The linked application is not active Orbis"))?;
        let _ = application;
        Ok(key)
    }

    pub async fn list_for_application_customer(
        &self,
        customer_id: Uuid,
        application_customer_id: Uuid,
    ) -> Result<Vec<OrbisApiKey>> {
        let relationship = self
            .customer_repo
            .find_application_customer_by_id(application_customer_id)
            .await?
            .filter(|item| item.customer_id == customer_id)
            .ok_or_else(|| {
                AppError::not_found("Customer application", application_customer_id.to_string())
            })?;
        let application = self
            .application_repo
            .find_by_id(relationship.application_id)
            .await?
            .filter(|application| {
                application.stable_key == "ORBIS" && application.status == ApplicationStatus::Active
            })
            .ok_or_else(|| AppError::validation("API keys are only available for Orbis"))?;
        let _ = application;
        self.key_repo
            .list_by_application_customer(application_customer_id)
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
            .customer_repo
            .find_application_customer_by_id(key.application_customer_id)
            .await?
            .ok_or_else(|| {
                AppError::not_found(
                    "Customer application",
                    key.application_customer_id.to_string(),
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
                .with_customer(key.customer_id)
                .with_application(relationship.application_id),
            )
            .await?;
        Ok(())
    }
}
