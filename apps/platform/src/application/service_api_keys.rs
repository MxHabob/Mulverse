use chrono::{DateTime, Utc};
use rand::RngCore;
use std::collections::HashMap;
use std::sync::Arc;
use std::time::{Duration, Instant};
use tokio::sync::RwLock;
use uuid::Uuid;

use crate::domain::applications::{ApplicationRepository, ApplicationStatus};
use crate::domain::audit::{AuditEvent, AuditRepository};
use crate::domain::customers::{ApplicationCustomerStatus, CustomerRepository, CustomerStatus};
use crate::domain::licenses::{LicenseRepository, LicenseStatus};
use crate::domain::service_api_keys::{ServiceApiKey, ServiceApiKeyRepository};
use crate::error::{AppError, Result};

#[derive(Debug, Clone, Default)]
pub struct IssueServiceApiKeyRequest {
    pub name: Option<String>,
    pub license_id: Option<Uuid>,
    pub scopes: Option<Vec<String>>,
    pub expires_at: Option<DateTime<Utc>>,
}

pub struct GeneratedServiceApiKey {
    pub id: Uuid,
    pub customer_id: Uuid,
    pub application_customer_id: Uuid,
    pub name: String,
    pub key_prefix: String,
    pub license_id: Option<Uuid>,
    pub scopes: Vec<String>,
    pub created_at: DateTime<Utc>,
    pub expires_at: Option<DateTime<Utc>>,
    pub raw_key: String,
}

#[derive(Debug, Clone)]
pub struct KeyEntitlementInfo {
    pub key: String,
    pub value: Option<String>,
}

#[derive(Debug, Clone)]
pub struct ServiceKeyContext {
    pub customer_id: Uuid,
    pub application_customer_id: Uuid,
    pub license_id: Option<Uuid>,
    pub scopes: Vec<String>,
    pub entitlements: Vec<KeyEntitlementInfo>,
}

pub struct ServiceApiKeyService {
    key_repo: Arc<dyn ServiceApiKeyRepository>,
    customer_repo: Arc<dyn CustomerRepository>,
    application_repo: Arc<dyn ApplicationRepository>,
    license_repo: Arc<dyn LicenseRepository>,
    audit_repo: Arc<dyn AuditRepository>,
    auth_cache: RwLock<HashMap<String, (ServiceApiKey, Instant)>>,
}

const AUTH_CACHE_TTL: Duration = Duration::from_secs(30);

impl ServiceApiKeyService {
    pub fn new(
        key_repo: Arc<dyn ServiceApiKeyRepository>,
        customer_repo: Arc<dyn CustomerRepository>,
        application_repo: Arc<dyn ApplicationRepository>,
        license_repo: Arc<dyn LicenseRepository>,
        audit_repo: Arc<dyn AuditRepository>,
    ) -> Self {
        Self {
            key_repo,
            customer_repo,
            application_repo,
            license_repo,
            audit_repo,
            auth_cache: RwLock::new(HashMap::new()),
        }
    }

    pub async fn issue(
        &self,
        customer_id: Uuid,
        application_customer_id: Uuid,
        actor_id: Uuid,
        req: IssueServiceApiKeyRequest,
    ) -> Result<GeneratedServiceApiKey> {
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
            .filter(|app| app.status == ApplicationStatus::Active)
            .ok_or_else(|| {
                AppError::validation("API keys can only be issued for an active application")
            })?;

        if let Some(license_id) = req.license_id {
            let license = self
                .license_repo
                .find_by_id(license_id)
                .await?
                .ok_or_else(|| AppError::not_found("License", license_id.to_string()))?;
            if license.application_customer_id != application_customer_id {
                return Err(AppError::forbidden(
                    "License does not belong to this customer application",
                ));
            }
            if license.status != LicenseStatus::Active {
                return Err(AppError::conflict(
                    "Cannot bind an API key to a non-active license",
                ));
            }
            if let Some(exp) = license.valid_until
                && exp <= Utc::now()
            {
                return Err(AppError::conflict("The selected license has expired"));
            }
        }

        let name = req
            .name
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .unwrap_or("Platform API Key")
            .to_string();

        let scopes = req
            .scopes
            .unwrap_or_else(|| {
                vec![
                    "deployments:read".to_string(),
                    "deployments:write".to_string(),
                    "entitlements:read".to_string(),
                ]
            })
            .into_iter()
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty())
            .collect::<Vec<_>>();

        let mut random = [0_u8; 32];
        rand::rngs::OsRng.fill_bytes(&mut random);
        let raw_key = format!(
            "mlv_{}",
            random
                .iter()
                .map(|byte| format!("{byte:02x}"))
                .collect::<String>()
        );
        let key_prefix = raw_key.chars().take(12).collect::<String>();
        let id = Uuid::new_v4();
        let now = Utc::now();
        let key = ServiceApiKey {
            id,
            customer_id,
            application_customer_id,
            name: name.clone(),
            key_prefix: key_prefix.clone(),
            key_hash: blake3::hash(raw_key.as_bytes()).to_hex().to_string(),
            license_id: req.license_id,
            scopes: scopes.clone(),
            created_by: actor_id,
            created_at: now,
            expires_at: req.expires_at,
            last_used_at: None,
            revoked_at: None,
        };
        self.key_repo.create(&key).await?;

        self.audit_repo
            .create(
                &AuditEvent::new(
                    "SERVICE_API_KEY_ISSUED",
                    "ServiceApiKey",
                    id.to_string(),
                    "CREATE",
                )
                .with_actor(actor_id.to_string(), "user")
                .with_customer(customer_id)
                .with_application(application.id),
            )
            .await?;

        Ok(GeneratedServiceApiKey {
            id,
            customer_id,
            application_customer_id,
            name,
            key_prefix,
            license_id: req.license_id,
            scopes,
            created_at: now,
            expires_at: req.expires_at,
            raw_key,
        })
    }

    pub async fn authenticate(&self, raw_key: &str) -> Result<ServiceApiKey> {
        let key_hash = blake3::hash(raw_key.as_bytes()).to_hex().to_string();
        if let Some((cached, inserted_at)) = self.auth_cache.read().await.get(&key_hash)
            && inserted_at.elapsed() < AUTH_CACHE_TTL
        {
            return Ok(cached.clone());
        }
        let key = self
            .key_repo
            .find_active_by_hash(&key_hash)
            .await?
            .ok_or_else(|| AppError::unauthorized("Invalid or revoked API key"))?;

        let now = Utc::now();
        if let Some(exp) = key.expires_at
            && exp <= now
        {
            return Err(AppError::unauthorized("API key has expired"));
        }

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
        let _application = self
            .application_repo
            .find_by_id(relationship.application_id)
            .await?
            .filter(|app| app.status == ApplicationStatus::Active)
            .ok_or_else(|| AppError::forbidden("The linked application is inactive"))?;

        if let Some(license_id) = key.license_id {
            let license = self
                .license_repo
                .find_by_id(license_id)
                .await?
                .ok_or_else(|| AppError::forbidden("The linked license no longer exists"))?;
            if license.status != LicenseStatus::Active
                || license.valid_until.map(|e| e <= now).unwrap_or(false)
            {
                return Err(AppError::forbidden(
                    "The linked license is inactive or expired",
                ));
            }
        }

        // Debounce last_used_at updates to once every 5 minutes to avoid DB write amplification.
        let should_touch = key
            .last_used_at
            .map(|last| (now - last).num_minutes() >= 5)
            .unwrap_or(true);
        if should_touch {
            let _ = self.key_repo.touch_last_used(key.id, now).await;
        }
        let mut cache = self.auth_cache.write().await;
        if cache.len() > 5_000 {
            cache.retain(|_, (_, ts)| ts.elapsed() < AUTH_CACHE_TTL);
        }
        cache.insert(key_hash, (key.clone(), Instant::now()));
        Ok(key)
    }

    pub async fn resolve_context(&self, key: &ServiceApiKey) -> Result<ServiceKeyContext> {
        let entitlements = if let Some(license_id) = key.license_id {
            self.license_repo
                .list_entitlements(license_id)
                .await?
                .into_iter()
                .map(|e| KeyEntitlementInfo {
                    key: e.entitlement_key,
                    value: e.value,
                })
                .collect()
        } else {
            Vec::new()
        };

        Ok(ServiceKeyContext {
            customer_id: key.customer_id,
            application_customer_id: key.application_customer_id,
            license_id: key.license_id,
            scopes: key.scopes.clone(),
            entitlements,
        })
    }

    pub async fn list_for_application_customer(
        &self,
        customer_id: Uuid,
        application_customer_id: Uuid,
    ) -> Result<Vec<ServiceApiKey>> {
        let relationship = self
            .customer_repo
            .find_application_customer_by_id(application_customer_id)
            .await?
            .filter(|item| item.customer_id == customer_id)
            .ok_or_else(|| {
                AppError::not_found("Customer application", application_customer_id.to_string())
            })?;
        let _application = self
            .application_repo
            .find_by_id(relationship.application_id)
            .await?
            .filter(|app| app.status == ApplicationStatus::Active)
            .ok_or_else(|| AppError::validation("Application is not active"))?;
        self.key_repo
            .list_by_application_customer(application_customer_id)
            .await
    }

    pub async fn revoke(&self, id: Uuid, actor_id: Uuid) -> Result<()> {
        let key = self
            .key_repo
            .find_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("Service API key", id.to_string()))?;
        if key.revoked_at.is_some() {
            return Ok(());
        }
        self.key_repo.revoke(id, Utc::now()).await?;
        self.auth_cache.write().await.remove(&key.key_hash);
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
                    "SERVICE_API_KEY_REVOKED",
                    "ServiceApiKey",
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
