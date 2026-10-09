use base64::Engine;
use chrono::Utc;
use ed25519_dalek::{Signature, Signer, SigningKey as DalekSigningKey, Verifier, VerifyingKey};
use rand::rngs::OsRng;
use sea_orm::DatabaseConnection;
use std::sync::Arc;
use uuid::Uuid;

use crate::domain::signing::{
    EntitlementPayload, SignedEntitlement, SigningKey, SigningKeyRepository, SigningKeyStatus,
    SigningService,
};
use crate::error::{AppError, Result};
use crate::infrastructure::database::signing_repo::PgSigningKeyRepository;

pub struct Ed25519SigningService {
    repo: Arc<PgSigningKeyRepository>,
}

impl Ed25519SigningService {
    pub async fn new(db: DatabaseConnection) -> Result<Self> {
        let repo = Arc::new(PgSigningKeyRepository::new(db));
        let service = Self { repo };
        service.ensure_active_key().await?;
        Ok(service)
    }

    pub fn with_repo(repo: Arc<PgSigningKeyRepository>) -> Self {
        Self { repo }
    }

    /// Ensure at least one active signing key exists in database.
    async fn ensure_active_key(&self) -> Result<()> {
        let active = self.repo.find_active().await?;
        if active.is_none() {
            tracing::info!("No active signing key found. Generating initial Ed25519 keypair...");
            let mut csprng = OsRng;
            let dalek_key = DalekSigningKey::generate(&mut csprng);
            let verifying_key = dalek_key.verifying_key();

            let pub_b64 =
                base64::engine::general_purpose::STANDARD.encode(verifying_key.to_bytes());
            let priv_b64 = base64::engine::general_purpose::STANDARD.encode(dalek_key.to_bytes());

            let signing_key = SigningKey {
                id: Uuid::new_v4(),
                key_version: 1,
                algorithm: "Ed25519".to_string(),
                public_key_b64: pub_b64,
                private_key_encrypted_b64: priv_b64,
                status: SigningKeyStatus::Active,
                created_at: Utc::now(),
                rotated_at: None,
            };

            self.repo.create(&signing_key).await?;
            tracing::info!(key_id = %signing_key.id, version = 1, "Generated initial signing key");
        }
        Ok(())
    }
}

#[async_trait::async_trait]
impl SigningService for Ed25519SigningService {
    async fn sign_entitlement(&self, payload: EntitlementPayload) -> Result<SignedEntitlement> {
        let active_key = self
            .repo
            .find_active()
            .await?
            .ok_or_else(|| AppError::signing("No active signing key available"))?;

        let priv_bytes = base64::engine::general_purpose::STANDARD
            .decode(&active_key.private_key_encrypted_b64)
            .map_err(|e| AppError::signing(format!("Invalid private key encoding: {e}")))?;

        let priv_array: [u8; 32] = priv_bytes
            .try_into()
            .map_err(|_| AppError::signing("Private key has invalid length (expected 32 bytes)"))?;

        let dalek_key = DalekSigningKey::from_bytes(&priv_array);

        // Sign the compact serde_json representation shared with Orbis.
        let payload_bytes = serde_json::to_vec(&payload).map_err(|e| {
            AppError::signing(format!("Failed to serialize entitlement payload: {e}"))
        })?;

        let signature = dalek_key.sign(&payload_bytes);
        let sig_b64 = base64::engine::general_purpose::STANDARD.encode(signature.to_bytes());

        Ok(SignedEntitlement {
            v: 1,
            kid: active_key.id.to_string(),
            alg: active_key.algorithm,
            payload,
            sig: sig_b64,
        })
    }

    async fn verify_entitlement(&self, document: &SignedEntitlement) -> Result<bool> {
        let key = self
            .repo
            .find_by_kid(&document.kid)
            .await?
            .ok_or_else(|| AppError::not_found("SigningKey", &document.kid))?;

        if key.status == SigningKeyStatus::Revoked {
            return Ok(false);
        }

        let pub_bytes = base64::engine::general_purpose::STANDARD
            .decode(&key.public_key_b64)
            .map_err(|e| AppError::signing(format!("Invalid public key encoding: {e}")))?;

        let pub_array: [u8; 32] = pub_bytes
            .try_into()
            .map_err(|_| AppError::signing("Public key has invalid length"))?;

        let verifying_key = VerifyingKey::from_bytes(&pub_array)
            .map_err(|e| AppError::signing(format!("Invalid Ed25519 verifying key: {e}")))?;

        let sig_bytes = base64::engine::general_purpose::STANDARD
            .decode(&document.sig)
            .map_err(|e| AppError::signing(format!("Invalid signature encoding: {e}")))?;

        let sig_array: [u8; 64] = sig_bytes
            .try_into()
            .map_err(|_| AppError::signing("Signature has invalid length (expected 64 bytes)"))?;

        let signature = Signature::from_bytes(&sig_array);

        let payload_bytes = serde_json::to_vec(&document.payload).map_err(|e| {
            AppError::signing(format!("Failed to serialize payload for verification: {e}"))
        })?;

        Ok(verifying_key.verify(&payload_bytes, &signature).is_ok())
    }

    async fn get_active_public_key(&self) -> Result<(String, String)> {
        let active_key = self
            .repo
            .find_active()
            .await?
            .ok_or_else(|| AppError::signing("No active signing key available"))?;

        Ok((active_key.id.to_string(), active_key.public_key_b64))
    }

    async fn rotate_key(&self) -> Result<SigningKey> {
        let all_keys = self.repo.list_all().await?;
        let next_version = all_keys.iter().map(|k| k.key_version).max().unwrap_or(0) + 1;

        // Mark existing active keys as rotated
        for mut key in all_keys {
            if key.status == SigningKeyStatus::Active {
                key.status = SigningKeyStatus::Rotated;
                key.rotated_at = Some(Utc::now());
                self.repo.update(&key).await?;
            }
        }

        // Generate new key
        let mut csprng = OsRng;
        let dalek_key = DalekSigningKey::generate(&mut csprng);
        let verifying_key = dalek_key.verifying_key();

        let pub_b64 = base64::engine::general_purpose::STANDARD.encode(verifying_key.to_bytes());
        let priv_b64 = base64::engine::general_purpose::STANDARD.encode(dalek_key.to_bytes());

        let new_key = SigningKey {
            id: Uuid::new_v4(),
            key_version: next_version,
            algorithm: "Ed25519".to_string(),
            public_key_b64: pub_b64,
            private_key_encrypted_b64: priv_b64,
            status: SigningKeyStatus::Active,
            created_at: Utc::now(),
            rotated_at: None,
        };

        self.repo.create(&new_key).await?;
        tracing::info!(key_id = %new_key.id, version = next_version, "Rotated signing key successfully");

        Ok(new_key)
    }
}
