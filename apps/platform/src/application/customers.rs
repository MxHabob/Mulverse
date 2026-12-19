use chrono::Utc;
use serde::Deserialize;
use std::sync::Arc;
use uuid::Uuid;

use crate::domain::applications::ApplicationRepository;
use crate::domain::audit::{AuditEvent, AuditRepository};
use crate::domain::customers::{
    ApplicationCustomer, ApplicationCustomerStatus, Customer, CustomerProfile, CustomerRepository,
    CustomerStatus,
};
use crate::error::{AppError, Result};

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct CreateCustomerRequest {
    pub name: String,
    pub slug: String,
    pub profile: Option<CustomerProfile>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct UpdateCustomerRequest {
    pub name: Option<String>,
    pub slug: Option<String>,
    pub status: Option<CustomerStatus>,
    pub profile: Option<CustomerProfile>,
    pub custom_domain: Option<String>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct AttachApplicationRequest {
    pub application_id: Uuid,
    pub environment: Option<String>,
}

pub struct CustomerService {
    org_repo: Arc<dyn CustomerRepository>,
    application_repo: Arc<dyn ApplicationRepository>,
    audit_repo: Arc<dyn AuditRepository>,
}

impl CustomerService {
    pub fn new(
        org_repo: Arc<dyn CustomerRepository>,
        application_repo: Arc<dyn ApplicationRepository>,
        audit_repo: Arc<dyn AuditRepository>,
    ) -> Self {
        Self {
            org_repo,
            application_repo,
            audit_repo,
        }
    }

    pub async fn create_customer(&self, req: CreateCustomerRequest) -> Result<Customer> {
        let name = req.name.trim().to_string();
        if name.is_empty() {
            return Err(AppError::validation("Customer name cannot be empty"));
        }
        let mut slug = req.slug.trim().to_lowercase();
        if slug.is_empty() {
            return Err(AppError::validation("Customer slug cannot be empty"));
        }

        if self.org_repo.find_by_slug(&slug).await?.is_some() {
            let suffix = &Uuid::new_v4().to_string()[..6];
            slug = format!("{slug}-{suffix}");
        }

        let now = Utc::now();
        let org = Customer {
            id: Uuid::new_v4(),
            name,
            slug,
            profile: req.profile,
            status: CustomerStatus::Active,
            created_at: now,
            updated_at: now,
        };

        self.org_repo.create(&org).await?;

        let audit = AuditEvent::new(
            "ORGANIZATION_CREATED",
            "Customer",
            org.id.to_string(),
            "CREATE",
        )
        .with_customer(org.id)
        .with_details(format!("Created customer {}", org.name));
        let _ = self.audit_repo.create(&audit).await;

        Ok(org)
    }

    pub async fn ensure_claimed_customer(
        &self,
        id: Uuid,
        name: &str,
        slug: &str,
        profile: CustomerProfile,
    ) -> Result<Customer> {
        let name = name.trim();
        let slug = slug.trim().to_lowercase();
        if name.is_empty() || name.chars().count() > 200 {
            return Err(AppError::validation(
                "Customer name must contain 1 to 200 characters",
            ));
        }
        if slug.is_empty()
            || slug.chars().count() > 100
            || !slug
                .chars()
                .all(|character| character.is_ascii_alphanumeric() || character == '-')
        {
            return Err(AppError::validation(
                "Customer slug must contain up to 100 letters, numbers, or hyphens",
            ));
        }
        Self::validate_claimed_profile(&profile)?;

        if let Some(mut customer) = self.org_repo.find_by_id(id).await? {
            if customer.status != CustomerStatus::Active {
                return Err(AppError::forbidden("The claimed customer is not active"));
            }
            if customer.name != name || customer.slug != slug {
                return Err(AppError::conflict(
                    "The customer identity does not match the existing customer",
                ));
            }
            if customer.profile.as_ref() != Some(&profile) {
                customer.profile = Some(profile);
                customer.updated_at = Utc::now();
                self.org_repo.update(&customer).await?;
            }
            return Ok(customer);
        }

        if let Some(existing) = self.org_repo.find_by_slug(&slug).await? {
            return Err(AppError::conflict(format!(
                "Customer slug '{slug}' is already assigned to {}",
                existing.id
            )));
        }

        let now = Utc::now();
        let customer = Customer {
            id,
            name: name.to_owned(),
            slug,
            profile: Some(profile),
            status: CustomerStatus::Active,
            created_at: now,
            updated_at: now,
        };
        self.org_repo.create(&customer).await?;
        Ok(customer)
    }

    pub async fn get_customer(&self, id: Uuid) -> Result<Customer> {
        self.org_repo
            .find_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("Customer", id.to_string()))
    }

    fn validate_claimed_profile(profile: &CustomerProfile) -> Result<()> {
        if profile.institution_type.trim().is_empty()
            || profile.institution_type.chars().count() > 50
            || profile
                .name_ar
                .as_ref()
                .is_some_and(|value| value.chars().count() > 200)
            || profile
                .customer_size
                .as_ref()
                .is_some_and(|value| value.chars().count() > 50)
            || profile
                .educational_track
                .as_ref()
                .is_some_and(|value| value.chars().count() > 100)
            || profile
                .country_code
                .as_ref()
                .is_some_and(|value| value.chars().count() > 10)
            || profile
                .country_name
                .as_ref()
                .is_some_and(|value| value.chars().count() > 100)
            || profile
                .region_name
                .as_ref()
                .is_some_and(|value| value.chars().count() > 100)
            || profile
                .city
                .as_ref()
                .is_some_and(|value| value.chars().count() > 100)
            || profile
                .latitude
                .is_some_and(|value| !value.is_finite() || !(-90.0..=90.0).contains(&value))
            || profile
                .longitude
                .is_some_and(|value| !value.is_finite() || !(-180.0..=180.0).contains(&value))
            || profile.latitude.is_some() != profile.longitude.is_some()
        {
            return Err(AppError::validation(
                "Customer profile contains missing or oversized fields",
            ));
        }
        Ok(())
    }

    pub async fn get_customer_by_slug(&self, slug: &str) -> Result<Customer> {
        self.org_repo
            .find_by_slug(slug)
            .await?
            .ok_or_else(|| AppError::not_found("Customer", slug))
    }

    pub async fn list_customers(&self) -> Result<Vec<Customer>> {
        self.org_repo.list_all().await
    }

    pub async fn update_customer(&self, id: Uuid, req: UpdateCustomerRequest) -> Result<Customer> {
        let mut org = self.get_customer(id).await?;

        if let Some(name) = req.name {
            let name = name.trim().to_string();
            if !name.is_empty() {
                org.name = name;
            }
        }
        if let Some(slug) = req.slug {
            let slug = slug.trim().to_lowercase();
            if slug.is_empty()
                || slug.chars().count() > 100
                || !slug
                    .chars()
                    .all(|character| character.is_ascii_alphanumeric() || character == '-')
            {
                return Err(AppError::validation(
                    "Customer slug must contain up to 100 letters, numbers, or hyphens",
                ));
            }
            if slug != org.slug {
                if let Some(existing) = self.org_repo.find_by_slug(&slug).await? {
                    return Err(AppError::conflict(format!(
                        "Customer with slug '{slug}' already exists (ID: {})",
                        existing.id
                    )));
                }
                org.slug = slug;
            }
        }
        if let Some(status) = req.status {
            org.status = status;
        }
        if let Some(profile) = req.profile {
            Self::validate_claimed_profile(&profile)?;
            org.profile = Some(profile);
        }
        if let Some(raw_domain) = req.custom_domain {
            let host = raw_domain
                .trim()
                .trim_start_matches("https://")
                .trim_start_matches("http://")
                .split('/')
                .next()
                .unwrap_or("")
                .split(':')
                .next()
                .unwrap_or("")
                .trim()
                .to_ascii_lowercase();
            let normalized = if host.is_empty() {
                None
            } else {
                if host.len() > 253
                    || !host.contains('.')
                    || host.ends_with(".local")
                    || host.parse::<std::net::Ipv4Addr>().is_ok()
                {
                    return Err(AppError::validation(
                        "Custom domain must be a valid public DNS hostname (e.g. school.example.com)",
                    ));
                }
                Some(host)
            };
            let profile = org.profile.get_or_insert_with(|| CustomerProfile {
                name_ar: None,
                institution_type: "school".to_string(),
                customer_size: None,
                educational_track: None,
                country_code: None,
                country_name: None,
                region_name: None,
                city: None,
                latitude: None,
                longitude: None,
                custom_domain: None,
                admin_name: None,
                admin_email: None,
                admin_phone: None,
            });
            profile.custom_domain = normalized;
        }
        org.updated_at = Utc::now();

        self.org_repo.update(&org).await?;

        let audit = AuditEvent::new(
            "ORGANIZATION_UPDATED",
            "Customer",
            org.id.to_string(),
            "UPDATE",
        )
        .with_customer(org.id)
        .with_details(format!("Updated customer {}", org.name));
        let _ = self.audit_repo.create(&audit).await;

        Ok(org)
    }

    /// Merges telemetry/bootstrap profile metadata (including admin contact details)
    /// reported by an active Orbis instance without overwriting existing custom_domain.
    pub async fn sync_profile_from_client(
        &self,
        customer_id: Uuid,
        incoming: CustomerProfile,
    ) -> Result<()> {
        let Some(mut org) = self.org_repo.find_by_id(customer_id).await? else {
            return Ok(());
        };
        let mut merged = org.profile.take().unwrap_or_else(|| incoming.clone());
        if incoming.name_ar.is_some() {
            merged.name_ar = incoming.name_ar;
        }
        if !incoming.institution_type.trim().is_empty() {
            merged.institution_type = incoming.institution_type;
        }
        if incoming.customer_size.is_some() {
            merged.customer_size = incoming.customer_size;
        }
        if incoming.educational_track.is_some() {
            merged.educational_track = incoming.educational_track;
        }
        if incoming.country_code.is_some() {
            merged.country_code = incoming.country_code;
        }
        if incoming.country_name.is_some() {
            merged.country_name = incoming.country_name;
        }
        if incoming.region_name.is_some() {
            merged.region_name = incoming.region_name;
        }
        if incoming.city.is_some() {
            merged.city = incoming.city;
        }
        if incoming.admin_name.is_some() {
            merged.admin_name = incoming.admin_name;
        }
        if incoming.admin_email.is_some() {
            merged.admin_email = incoming.admin_email;
        }
        if incoming.admin_phone.is_some() {
            merged.admin_phone = incoming.admin_phone;
        }
        org.profile = Some(merged);
        org.updated_at = Utc::now();
        self.org_repo.update(&org).await?;
        Ok(())
    }

    pub async fn delete_customer(&self, id: Uuid) -> Result<Customer> {
        let org = self.get_customer(id).await?;
        self.org_repo.delete(id).await?;

        let audit = AuditEvent::new(
            "ORGANIZATION_DELETED",
            "Customer",
            org.id.to_string(),
            "DELETE",
        )
        .with_customer(org.id)
        .with_details(format!("Permanently deleted customer {}", org.name));
        let _ = self.audit_repo.create(&audit).await;

        Ok(org)
    }

    pub async fn attach_application(
        &self,
        customer_id: Uuid,
        req: AttachApplicationRequest,
    ) -> Result<ApplicationCustomer> {
        // Validate org exists
        let org = self.get_customer(customer_id).await?;

        // Validate application exists
        let application = self
            .application_repo
            .find_by_id(req.application_id)
            .await?
            .ok_or_else(|| AppError::not_found("Application", req.application_id.to_string()))?;

        // Check if already attached
        if let Some(existing) = self
            .org_repo
            .find_application_customer(req.application_id, customer_id)
            .await?
        {
            return Ok(existing);
        }

        let now = Utc::now();
        let po = ApplicationCustomer {
            id: Uuid::new_v4(),
            application_id: application.id,
            customer_id: org.id,
            status: ApplicationCustomerStatus::Active,
            environment: req.environment,
            created_at: now,
            updated_at: now,
        };

        self.org_repo.create_application_customer(&po).await?;

        let audit = AuditEvent::new(
            "PRODUCT_ORGANIZATION_ATTACHED",
            "ApplicationCustomer",
            po.id.to_string(),
            "ATTACH",
        )
        .with_application(application.id)
        .with_customer(org.id)
        .with_details(format!(
            "Attached application {} to customer {}",
            application.name, org.name
        ));
        let _ = self.audit_repo.create(&audit).await;

        Ok(po)
    }

    pub async fn list_application_customers_for_customer(
        &self,
        customer_id: Uuid,
    ) -> Result<Vec<ApplicationCustomer>> {
        self.org_repo.list_by_customer(customer_id).await
    }

    pub async fn list_application_customers_for_application(
        &self,
        application_id: Uuid,
    ) -> Result<Vec<ApplicationCustomer>> {
        self.org_repo.list_by_application(application_id).await
    }
}
