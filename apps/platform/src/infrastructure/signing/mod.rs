use aes_gcm::{
    Aes256Gcm, KeyInit, Nonce,
    aead::{Aead, Payload},
};
use base64::Engine;
use chrono::Utc;
use ed25519_dalek::{Signature, Signer, SigningKey as DalekSigningKey, Verifier, VerifyingKey};
use rand::{RngCore, rngs::OsRng};
use sea_orm::DatabaseConnection;
use sha2::{Digest, Sha256};
use std::sync::Arc;
use uuid::Uuid;
use zeroize::Zeroizing;

use crate::domain::signing::{
    EntitlementPayload, SignedEntitlement, SigningKey, SigningKeyRepository, SigningKeyStatus,
    SigningService,
};
use crate::error::{AppError, Result};
use crate::infrastructure::database::signing_repo::PgSigningKeyRepository;

const ENC_PREFIX: &str = "enc:v1:";
const KEY_ENVELOPE_AAD: &[u8] = b"mulverse-signing-key-v1";

pub struct Ed25519SigningService {
    repo: Arc<PgSigningKeyRepository>,
    master_key: Option<Zeroizing<[u8; 32]>>,
}

fn load_master_key_from_env() -> Result<Option<Zeroizing<[u8; 32]>>> {
    let Ok(raw) = std::env::var("MULVERSE_SIGNING_MASTER_KEY") else {
        tracing::warn!(
            "MULVERSE_SIGNING_MASTER_KEY is not set; Ed25519 signing keys in DB are not envelope-encrypted"
        );
        return Ok(None);
    };
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return Ok(None);
    }

    if let Ok(decoded) = base64::engine::general_purpose::STANDARD.decode(trimmed)
        && decoded.len() == 32
    {
        let mut key = Zeroizing::new([0u8; 32]);
        key.copy_from_slice(&decoded);
        return Ok(Some(key));
    }

    // Fallback: derive a 32-byte key via SHA-256 domain separation from a high-entropy passphrase
    if trimmed.len() < 32 {
        return Err(AppError::signing(
            "MULVERSE_SIGNING_MASTER_KEY must be at least 32 characters (or 32-byte base64)",
        ));
    }
    let mut hasher = Sha256::new();
    hasher.update(b"mulverse-signing-master-key-v1:");
    hasher.update(trimmed.as_bytes());
    let digest = hasher.finalize();
    let mut key = Zeroizing::new([0u8; 32]);
    key.copy_from_slice(&digest);
    Ok(Some(key))
}

fn seal_private_key(
    priv_bytes: &[u8; 32],
    master_key: Option<&Zeroizing<[u8; 32]>>,
) -> Result<String> {
    let Some(mk) = master_key else {
        return Ok(base64::engine::general_purpose::STANDARD.encode(priv_bytes));
    };
    let cipher = Aes256Gcm::new_from_slice(&**mk)
        .map_err(|e| AppError::signing(format!("Invalid master key: {e}")))?;
    let mut nonce_bytes = [0u8; 12];
    OsRng.fill_bytes(&mut nonce_bytes);
    let nonce = Nonce::from_slice(&nonce_bytes);
    let ciphertext = cipher
        .encrypt(
            nonce,
            Payload {
                msg: priv_bytes,
                aad: KEY_ENVELOPE_AAD,
            },
        )
        .map_err(|e| AppError::signing(format!("Failed to encrypt signing key: {e}")))?;
    let nonce_b64 = base64::engine::general_purpose::STANDARD.encode(nonce_bytes);
    let ct_b64 = base64::engine::general_purpose::STANDARD.encode(ciphertext);
    Ok(format!("{ENC_PREFIX}{nonce_b64}:{ct_b64}"))
}

fn unseal_private_key(
    stored: &str,
    master_key: Option<&Zeroizing<[u8; 32]>>,
) -> Result<(Zeroizing<[u8; 32]>, bool)> {
    if let Some(rest) = stored.strip_prefix(ENC_PREFIX) {
        let mk = master_key.ok_or_else(|| {
            AppError::signing(
                "Signing key is encrypted at rest, but MULVERSE_SIGNING_MASTER_KEY is not configured",
            )
        })?;
        let (nonce_b64, ct_b64) = rest
            .split_once(':')
            .ok_or_else(|| AppError::signing("Malformed encrypted signing key envelope"))?;
        let nonce_bytes = base64::engine::general_purpose::STANDARD
            .decode(nonce_b64)
            .map_err(|e| AppError::signing(format!("Invalid signing key nonce: {e}")))?;
        if nonce_bytes.len() != 12 {
            return Err(AppError::signing("Invalid signing key nonce length"));
        }
        let ciphertext = base64::engine::general_purpose::STANDARD
            .decode(ct_b64)
            .map_err(|e| AppError::signing(format!("Invalid signing key ciphertext: {e}")))?;
        let cipher = Aes256Gcm::new_from_slice(&**mk)
            .map_err(|e| AppError::signing(format!("Invalid master key: {e}")))?;
        let plaintext = cipher
            .decrypt(
                Nonce::from_slice(&nonce_bytes),
                Payload {
                    msg: &ciphertext,
                    aad: KEY_ENVELOPE_AAD,
                },
            )
            .map_err(|_| {
                AppError::signing(
                    "Failed to decrypt signing key (wrong MULVERSE_SIGNING_MASTER_KEY?)",
                )
            })?;
        let priv_array: [u8; 32] = plaintext
            .try_into()
            .map_err(|_| AppError::signing("Decrypted signing key has invalid length"))?;
        return Ok((Zeroizing::new(priv_array), false));
    }

    // Legacy unencrypted base64 key
    let priv_bytes = base64::engine::general_purpose::STANDARD
        .decode(stored)
        .map_err(|e| AppError::signing(format!("Invalid private key encoding: {e}")))?;
    let priv_array: [u8; 32] = priv_bytes
        .try_into()
        .map_err(|_| AppError::signing("Private key has invalid length (expected 32 bytes)"))?;
    Ok((Zeroizing::new(priv_array), true))
}

impl Ed25519SigningService {
    pub async fn new(db: DatabaseConnection) -> Result<Self> {
        let repo = Arc::new(PgSigningKeyRepository::new(db));
        let master_key = load_master_key_from_env()?;
        let service = Self { repo, master_key };
        service.ensure_active_key().await?;
        Ok(service)
    }

    pub fn with_repo(repo: Arc<PgSigningKeyRepository>) -> Self {
        let master_key = load_master_key_from_env().unwrap_or(None);
        Self { repo, master_key }
    }

    /// Ensure at least one active signing key exists in database, and migrate
    /// any legacy plaintext private key to encrypted-at-rest if a master key is set.
    async fn ensure_active_key(&self) -> Result<()> {
        let active = self.repo.find_active().await?;
        if let Some(mut key) = active {
            if self.master_key.is_some() && !key.private_key_encrypted_b64.starts_with(ENC_PREFIX) {
                let (raw, _) = unseal_private_key(&key.private_key_encrypted_b64, None)?;
                key.private_key_encrypted_b64 = seal_private_key(&raw, self.master_key.as_ref())?;
                self.repo.update(&key).await?;
                tracing::info!(key_id = %key.id, "Migrated signing key to encrypted-at-rest envelope");
            }
            return Ok(());
        }

        tracing::info!("No active signing key found. Generating initial Ed25519 keypair...");
        let mut csprng = OsRng;
        let dalek_key = DalekSigningKey::generate(&mut csprng);
        let verifying_key = dalek_key.verifying_key();

        let pub_b64 = base64::engine::general_purpose::STANDARD.encode(verifying_key.to_bytes());
        let priv_bytes = Zeroizing::new(dalek_key.to_bytes());
        let priv_b64 = seal_private_key(&priv_bytes, self.master_key.as_ref())?;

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

        let (priv_array, _) = unseal_private_key(
            &active_key.private_key_encrypted_b64,
            self.master_key.as_ref(),
        )?;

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
        let priv_bytes = Zeroizing::new(dalek_key.to_bytes());
        let priv_b64 = seal_private_key(&priv_bytes, self.master_key.as_ref())?;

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
