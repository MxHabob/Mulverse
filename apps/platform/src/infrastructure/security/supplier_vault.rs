use std::collections::BTreeMap;

use aes_gcm::aead::{Aead, KeyInit, Payload};
use aes_gcm::{Aes256Gcm, Nonce};
use base64::Engine;
use rand::RngCore;
use rand::rngs::OsRng;
use url::Url;
use uuid::Uuid;
use zeroize::Zeroize;

use crate::config::AppConfig;
use crate::domain::commerce::{SupplierKind, SupplierSecretPlaintext};
use crate::error::{AppError, Result};

const ENVELOPE_FORMAT: &str = "v1";
const NONCE_LEN: usize = 12;
const KEY_LEN: usize = 32;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct EncryptedSupplierSecret {
    pub ciphertext: String,
    pub hint: String,
    pub key_version: i32,
}

/// AEAD secret vault for supplier credentials.
/// Master encryption key material lives strictly in environment / secret stores,
/// completely separated from PostgreSQL and the repository.
pub struct SupplierSecretVault {
    active_version: i32,
    keys: BTreeMap<i32, [u8; KEY_LEN]>,
}

impl Drop for SupplierSecretVault {
    fn drop(&mut self) {
        for key in self.keys.values_mut() {
            key.zeroize();
        }
    }
}

impl SupplierSecretVault {
    pub fn from_config(config: &AppConfig) -> Result<Self> {
        Self::from_env_values(
            config.commerce_encryption_key.as_deref(),
            config.commerce_encryption_key_version,
            config.commerce_encryption_keys.as_deref(),
        )
    }

    pub fn from_env_values(
        active_key: Option<&str>,
        active_version: i32,
        additional_keys: Option<&str>,
    ) -> Result<Self> {
        if active_version <= 0 {
            return Err(AppError::internal(
                "MULVERSE_COMMERCE_ENCRYPTION_KEY_VERSION must be positive",
            ));
        }
        let mut keys = BTreeMap::new();

        if let Some(raw_list) = additional_keys {
            for entry in raw_list.split(',').map(str::trim).filter(|s| !s.is_empty()) {
                let (ver_str, key_str) = entry.split_once(':').ok_or_else(|| {
                    AppError::internal(
                        "MULVERSE_COMMERCE_ENCRYPTION_KEYS entries must follow 'version:key' format",
                    )
                })?;
                let ver = ver_str.trim().parse::<i32>().map_err(|_| {
                    AppError::internal("Invalid version in MULVERSE_COMMERCE_ENCRYPTION_KEYS")
                })?;
                if ver <= 0 {
                    return Err(AppError::internal(
                        "Key version in MULVERSE_COMMERCE_ENCRYPTION_KEYS must be positive",
                    ));
                }
                let parsed = parse_key_material(key_str)?;
                keys.insert(ver, parsed);
            }
        }

        if let Some(raw_active) = active_key.map(str::trim).filter(|s| !s.is_empty()) {
            let parsed = parse_key_material(raw_active)?;
            keys.insert(active_version, parsed);
        }

        Ok(Self {
            active_version,
            keys,
        })
    }

    pub fn unconfigured() -> Self {
        Self {
            active_version: 1,
            keys: BTreeMap::new(),
        }
    }

    pub fn is_configured(&self) -> bool {
        self.keys.contains_key(&self.active_version)
    }

    pub fn active_version(&self) -> i32 {
        self.active_version
    }

    pub fn encrypt_secret(
        &self,
        account_id: Uuid,
        supplier_kind: SupplierKind,
        plaintext_raw: &str,
    ) -> Result<EncryptedSupplierSecret> {
        let trimmed = plaintext_raw.trim();
        if trimmed.is_empty() {
            return Err(AppError::validation("Supplier API key cannot be empty"));
        }
        if trimmed.chars().any(char::is_control) {
            return Err(AppError::validation(
                "Supplier API key must not contain control characters",
            ));
        }

        let key_bytes = self.keys.get(&self.active_version).ok_or_else(|| {
            AppError::internal(
                "MULVERSE_COMMERCE_ENCRYPTION_KEY is not configured; refusing to store supplier credentials",
            )
        })?;

        let cipher = Aes256Gcm::new_from_slice(key_bytes)
            .map_err(|_| AppError::internal("Invalid commerce encryption key length"))?;

        let mut nonce_bytes = [0u8; NONCE_LEN];
        OsRng.fill_bytes(&mut nonce_bytes);
        let nonce = Nonce::from_slice(&nonce_bytes);
        let aad = build_aad(self.active_version, account_id, supplier_kind);

        let ct = cipher
            .encrypt(
                nonce,
                Payload {
                    msg: trimmed.as_bytes(),
                    aad: aad.as_bytes(),
                },
            )
            .map_err(|_| AppError::internal("Failed to encrypt supplier secret"))?;

        let nonce_b64 = base64::engine::general_purpose::STANDARD.encode(nonce_bytes);
        let ct_b64 = base64::engine::general_purpose::STANDARD.encode(ct);
        let envelope = format!(
            "{ENVELOPE_FORMAT}:{}:{nonce_b64}:{ct_b64}",
            self.active_version
        );

        Ok(EncryptedSupplierSecret {
            ciphertext: envelope,
            hint: mask_api_key(trimmed),
            key_version: self.active_version,
        })
    }

    pub fn decrypt_secret(
        &self,
        account_id: Uuid,
        supplier_kind: SupplierKind,
        encoded_envelope: &str,
    ) -> Result<SupplierSecretPlaintext> {
        let parts: Vec<&str> = encoded_envelope.trim().split(':').collect();
        if parts.len() != 4 || parts[0] != ENVELOPE_FORMAT {
            return Err(AppError::internal("Unsupported encrypted secret envelope"));
        }
        let version = parts[1]
            .parse::<i32>()
            .map_err(|_| AppError::internal("Invalid secret envelope key version"))?;

        let key_bytes = self.keys.get(&version).ok_or_else(|| {
            AppError::internal(format!(
                "Encryption key version {version} is not configured to decrypt supplier secret"
            ))
        })?;

        let nonce_raw = base64::engine::general_purpose::STANDARD
            .decode(parts[2])
            .map_err(|_| AppError::internal("Invalid secret nonce encoding"))?;
        if nonce_raw.len() != NONCE_LEN {
            return Err(AppError::internal("Invalid secret nonce length"));
        }
        let ct_raw = base64::engine::general_purpose::STANDARD
            .decode(parts[3])
            .map_err(|_| AppError::internal("Invalid secret ciphertext encoding"))?;

        let cipher = Aes256Gcm::new_from_slice(key_bytes)
            .map_err(|_| AppError::internal("Invalid commerce encryption key"))?;
        let nonce = Nonce::from_slice(&nonce_raw);
        let aad = build_aad(version, account_id, supplier_kind);

        let mut plaintext_bytes = cipher
            .decrypt(
                nonce,
                Payload {
                    msg: ct_raw.as_slice(),
                    aad: aad.as_bytes(),
                },
            )
            .map_err(|_| AppError::internal("Supplier secret authentication tag check failed"))?;

        let plaintext = String::from_utf8(plaintext_bytes.clone()).map_err(|_| {
            plaintext_bytes.zeroize();
            AppError::internal("Decrypted supplier secret is not valid UTF-8")
        })?;
        plaintext_bytes.zeroize();

        Ok(SupplierSecretPlaintext::new(plaintext))
    }
}

fn build_aad(version: i32, account_id: Uuid, supplier_kind: SupplierKind) -> String {
    format!(
        "mulverse:commerce:supplier-secret:v{version}:{account_id}:{}",
        supplier_kind.as_str()
    )
}

pub fn parse_key_material(raw: &str) -> Result<[u8; KEY_LEN]> {
    let trimmed = raw.trim();
    let decoded = if trimmed.len() == 64 && trimmed.chars().all(|c| c.is_ascii_hexdigit()) {
        decode_hex_32(trimmed)?
    } else {
        base64::engine::general_purpose::STANDARD
            .decode(trimmed)
            .or_else(|_| base64::engine::general_purpose::STANDARD_NO_PAD.decode(trimmed))
            .or_else(|_| base64::engine::general_purpose::URL_SAFE.decode(trimmed))
            .or_else(|_| base64::engine::general_purpose::URL_SAFE_NO_PAD.decode(trimmed))
            .map_err(|_| {
                AppError::internal(
                    "Commerce encryption key must be 32-byte base64 or 64-character hex",
                )
            })?
    };

    let arr: [u8; KEY_LEN] = decoded.try_into().map_err(|_| {
        AppError::internal("Commerce encryption key must decode to exactly 32 bytes (256 bits)")
    })?;

    if arr.iter().all(|b| *b == 0) {
        return Err(AppError::internal(
            "Commerce encryption key cannot be all zeros",
        ));
    }
    Ok(arr)
}

fn decode_hex_32(hex: &str) -> Result<Vec<u8>> {
    let mut out = Vec::with_capacity(KEY_LEN);
    let bytes = hex.as_bytes();
    for pair in bytes.chunks_exact(2) {
        let s = std::str::from_utf8(pair)
            .map_err(|_| AppError::internal("Invalid hex in encryption key"))?;
        let val = u8::from_str_radix(s, 16)
            .map_err(|_| AppError::internal("Invalid hex digit in encryption key"))?;
        out.push(val);
    }
    Ok(out)
}

/// Non-reversible masked display hint for admin UI; never exposes full secrets.
pub fn mask_api_key(raw: &str) -> String {
    let trimmed = raw.trim();
    let chars: Vec<char> = trimmed.chars().collect();
    if chars.len() >= 12 {
        let prefix: String = chars[..4].iter().collect();
        let suffix: String = chars[chars.len() - 4..].iter().collect();
        return format!("{prefix}••••{suffix}");
    }
    if chars.len() >= 6 {
        let suffix: String = chars[chars.len() - 2..].iter().collect();
        return format!("••••{suffix}");
    }
    "••••".to_string()
}

/// Strips any sensitive strings from logs or error messages before persisting/returning.
pub fn redact_secrets(message: &str, secrets: &[&str]) -> String {
    let mut sanitized = message.to_owned();
    for secret in secrets {
        let trimmed = secret.trim();
        if !trimmed.is_empty() {
            sanitized = sanitized.replace(trimmed, "[REDACTED]");
        }
    }
    sanitized
}

/// Enforces HTTPS on public hosts, permits HTTP only on loopback for local testing,
/// and rejects embedded credentials, query strings (e.g. `?key=...`), and fragments.
pub fn validate_supplier_base_url(raw: &str) -> Result<String> {
    let trimmed = raw.trim();
    let url =
        Url::parse(trimmed).map_err(|_| AppError::validation("Supplier base URL is invalid"))?;
    let host = url
        .host_str()
        .ok_or_else(|| AppError::validation("Supplier base URL must include a host"))?;

    let is_loopback = matches!(
        host.to_ascii_lowercase().as_str(),
        "localhost" | "127.0.0.1" | "::1" | "[::1]"
    );

    let scheme_ok = if is_loopback {
        matches!(url.scheme(), "https" | "http")
    } else {
        url.scheme() == "https"
    };

    if !scheme_ok
        || !url.username().is_empty()
        || url.password().is_some()
        || url.query().is_some()
        || url.fragment().is_some()
    {
        return Err(AppError::validation(
            "Supplier base URL must use HTTPS (HTTP allowed on loopback only) and must not contain credentials, query strings, or fragments",
        ));
    }

    Ok(url.to_string().trim_end_matches('/').to_owned())
}

#[cfg(test)]
mod tests {
    use super::*;

    const TEST_KEY_HEX_V1: &str =
        "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
    const TEST_KEY_HEX_V2: &str =
        "fedcba9876543210fedcba9876543210fedcba9876543210fedcba9876543210";

    #[test]
    fn vault_fails_closed_when_encryption_key_is_unconfigured() {
        let vault = SupplierSecretVault::unconfigured();
        assert!(!vault.is_configured());
        let id = Uuid::new_v4();
        assert!(
            vault
                .encrypt_secret(id, SupplierKind::Canboso, "sk_test_example")
                .is_err()
        );
    }

    #[test]
    fn vault_encrypts_decrypts_and_binds_aad_to_account_and_kind() {
        let vault = SupplierSecretVault::from_env_values(Some(TEST_KEY_HEX_V1), 1, None).unwrap();
        assert!(vault.is_configured());

        let account_id = Uuid::new_v4();
        let other_account_id = Uuid::new_v4();
        let secret = "tgb_sample_supplier_key_9988";

        let encrypted = vault
            .encrypt_secret(account_id, SupplierKind::Canboso, secret)
            .unwrap();
        assert_eq!(encrypted.hint, "tgb_••••9988");
        assert!(!encrypted.ciphertext.contains(secret));

        let decrypted = vault
            .decrypt_secret(account_id, SupplierKind::Canboso, &encrypted.ciphertext)
            .unwrap();
        assert_eq!(decrypted.expose(), secret);
        assert_eq!(
            format!("{decrypted:?}"),
            "SupplierSecretPlaintext([REDACTED])"
        );

        // Swapping ciphertext to another account or supplier kind fails AAD authentication
        assert!(
            vault
                .decrypt_secret(
                    other_account_id,
                    SupplierKind::Canboso,
                    &encrypted.ciphertext
                )
                .is_err()
        );
        assert!(
            vault
                .decrypt_secret(account_id, SupplierKind::StoreBat, &encrypted.ciphertext)
                .is_err()
        );

        // Wrong master key fails authentication
        let wrong_vault =
            SupplierSecretVault::from_env_values(Some(TEST_KEY_HEX_V2), 1, None).unwrap();
        assert!(
            wrong_vault
                .decrypt_secret(account_id, SupplierKind::Canboso, &encrypted.ciphertext)
                .is_err()
        );
    }

    #[test]
    fn vault_supports_non_destructive_key_version_rotation() {
        let account_id = Uuid::new_v4();
        let v1_vault =
            SupplierSecretVault::from_env_values(Some(TEST_KEY_HEX_V1), 1, None).unwrap();
        let encrypted_v1 = v1_vault
            .encrypt_secret(account_id, SupplierKind::Scoopy, "scd_live_abc12345")
            .unwrap();

        let rotated_vault = SupplierSecretVault::from_env_values(
            Some(TEST_KEY_HEX_V2),
            2,
            Some(&format!("1:{TEST_KEY_HEX_V1}")),
        )
        .unwrap();
        let decrypted = rotated_vault
            .decrypt_secret(account_id, SupplierKind::Scoopy, &encrypted_v1.ciphertext)
            .unwrap();
        assert_eq!(decrypted.expose(), "scd_live_abc12345");

        let encrypted_v2 = rotated_vault
            .encrypt_secret(account_id, SupplierKind::Scoopy, "scd_live_abc12345")
            .unwrap();
        assert_eq!(encrypted_v2.key_version, 2);
        assert!(encrypted_v2.ciphertext.starts_with("v1:2:"));
    }

    #[test]
    fn rejects_all_zero_and_invalid_master_keys() {
        assert!(parse_key_material(&"0".repeat(64)).is_err());
        assert!(parse_key_material("short").is_err());
    }

    #[test]
    fn validates_supplier_base_urls_and_rejects_query_keys() {
        assert_eq!(
            validate_supplier_base_url("https://canboso.com/").unwrap(),
            "https://canboso.com"
        );
        assert_eq!(
            validate_supplier_base_url("http://127.0.0.1:4010").unwrap(),
            "http://127.0.0.1:4010"
        );
        for bad in [
            "http://canboso.com",
            "https://canboso.com/api?key=secret",
            "https://user:pass@canboso.com",
            "https://canboso.com/#frag",
            "ftp://canboso.com",
        ] {
            assert!(validate_supplier_base_url(bad).is_err(), "{bad}");
        }
    }

    #[test]
    fn redacts_secrets_and_masks_keys_safely() {
        assert_eq!(mask_api_key("nbk_live_12345678"), "nbk_••••5678");
        assert_eq!(mask_api_key("shortkey"), "••••ey");
        assert_eq!(mask_api_key("abc"), "••••");
        assert_eq!(
            redact_secrets(
                "upstream failed with key sk_live_secret123 in header",
                &["sk_live_secret123"]
            ),
            "upstream failed with key [REDACTED] in header"
        );
    }
}
