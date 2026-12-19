use base64::Engine;
use chrono::{DateTime, Duration, Utc};
use ed25519_dalek::{Signature, Verifier, VerifyingKey};
use rand::RngCore;
use sea_orm::{
    ActiveModelTrait, ColumnTrait, DatabaseConnection, EntityTrait, QueryFilter, QueryOrder, Set,
    sea_query::OnConflict,
};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::sync::Arc;
use utoipa::ToSchema;
use uuid::Uuid;

use crate::domain::customers::CustomerProfile;
use crate::domain::signing::{
    EntitlementGrant, EntitlementPayload, LimitGrant, SignedEntitlement, SigningService,
};
use crate::error::{AppError, Result};
use crate::infrastructure::database::entities::{
    application_customers, application_editions, application_plans, applications, customers,
    entitlement_definitions, limit_definitions, plan_entitlements, plan_limits, trial_challenges,
    trial_devices,
};

const TRIAL_DURATION_DAYS: i64 = 30;
const TRIAL_OFFLINE_GRACE_DAYS: i32 = 7;

#[derive(Debug, Deserialize, ToSchema)]
pub struct RegisterTrialRequest {
    pub device_public_key: String,
    pub device_signature: String,
    pub challenge_id: Uuid,
    pub challenge: String,
    pub installation_id: String,
    pub customer_id: Uuid,
    pub customer_name: String,
    pub customer_slug: String,
    pub customer_profile: CustomerProfile,
    pub platform: String,
    pub app_version: String,
    pub machine_label: Option<String>,
    pub application_id: Uuid,
}

#[derive(Debug, Deserialize, ToSchema)]
pub struct RefreshTrialRequest {
    pub trial_id: Uuid,
    pub device_public_key: String,
    pub device_signature: String,
    pub challenge_id: Uuid,
    pub challenge: String,
    pub installation_id: String,
    pub customer_id: Uuid,
    pub app_version: String,
    pub application_id: Uuid,
}

#[derive(Debug, Deserialize, ToSchema)]
pub struct UpdateTrialStatusRequest {
    pub status: String,
}

#[derive(Debug, Deserialize, ToSchema)]
pub struct UpdateTrialCustomerRequest {
    pub customer_id: Option<Uuid>,
}

#[derive(Debug, Serialize, ToSchema)]
pub struct TrialChallengeDto {
    pub challenge_id: Uuid,
    pub challenge: String,
    pub expires_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, ToSchema)]
pub struct TrialDeviceDto {
    pub id: Uuid,
    pub application_id: Option<Uuid>,
    pub device_id: String,
    pub customer_id: Option<Uuid>,
    pub installation_id: String,
    pub platform: String,
    pub app_version: String,
    pub machine_label: Option<String>,
    pub status: String,
    pub trial_started_at: DateTime<Utc>,
    pub trial_expires_at: DateTime<Utc>,
    pub last_seen_at: DateTime<Utc>,
    pub revoked_at: Option<DateTime<Utc>>,
}

#[derive(Debug, Serialize, ToSchema)]
pub struct TrialRegistrationResponse {
    pub trial: TrialDeviceDto,
    pub signed_entitlement: SignedEntitlement,
}

pub struct TrialService {
    db: DatabaseConnection,
    signing_service: Arc<dyn SigningService>,
}

impl TrialService {
    pub fn new(db: DatabaseConnection, signing_service: Arc<dyn SigningService>) -> Self {
        Self {
            db,
            signing_service,
        }
    }

    pub async fn issue_challenge(&self) -> Result<TrialChallengeDto> {
        trial_challenges::Entity::delete_many()
            .filter(trial_challenges::Column::ExpiresAt.lt(Utc::now().to_rfc3339()))
            .exec(&self.db)
            .await?;
        let mut token = [0_u8; 32];
        rand::rngs::OsRng.fill_bytes(&mut token);
        let challenge = base64::engine::general_purpose::STANDARD.encode(token);
        let now = Utc::now();
        let expires_at = now + Duration::minutes(2);
        let challenge_id = Uuid::new_v4();
        trial_challenges::ActiveModel {
            id: Set(challenge_id.to_string()),
            token_hash: Set(sha256_hex(&token)),
            expires_at: Set(expires_at.to_rfc3339()),
            created_at: Set(now.to_rfc3339()),
        }
        .insert(&self.db)
        .await?;
        Ok(TrialChallengeDto {
            challenge_id,
            challenge,
            expires_at,
        })
    }

    pub async fn register(
        &self,
        request: RegisterTrialRequest,
    ) -> Result<TrialRegistrationResponse> {
        let application_id = request.application_id;
        self.active_application(application_id).await?;
        let installation_id = validate_required(&request.installation_id, "installation_id")?;
        let platform = validate_required(&request.platform, "platform")?;
        let app_version = validate_required(&request.app_version, "app_version")?;
        let public_key = decode_device_key(&request.device_public_key)?;
        let mut signed_fields = vec![
            "register".to_owned(),
            request.challenge_id.to_string(),
            installation_id.to_owned(),
            request.customer_id.to_string(),
            request.customer_name.clone(),
            request.customer_slug.clone(),
        ];
        signed_fields.extend(profile_signature_fields(&request.customer_profile));
        signed_fields.extend([platform.to_owned(), app_version.to_owned()]);
        signed_fields.push(application_id.to_string());
        verify_device_proof(
            &public_key,
            &request.device_signature,
            &request.challenge,
            &signed_fields,
        )?;
        let customer_name =
            validate_bounded_required(&request.customer_name, "customer_name", 200)?;
        let customer_slug =
            validate_bounded_required(&request.customer_slug, "customer_slug", 100)?.to_lowercase();
        if !customer_slug
            .chars()
            .all(|character| character.is_ascii_alphanumeric() || character == '-')
        {
            return Err(AppError::validation(
                "customer_slug may contain only letters, numbers, and hyphens",
            ));
        }
        let customer_profile = validate_customer_profile(request.customer_profile)?;
        self.consume_challenge(request.challenge_id, &request.challenge)
            .await?;

        let device_id = device_id(&public_key);
        let existing = self.find_device(&device_id).await?;
        let now = Utc::now();

        if let Some(existing) = existing {
            if existing
                .application_id
                .as_deref()
                .is_some_and(|id| id != application_id.to_string())
            {
                return Err(AppError::conflict(
                    "This trial device is already bound to another application",
                ));
            }
            let dto = trial_device_into_dto(existing.clone())?;
            if dto.status == "revoked" {
                return Err(AppError::forbidden("This device trial has been revoked"));
            }
            if dto.status != "active" {
                return Err(AppError::forbidden("This device trial is no longer active"));
            }
            if now >= dto.trial_expires_at {
                return Err(AppError::forbidden("The 30-day trial period has expired"));
            }
            if existing
                .customer_id
                .as_deref()
                .is_some_and(|id| id != request.customer_id.to_string())
            {
                return Err(AppError::conflict(
                    "This trial device is already bound to another customer",
                ));
            }
            self.upsert_trial_customer(
                request.customer_id,
                &customer_name,
                &customer_slug,
                customer_profile,
            )
            .await?;

            let mut active: trial_devices::ActiveModel = existing.into();
            active.customer_id = Set(Some(request.customer_id.to_string()));
            active.application_id = Set(Some(application_id.to_string()));
            active.installation_id = Set(installation_id.to_owned());
            active.app_version = Set(app_version.to_owned());
            active.platform = Set(platform.to_owned());
            active.machine_label = Set(request.machine_label);
            active.last_seen_at = Set(now.to_rfc3339());
            active.updated_at = Set(now.to_rfc3339());
            let updated = active.update(&self.db).await?;
            return self.registration_response(updated, application_id).await;
        }

        let trial_id = Uuid::new_v4();
        self.upsert_trial_customer(
            request.customer_id,
            &customer_name,
            &customer_slug,
            customer_profile,
        )
        .await?;
        let started_at = now;
        let expires_at = started_at + Duration::days(TRIAL_DURATION_DAYS);
        let model = trial_devices::ActiveModel {
            id: Set(trial_id.to_string()),
            device_id: Set(device_id.clone()),
            device_public_key: Set(request.device_public_key),
            customer_id: Set(Some(request.customer_id.to_string())),
            application_id: Set(Some(application_id.to_string())),
            installation_id: Set(installation_id.to_owned()),
            platform: Set(platform.to_owned()),
            app_version: Set(app_version.to_owned()),
            machine_label: Set(request.machine_label),
            status: Set("active".to_owned()),
            trial_started_at: Set(started_at.to_rfc3339()),
            trial_expires_at: Set(expires_at.to_rfc3339()),
            last_seen_at: Set(now.to_rfc3339()),
            revoked_at: Set(None),
            created_at: Set(now.to_rfc3339()),
            updated_at: Set(now.to_rfc3339()),
        };
        trial_devices::Entity::insert(model)
            .on_conflict(
                OnConflict::column(trial_devices::Column::DeviceId)
                    .do_nothing()
                    .to_owned(),
            )
            .exec(&self.db)
            .await?;

        let created = self
            .find_device(&device_id)
            .await?
            .ok_or_else(|| AppError::internal("Trial registration was not persisted"))?;
        if created
            .application_id
            .as_deref()
            .is_some_and(|id| id != application_id.to_string())
        {
            return Err(AppError::conflict(
                "This trial device is already bound to another application",
            ));
        }
        let created_dto = trial_device_into_dto(created.clone())?;
        if created_dto.status == "revoked" {
            return Err(AppError::forbidden("This device trial has been revoked"));
        }
        if created_dto.status != "active" || now >= created_dto.trial_expires_at {
            return Err(AppError::forbidden("This device trial is no longer active"));
        }
        self.registration_response(created, application_id).await
    }

    pub async fn refresh(&self, request: RefreshTrialRequest) -> Result<TrialRegistrationResponse> {
        let application_id = request.application_id;
        self.active_application(application_id).await?;
        let installation_id = validate_required(&request.installation_id, "installation_id")?;
        let app_version = validate_required(&request.app_version, "app_version")?;
        let public_key = decode_device_key(&request.device_public_key)?;
        let device_id = device_id(&public_key);
        let model = self
            .find_device(&device_id)
            .await?
            .ok_or_else(|| AppError::not_found("TrialDevice", request.trial_id.to_string()))?;

        if model.id != request.trial_id.to_string() {
            return Err(AppError::not_found(
                "TrialDevice",
                request.trial_id.to_string(),
            ));
        }
        if model
            .application_id
            .as_deref()
            .is_some_and(|id| id != application_id.to_string())
        {
            return Err(AppError::conflict(
                "This trial device is already bound to another application",
            ));
        }

        let mut signed_fields = vec![
            "refresh".to_owned(),
            request.challenge_id.to_string(),
            request.trial_id.to_string(),
            installation_id.to_owned(),
            request.customer_id.to_string(),
            app_version.to_owned(),
        ];
        signed_fields.push(application_id.to_string());
        verify_device_proof(
            &public_key,
            &request.device_signature,
            &request.challenge,
            &signed_fields,
        )?;
        self.consume_challenge(request.challenge_id, &request.challenge)
            .await?;

        let dto = trial_device_into_dto(model.clone())?;
        let now = Utc::now();
        if dto.status == "revoked" {
            return Err(AppError::forbidden("This device trial has been revoked"));
        }
        if dto.status != "active" {
            return Err(AppError::forbidden("This device trial is no longer active"));
        }
        if now >= dto.trial_expires_at {
            return Err(AppError::forbidden("The 30-day trial period has expired"));
        }
        let mut active: trial_devices::ActiveModel = model.into();
        active.application_id = Set(Some(application_id.to_string()));
        active.installation_id = Set(installation_id.to_owned());
        active.app_version = Set(app_version.to_owned());
        active.last_seen_at = Set(now.to_rfc3339());
        active.updated_at = Set(now.to_rfc3339());
        let updated = active.update(&self.db).await?;
        self.registration_response(updated, application_id).await
    }

    pub async fn list(&self, application_id: Option<Uuid>) -> Result<Vec<TrialDeviceDto>> {
        let mut query = trial_devices::Entity::find();
        if let Some(application_id) = application_id {
            query =
                query.filter(trial_devices::Column::ApplicationId.eq(application_id.to_string()));
        }
        let rows = query
            .order_by_desc(trial_devices::Column::CreatedAt)
            .all(&self.db)
            .await?;
        rows.into_iter().map(trial_device_into_dto).collect()
    }

    pub async fn revoke(&self, id: Uuid) -> Result<TrialDeviceDto> {
        self.set_status(id, "revoked").await
    }

    pub async fn set_status(&self, id: Uuid, status: &str) -> Result<TrialDeviceDto> {
        if status != "active" && status != "revoked" {
            return Err(AppError::validation(
                "Trial device status must be 'active' or 'revoked'",
            ));
        }
        let row = trial_devices::Entity::find_by_id(id.to_string())
            .one(&self.db)
            .await?
            .ok_or_else(|| AppError::not_found("TrialDevice", id.to_string()))?;
        let dto = trial_device_into_dto(row.clone())?;
        if status == "active" && Utc::now() >= dto.trial_expires_at {
            return Err(AppError::conflict("An expired trial cannot be reactivated"));
        }
        let now = Utc::now().to_rfc3339();
        let mut active: trial_devices::ActiveModel = row.into();
        active.status = Set(status.to_owned());
        active.revoked_at = Set((status == "revoked").then_some(now.clone()));
        active.updated_at = Set(now);
        trial_device_into_dto(active.update(&self.db).await?)
    }

    pub async fn set_customer(
        &self,
        id: Uuid,
        customer_id: Option<Uuid>,
    ) -> Result<TrialDeviceDto> {
        let row = trial_devices::Entity::find_by_id(id.to_string())
            .one(&self.db)
            .await?
            .ok_or_else(|| AppError::not_found("TrialDevice", id.to_string()))?;
        if let Some(customer_id) = customer_id {
            let customer = self.customer(customer_id).await?;
            if customer.status != "active" {
                return Err(AppError::validation(
                    "Trial devices can only be assigned to active customers",
                ));
            }
            let application_id = row.application_id.as_deref().ok_or_else(|| {
                AppError::validation("Trial device is not associated with an application")
            })?;
            let relationship = application_customers::Entity::find()
                .filter(application_customers::Column::ApplicationId.eq(application_id))
                .filter(application_customers::Column::CustomerId.eq(customer_id.to_string()))
                .one(&self.db)
                .await?;
            if !relationship.is_some_and(|relationship| relationship.status == "active") {
                return Err(AppError::validation(
                    "Trial customers must be actively attached to the trial application",
                ));
            }
        }
        let mut active: trial_devices::ActiveModel = row.into();
        active.customer_id = Set(customer_id.map(|value| value.to_string()));
        active.updated_at = Set(Utc::now().to_rfc3339());
        trial_device_into_dto(active.update(&self.db).await?)
    }

    async fn registration_response(
        &self,
        device: trial_devices::Model,
        application_id: Uuid,
    ) -> Result<TrialRegistrationResponse> {
        let dto = trial_device_into_dto(device.clone())?;
        let application = self.active_application(application_id).await?;
        let (edition_key, plan_key, plan_name, entitlements, limits) =
            self.load_trial_grants(application_id).await?;
        let issued_at = Utc::now();
        let payload = EntitlementPayload {
            license_id: dto.id.to_string(),
            application_key: application.stable_key,
            application_id: application.id,
            customer_id: dto.customer_id.map(|id| id.to_string()).unwrap_or_default(),
            edition_key: Some(edition_key),
            plan_key: Some(plan_key),
            plan_name: Some(plan_name),
            entitlements,
            limits,
            activation_id: dto.id.to_string(),
            installation_id: dto.installation_id.clone(),
            issued_at,
            valid_from: dto.trial_started_at,
            valid_until: Some(dto.trial_expires_at),
            offline_allowed: true,
            offline_grace_period_days: Some(TRIAL_OFFLINE_GRACE_DAYS),
            verification_interval_hours: Some(1),
        };
        let signed_entitlement = self.signing_service.sign_entitlement(payload).await?;
        Ok(TrialRegistrationResponse {
            trial: dto,
            signed_entitlement,
        })
    }

    async fn active_application(&self, application_id: Uuid) -> Result<applications::Model> {
        let application = applications::Entity::find_by_id(application_id.to_string())
            .one(&self.db)
            .await?
            .ok_or_else(|| AppError::not_found("Application", application_id.to_string()))?;
        if application.status != "active" {
            return Err(AppError::not_found(
                "Application",
                application_id.to_string(),
            ));
        }
        Ok(application)
    }

    async fn load_trial_grants(
        &self,
        application_id: Uuid,
    ) -> Result<(
        String,
        String,
        String,
        Vec<EntitlementGrant>,
        Vec<LimitGrant>,
    )> {
        let plan = application_plans::Entity::find()
            .filter(application_plans::Column::ApplicationId.eq(application_id.to_string()))
            .filter(application_plans::Column::StableKey.eq("TRIAL"))
            .filter(application_plans::Column::Status.eq("active"))
            .one(&self.db)
            .await?
            .ok_or_else(|| {
                AppError::internal(format!(
                    "The active TRIAL plan is not configured for application {application_id}"
                ))
            })?;
        let edition = application_editions::Entity::find_by_id(plan.edition_id.clone())
            .one(&self.db)
            .await?
            .filter(|edition| edition.application_id == application_id.to_string())
            .ok_or_else(|| AppError::internal("The TRIAL plan edition is not configured"))?;
        if edition.status != "active" {
            return Err(AppError::internal(
                "The TRIAL plan edition is not active".to_owned(),
            ));
        }

        let plan_id = plan.id;
        let entitlement_rows = plan_entitlements::Entity::find()
            .filter(plan_entitlements::Column::PlanId.eq(plan_id.clone()))
            .all(&self.db)
            .await?;
        let limit_rows = plan_limits::Entity::find()
            .filter(plan_limits::Column::PlanId.eq(plan_id))
            .all(&self.db)
            .await?;

        let mut entitlements = Vec::with_capacity(entitlement_rows.len());
        for row in entitlement_rows {
            if let Some(definition) =
                entitlement_definitions::Entity::find_by_id(row.entitlement_definition_id)
                    .one(&self.db)
                    .await?
            {
                entitlements.push(EntitlementGrant {
                    key: definition.stable_key,
                    granted: row.granted,
                    value: row.value,
                });
            }
        }

        let mut limits = Vec::with_capacity(limit_rows.len());
        for row in limit_rows {
            if let Some(definition) = limit_definitions::Entity::find_by_id(row.limit_definition_id)
                .one(&self.db)
                .await?
            {
                limits.push(LimitGrant {
                    key: definition.stable_key,
                    max_value: row.max_value,
                });
            }
        }

        Ok((
            edition.stable_key,
            plan.stable_key,
            plan.name,
            entitlements,
            limits,
        ))
    }

    async fn find_device(&self, device_id: &str) -> Result<Option<trial_devices::Model>> {
        Ok(trial_devices::Entity::find()
            .filter(trial_devices::Column::DeviceId.eq(device_id))
            .one(&self.db)
            .await?)
    }

    async fn upsert_trial_customer(
        &self,
        id: Uuid,
        name: &str,
        slug: &str,
        profile: CustomerProfile,
    ) -> Result<customers::Model> {
        let profile_json = serde_json::to_string(&profile).map_err(|error| {
            AppError::internal(format!("Could not serialize customer profile: {error}"))
        })?;
        let existing = customers::Entity::find_by_id(id.to_string())
            .one(&self.db)
            .await?;

        if let Some(existing) = existing {
            if existing.name == name
                && existing.slug == slug
                && existing.profile_json.as_deref() == Some(profile_json.as_str())
            {
                return Ok(existing);
            }
            return Err(AppError::conflict(
                "An customer with this ID is already registered with a different profile",
            ));
        }

        self.ensure_slug_available(slug, id).await?;
        let now = Utc::now().to_rfc3339();
        customers::Entity::insert(customers::ActiveModel {
            id: Set(id.to_string()),
            name: Set(name.to_owned()),
            slug: Set(slug.to_owned()),
            profile_json: Set(Some(profile_json.clone())),
            status: Set("active".to_owned()),
            created_at: Set(now.clone()),
            updated_at: Set(now),
        })
        .on_conflict(
            OnConflict::column(customers::Column::Id)
                .do_nothing()
                .to_owned(),
        )
        .exec(&self.db)
        .await?;

        let created = customers::Entity::find_by_id(id.to_string())
            .one(&self.db)
            .await?
            .ok_or_else(|| AppError::internal("Customer registration was not persisted"))?;
        if created.name != name
            || created.slug != slug
            || created.profile_json.as_deref() != Some(profile_json.as_str())
        {
            return Err(AppError::conflict(
                "An customer with this ID is already registered",
            ));
        }
        Ok(created)
    }

    async fn ensure_slug_available(&self, slug: &str, id: Uuid) -> Result<()> {
        let existing = customers::Entity::find()
            .filter(customers::Column::Slug.eq(slug))
            .one(&self.db)
            .await?;
        if existing.is_some_and(|customer| customer.id != id.to_string()) {
            return Err(AppError::conflict(
                "An customer with this slug is already registered",
            ));
        }
        Ok(())
    }

    async fn customer(
        &self,
        customer_id: Uuid,
    ) -> Result<crate::infrastructure::database::entities::customers::Model> {
        crate::infrastructure::database::entities::customers::Entity::find_by_id(
            customer_id.to_string(),
        )
        .one(&self.db)
        .await?
        .ok_or_else(|| AppError::not_found("Customer", customer_id.to_string()))
    }

    async fn consume_challenge(&self, id: Uuid, challenge: &str) -> Result<()> {
        let token = base64::engine::general_purpose::STANDARD
            .decode(challenge)
            .map_err(|_| AppError::forbidden("Trial challenge is invalid"))?;
        if token.len() != 32 {
            return Err(AppError::forbidden("Trial challenge is invalid"));
        }
        let token_hash = sha256_hex(&token);
        let result = trial_challenges::Entity::delete_many()
            .filter(trial_challenges::Column::Id.eq(id.to_string()))
            .filter(trial_challenges::Column::TokenHash.eq(token_hash))
            .filter(trial_challenges::Column::ExpiresAt.gt(Utc::now().to_rfc3339()))
            .exec(&self.db)
            .await?;
        if result.rows_affected != 1 {
            return Err(AppError::forbidden(
                "Trial challenge is expired, invalid, or already used",
            ));
        }
        Ok(())
    }
}

fn profile_signature_fields(profile: &CustomerProfile) -> Vec<String> {
    vec![
        profile.name_ar.clone().unwrap_or_default(),
        profile.institution_type.clone(),
        profile.customer_size.clone().unwrap_or_default(),
        profile.educational_track.clone().unwrap_or_default(),
        profile.country_code.clone().unwrap_or_default(),
        profile.country_name.clone().unwrap_or_default(),
        profile.region_name.clone().unwrap_or_default(),
        profile.city.clone().unwrap_or_default(),
    ]
}

fn validate_customer_profile(mut profile: CustomerProfile) -> Result<CustomerProfile> {
    profile.institution_type =
        validate_bounded_required(&profile.institution_type, "institution_type", 50)?;
    profile.name_ar = validate_bounded_optional(profile.name_ar, "name_ar", 200)?;
    profile.customer_size = validate_bounded_optional(profile.customer_size, "customer_size", 50)?;
    profile.educational_track =
        validate_bounded_optional(profile.educational_track, "educational_track", 100)?;
    profile.country_code = validate_bounded_optional(profile.country_code, "country_code", 10)?;
    profile.country_name = validate_bounded_optional(profile.country_name, "country_name", 100)?;
    profile.region_name = validate_bounded_optional(profile.region_name, "region_name", 100)?;
    profile.city = validate_bounded_optional(profile.city, "city", 100)?;
    profile.admin_name = validate_bounded_optional(profile.admin_name, "admin_name", 200)?;
    profile.admin_email = validate_bounded_optional(profile.admin_email, "admin_email", 200)?;
    profile.admin_phone = validate_bounded_optional(profile.admin_phone, "admin_phone", 50)?;
    Ok(profile)
}

fn validate_bounded_required(value: &str, field: &str, max_chars: usize) -> Result<String> {
    let value = validate_required(value, field)?;
    if value.chars().count() > max_chars {
        return Err(AppError::validation(format!(
            "{field} cannot exceed {max_chars} characters"
        )));
    }
    Ok(value.to_owned())
}

fn validate_bounded_optional(
    value: Option<String>,
    field: &str,
    max_chars: usize,
) -> Result<Option<String>> {
    value
        .map(|value| {
            let value = value.trim();
            if value.chars().count() > max_chars {
                return Err(AppError::validation(format!(
                    "{field} cannot exceed {max_chars} characters"
                )));
            }
            Ok((!value.is_empty()).then(|| value.to_owned()))
        })
        .transpose()
        .map(Option::flatten)
}

fn validate_required<'a>(value: &'a str, field: &str) -> Result<&'a str> {
    let value = value.trim();
    if value.is_empty() {
        return Err(AppError::validation(format!("{field} cannot be empty")));
    }
    Ok(value)
}

fn decode_device_key(encoded: &str) -> Result<[u8; 32]> {
    let bytes = base64::engine::general_purpose::STANDARD
        .decode(encoded)
        .map_err(|_| AppError::validation("device_public_key must be base64 encoded"))?;
    bytes
        .try_into()
        .map_err(|_| AppError::validation("device_public_key must contain 32 bytes"))
}

fn device_id(public_key: &[u8; 32]) -> String {
    Sha256::digest(public_key)
        .iter()
        .map(|byte| format!("{byte:02x}"))
        .collect()
}

fn sha256_hex(value: &[u8]) -> String {
    Sha256::digest(value)
        .iter()
        .map(|byte| format!("{byte:02x}"))
        .collect()
}

fn verify_device_proof(
    public_key: &[u8; 32],
    signature: &str,
    nonce: &str,
    fields: &[String],
) -> Result<()> {
    validate_required(nonce, "nonce")?;
    let key = VerifyingKey::from_bytes(public_key)
        .map_err(|_| AppError::validation("device_public_key is invalid"))?;
    let signature = base64::engine::general_purpose::STANDARD
        .decode(signature)
        .map_err(|_| AppError::validation("device_signature must be base64 encoded"))?;
    let signature = Signature::from_slice(&signature)
        .map_err(|_| AppError::validation("device_signature is invalid"))?;
    let mut message = String::from("mulverse-trial-v1");
    for field in fields {
        message.push('\n');
        message.push_str(field);
    }
    message.push('\n');
    message.push_str(nonce);
    key.verify(message.as_bytes(), &signature)
        .map_err(|_| AppError::forbidden("Device proof-of-possession is invalid"))
}

fn trial_device_into_dto(row: trial_devices::Model) -> Result<TrialDeviceDto> {
    let parse = |value: &str| {
        DateTime::parse_from_rfc3339(value)
            .map(|date| date.with_timezone(&Utc))
            .map_err(|_| AppError::internal("Trial device contains an invalid timestamp"))
    };
    let parse_optional = |value: Option<String>| value.map(|date| parse(&date)).transpose();
    let trial_expires_at = parse(&row.trial_expires_at)?;
    let status = if row.status == "active" && Utc::now() >= trial_expires_at {
        "expired".to_owned()
    } else {
        row.status
    };
    Ok(TrialDeviceDto {
        id: Uuid::parse_str(&row.id)
            .map_err(|_| AppError::internal("Trial device contains an invalid ID"))?,
        application_id: row
            .application_id
            .map(|id| Uuid::parse_str(&id))
            .transpose()
            .map_err(|_| AppError::internal("Trial device contains an invalid application ID"))?,
        device_id: row.device_id,
        customer_id: row
            .customer_id
            .map(|id| Uuid::parse_str(&id))
            .transpose()
            .map_err(|_| AppError::internal("Trial device contains an invalid customer ID"))?,
        installation_id: row.installation_id,
        platform: row.platform,
        app_version: row.app_version,
        machine_label: row.machine_label,
        status,
        trial_started_at: parse(&row.trial_started_at)?,
        trial_expires_at,
        last_seen_at: parse(&row.last_seen_at)?,
        revoked_at: parse_optional(row.revoked_at)?,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use ed25519_dalek::{Signer, SigningKey};
    use rand::rngs::OsRng;

    #[test]
    fn device_proof_is_bound_to_the_server_challenge() {
        let key = SigningKey::generate(&mut OsRng);
        let public_key = key.verifying_key().to_bytes();
        let fields = vec![
            "register".to_owned(),
            Uuid::new_v4().to_string(),
            Uuid::new_v4().to_string(),
            Uuid::new_v4().to_string(),
            "windows".to_owned(),
            "1.0.0".to_owned(),
        ];
        let challenge = base64::engine::general_purpose::STANDARD.encode([7_u8; 32]);
        let mut message = String::from("mulverse-trial-v1");
        for field in &fields {
            message.push('\n');
            message.push_str(field);
        }
        message.push('\n');
        message.push_str(&challenge);
        let signature = base64::engine::general_purpose::STANDARD
            .encode(key.sign(message.as_bytes()).to_bytes());

        assert!(verify_device_proof(&public_key, &signature, &challenge, &fields).is_ok());
        let mut altered_customer = fields.clone();
        altered_customer[3] = Uuid::new_v4().to_string();
        assert!(
            verify_device_proof(&public_key, &signature, &challenge, &altered_customer,).is_err()
        );
        assert!(
            verify_device_proof(
                &public_key,
                &signature,
                &base64::engine::general_purpose::STANDARD.encode([8_u8; 32]),
                &fields,
            )
            .is_err()
        );
    }

    #[test]
    fn device_proof_is_bound_to_the_customer_profile() {
        let key = SigningKey::generate(&mut OsRng);
        let public_key = key.verifying_key().to_bytes();
        let challenge_id = Uuid::new_v4();
        let customer_id = Uuid::new_v4();
        let profile = CustomerProfile {
            name_ar: Some("مدرسة".to_owned()),
            institution_type: "school".to_owned(),
            customer_size: Some("medium".to_owned()),
            educational_track: Some("national".to_owned()),
            country_code: Some("SA".to_owned()),
            country_name: Some("Saudi Arabia".to_owned()),
            region_name: Some("Riyadh".to_owned()),
            city: Some("Riyadh".to_owned()),
            latitude: None,
            longitude: None,
            custom_domain: None,
            admin_name: None,
            admin_email: None,
            admin_phone: None,
        };
        let mut fields = vec![
            "register".to_owned(),
            challenge_id.to_string(),
            "installation".to_owned(),
            customer_id.to_string(),
            "School".to_owned(),
            "school".to_owned(),
        ];
        fields.extend(profile_signature_fields(&profile));
        fields.extend(["windows".to_owned(), "1.0.0".to_owned()]);

        let challenge = base64::engine::general_purpose::STANDARD.encode([9_u8; 32]);
        let mut message = String::from("mulverse-trial-v1");
        for field in &fields {
            message.push('\n');
            message.push_str(field);
        }
        message.push('\n');
        message.push_str(&challenge);
        let signature = base64::engine::general_purpose::STANDARD
            .encode(key.sign(message.as_bytes()).to_bytes());

        assert!(verify_device_proof(&public_key, &signature, &challenge, &fields).is_ok());

        let mut changed_profile = profile;
        changed_profile.educational_track = Some("cambridge".to_owned());
        let mut changed_fields = vec![
            "register".to_owned(),
            challenge_id.to_string(),
            "installation".to_owned(),
            customer_id.to_string(),
            "School".to_owned(),
            "school".to_owned(),
        ];
        changed_fields.extend(profile_signature_fields(&changed_profile));
        changed_fields.extend(["windows".to_owned(), "1.0.0".to_owned()]);
        assert!(verify_device_proof(&public_key, &signature, &challenge, &changed_fields).is_err());
    }

    #[test]
    fn device_proof_is_bound_to_the_application() {
        let key = SigningKey::generate(&mut OsRng);
        let public_key = key.verifying_key().to_bytes();
        let challenge_id = Uuid::new_v4();
        let application_id = Uuid::new_v4();
        let challenge = base64::engine::general_purpose::STANDARD.encode([10_u8; 32]);
        let fields = vec![
            "refresh".to_owned(),
            challenge_id.to_string(),
            Uuid::new_v4().to_string(),
            "installation".to_owned(),
            Uuid::new_v4().to_string(),
            "1.0.0".to_owned(),
            application_id.to_string(),
        ];
        let mut message = String::from("mulverse-trial-v1");
        for field in &fields {
            message.push('\n');
            message.push_str(field);
        }
        message.push('\n');
        message.push_str(&challenge);
        let signature = base64::engine::general_purpose::STANDARD
            .encode(key.sign(message.as_bytes()).to_bytes());

        assert!(verify_device_proof(&public_key, &signature, &challenge, &fields).is_ok());

        let mut different_application = fields;
        different_application[6] = Uuid::new_v4().to_string();
        assert!(
            verify_device_proof(&public_key, &signature, &challenge, &different_application,)
                .is_err()
        );
    }
}
