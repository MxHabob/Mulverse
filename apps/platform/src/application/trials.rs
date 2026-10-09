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

use crate::domain::signing::{
    EntitlementGrant, EntitlementPayload, LimitGrant, SignedEntitlement, SigningService,
};
use crate::error::{AppError, Result};
use crate::infrastructure::database::entities::{
    entitlement_definitions, limit_definitions, plan_entitlements, plan_limits, product_plans,
    trial_challenges, trial_devices,
};

const ORBIS_PRODUCT_ID: &str = "11111111-1111-4111-8111-111111111111";
const TRIAL_DURATION_DAYS: i64 = 30;
const TRIAL_OFFLINE_GRACE_DAYS: i32 = 7;

#[derive(Debug, Deserialize, ToSchema)]
pub struct RegisterTrialRequest {
    pub device_public_key: String,
    pub device_signature: String,
    pub challenge_id: Uuid,
    pub challenge: String,
    pub installation_id: String,
    pub platform: String,
    pub app_version: String,
    pub machine_label: Option<String>,
}

#[derive(Debug, Deserialize, ToSchema)]
pub struct RefreshTrialRequest {
    pub trial_id: Uuid,
    pub device_public_key: String,
    pub device_signature: String,
    pub challenge_id: Uuid,
    pub challenge: String,
    pub installation_id: String,
    pub app_version: String,
}

#[derive(Debug, Deserialize, ToSchema)]
pub struct UpdateTrialStatusRequest {
    pub status: String,
}

#[derive(Debug, Serialize, ToSchema)]
pub struct TrialChallengeDto {
    pub challenge_id: Uuid,
    pub challenge: String,
    pub expires_at: DateTime<Utc>,
}

#[derive(Debug, Deserialize, ToSchema)]
pub struct BindTrialOrganizationRequest {
    pub organization_id: Uuid,
}

#[derive(Debug, Clone, Serialize, ToSchema)]
pub struct TrialDeviceDto {
    pub id: Uuid,
    pub device_id: String,
    pub organization_id: Option<Uuid>,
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
        let installation_id = validate_required(&request.installation_id, "installation_id")?;
        let platform = validate_required(&request.platform, "platform")?;
        let app_version = validate_required(&request.app_version, "app_version")?;
        let public_key = decode_device_key(&request.device_public_key)?;
        verify_device_proof(
            &public_key,
            &request.device_signature,
            &request.challenge,
            &[
                "register".to_owned(),
                request.challenge_id.to_string(),
                installation_id.to_owned(),
                platform.to_owned(),
                app_version.to_owned(),
            ],
        )?;
        self.consume_challenge(request.challenge_id, &request.challenge)
            .await?;

        let device_id = device_id(&public_key);
        let existing = self.find_device(&device_id).await?;
        let now = Utc::now();

        if let Some(existing) = existing {
            let dto = trial_device_into_dto(existing.clone())?;
            if dto.status != "active" {
                return Err(AppError::forbidden("This device trial is no longer active"));
            }
            if now >= dto.trial_expires_at {
                return Err(AppError::forbidden("The 30-day trial period has expired"));
            }

            let mut active: trial_devices::ActiveModel = existing.into();
            active.installation_id = Set(installation_id.to_owned());
            active.app_version = Set(app_version.to_owned());
            active.platform = Set(platform.to_owned());
            active.machine_label = Set(request.machine_label);
            active.last_seen_at = Set(now.to_rfc3339());
            active.updated_at = Set(now.to_rfc3339());
            let updated = active.update(&self.db).await?;
            return self.registration_response(updated).await;
        }

        let trial_id = Uuid::new_v4();
        let started_at = now;
        let expires_at = started_at + Duration::days(TRIAL_DURATION_DAYS);
        let model = trial_devices::ActiveModel {
            id: Set(trial_id.to_string()),
            device_id: Set(device_id.clone()),
            device_public_key: Set(request.device_public_key),
            organization_id: Set(None),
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
        let created_dto = trial_device_into_dto(created.clone())?;
        if created_dto.status != "active" || now >= created_dto.trial_expires_at {
            return Err(AppError::forbidden("This device trial is no longer active"));
        }
        self.registration_response(created).await
    }

    pub async fn refresh(&self, request: RefreshTrialRequest) -> Result<TrialRegistrationResponse> {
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

        verify_device_proof(
            &public_key,
            &request.device_signature,
            &request.challenge,
            &[
                "refresh".to_owned(),
                request.challenge_id.to_string(),
                request.trial_id.to_string(),
                installation_id.to_owned(),
                app_version.to_owned(),
            ],
        )?;
        self.consume_challenge(request.challenge_id, &request.challenge)
            .await?;

        let dto = trial_device_into_dto(model.clone())?;
        let now = Utc::now();
        if dto.status != "active" || now >= dto.trial_expires_at {
            return Err(AppError::forbidden("This device trial is no longer active"));
        }

        let mut active: trial_devices::ActiveModel = model.into();
        active.installation_id = Set(installation_id.to_owned());
        active.app_version = Set(app_version.to_owned());
        active.last_seen_at = Set(now.to_rfc3339());
        active.updated_at = Set(now.to_rfc3339());
        let updated = active.update(&self.db).await?;
        self.registration_response(updated).await
    }

    pub async fn list(&self) -> Result<Vec<TrialDeviceDto>> {
        let rows = trial_devices::Entity::find()
            .order_by_desc(trial_devices::Column::CreatedAt)
            .all(&self.db)
            .await?;
        rows.into_iter().map(trial_device_into_dto).collect()
    }

    pub async fn bind_organization(
        &self,
        id: Uuid,
        organization_id: Uuid,
    ) -> Result<TrialDeviceDto> {
        let organization =
            crate::infrastructure::database::entities::organizations::Entity::find_by_id(
                organization_id.to_string(),
            )
            .one(&self.db)
            .await?
            .ok_or_else(|| AppError::not_found("Organization", organization_id.to_string()))?;

        let row = trial_devices::Entity::find_by_id(id.to_string())
            .one(&self.db)
            .await?
            .ok_or_else(|| AppError::not_found("TrialDevice", id.to_string()))?;
        if row.organization_id.is_some()
            && row.organization_id.as_deref() != Some(organization.id.as_str())
        {
            return Err(AppError::conflict(
                "This trial device is already bound to another organization",
            ));
        }

        let mut active: trial_devices::ActiveModel = row.into();
        active.organization_id = Set(Some(organization_id.to_string()));
        active.updated_at = Set(Utc::now().to_rfc3339());
        trial_device_into_dto(active.update(&self.db).await?)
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

    async fn registration_response(
        &self,
        device: trial_devices::Model,
    ) -> Result<TrialRegistrationResponse> {
        let dto = trial_device_into_dto(device.clone())?;
        let (entitlements, limits) = self.load_trial_grants().await?;
        let issued_at = Utc::now();
        let payload = EntitlementPayload {
            license_id: dto.id.to_string(),
            product_key: "FREE_TRIAL".to_owned(),
            product_id: ORBIS_PRODUCT_ID.to_owned(),
            organization_id: dto
                .organization_id
                .map(|id| id.to_string())
                .unwrap_or_default(),
            edition_key: Some("SCHOOL".to_owned()),
            plan_key: Some("TRIAL".to_owned()),
            entitlements,
            limits,
            activation_id: dto.id.to_string(),
            installation_id: dto.installation_id.clone(),
            issued_at: issued_at.to_rfc3339(),
            valid_from: dto.trial_started_at.to_rfc3339(),
            valid_until: Some(dto.trial_expires_at.to_rfc3339()),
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

    async fn load_trial_grants(&self) -> Result<(Vec<EntitlementGrant>, Vec<LimitGrant>)> {
        let plan = product_plans::Entity::find()
            .filter(product_plans::Column::ProductId.eq(ORBIS_PRODUCT_ID))
            .filter(product_plans::Column::StableKey.eq("TRIAL"))
            .filter(product_plans::Column::Status.eq("active"))
            .one(&self.db)
            .await?
            .ok_or_else(|| AppError::internal("The active Orbis TRIAL plan is not configured"))?;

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

        Ok((entitlements, limits))
    }

    async fn find_device(&self, device_id: &str) -> Result<Option<trial_devices::Model>> {
        Ok(trial_devices::Entity::find()
            .filter(trial_devices::Column::DeviceId.eq(device_id))
            .one(&self.db)
            .await?)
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
        device_id: row.device_id,
        organization_id: row
            .organization_id
            .map(|id| Uuid::parse_str(&id))
            .transpose()
            .map_err(|_| AppError::internal("Trial device contains an invalid organization ID"))?,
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
}
