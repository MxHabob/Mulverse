use std::collections::HashMap;
use std::path::PathBuf;

/// Application configuration loaded from environment variables.
pub struct AppConfig {
    pub host: String,
    pub port: u16,
    pub database_url: String,
    /// Directory where signing key material is stored (encrypted at rest).
    pub signing_key_dir: String,
    /// Persistent directory where release artifacts are stored.
    pub artifact_storage_dir: String,
    /// Storage backend selected for uploaded release artifacts.
    pub artifact_storage_provider: String,
    pub artifact_staging_dir: String,
    pub cloudflare_account_id: Option<String>,
    pub cloudflare_r2_bucket: Option<String>,
    pub cloudflare_r2_access_key_id: Option<String>,
    pub cloudflare_r2_secret_access_key: Option<String>,
    pub cloudflare_r2_public_base_url: String,
    /// Bearer token used by release automation.
    pub release_api_token: Option<String>,
    /// Public HTTPS origin used in Tauri updater download URLs.
    pub public_base_url: String,
    pub google_client_id: Option<String>,
    pub google_client_secret: Option<String>,
    pub google_redirect_uri: Option<String>,
    pub auth_challenge_secret: String,
    /// Active AEAD master key for Commerce supplier secrets (separated from PostgreSQL & repo).
    pub commerce_encryption_key: Option<String>,
    pub commerce_encryption_key_version: i32,
    /// Optional comma-separated historical keys (`"1:<key>,2:<key>"`) for key rotation.
    pub commerce_encryption_keys: Option<String>,
    /// Require TOTP MFA to be enabled for Commerce Console operations.
    pub commerce_require_mfa: bool,
    /// Restrict all `/api/v1/admin/*` traffic to local loopback origins & IPs (auto-enabled on localhost).
    pub admin_loopback_only: bool,
    /// Explicit CORS allowed origins (defaults to local loopback dev origins when unset).
    pub allowed_origins: Vec<String>,
    /// Enable background periodic synchronization of enabled supplier accounts.
    pub commerce_sync_enabled: bool,
    /// Scheduler polling interval in seconds for checking due supplier syncs.
    pub commerce_sync_tick_secs: u64,
    /// Allow HTTP loopback supplier URLs (`localhost`/`127.0.0.1`) for local development/testing only.
    pub commerce_allow_loopback_suppliers: bool,
}

impl AppConfig {
    pub fn from_env() -> Self {
        Self::from_lookup(|name| std::env::var(name).ok())
    }

    /// Reads configuration from process environment variables first, falling back safely
    /// to local `.env` files (`apps/platform/.env` or `./.env`) without overriding exported vars.
    pub fn from_env_or_local_dotenv() -> Self {
        let local_map = read_local_dotenv_map();
        Self::from_lookup(|name| {
            std::env::var(name)
                .ok()
                .or_else(|| local_map.get(name).cloned())
        })
    }

    fn from_lookup<F>(get: F) -> Self
    where
        F: Fn(&str) -> Option<String>,
    {
        let non_empty = |k: &str| {
            get(k)
                .map(|v| v.trim().to_string())
                .filter(|v| !v.is_empty())
        };
        let bool_flag = |k: &str, default_val: bool| {
            get(k)
                .map(|v| matches!(v.trim().to_ascii_lowercase().as_str(), "1" | "true" | "yes"))
                .unwrap_or(default_val)
        };

        let host = non_empty("MULVERSE_HOST").unwrap_or_else(|| "127.0.0.1".to_string());
        let is_loopback_host = matches!(host.as_str(), "127.0.0.1" | "localhost" | "::1" | "[::1]");
        let allowed_origins = non_empty("MULVERSE_ALLOWED_ORIGINS")
            .map(|raw| {
                raw.split(',')
                    .map(|s| s.trim().trim_end_matches('/').to_string())
                    .filter(|s| !s.is_empty())
                    .collect::<Vec<_>>()
            })
            .filter(|v| !v.is_empty())
            .unwrap_or_else(|| {
                vec![
                    "http://127.0.0.1:3000".to_string(),
                    "http://localhost:3000".to_string(),
                    "http://127.0.0.1:3001".to_string(),
                    "http://localhost:3001".to_string(),
                    "http://127.0.0.1:5173".to_string(),
                    "http://localhost:5173".to_string(),
                    "http://127.0.0.1:4173".to_string(),
                    "http://localhost:4173".to_string(),
                ]
            });

        Self {
            host,
            port: non_empty("MULVERSE_PORT")
                .and_then(|v| v.parse().ok())
                .unwrap_or(8080),
            database_url: non_empty("MULVERSE_DATABASE_URL").expect(
                "MULVERSE_DATABASE_URL must be set to a PostgreSQL connection string (or defined in apps/platform/.env)",
            ),
            signing_key_dir: non_empty("MULVERSE_SIGNING_KEY_DIR")
                .unwrap_or_else(|| "./keys".to_string()),
            artifact_storage_dir: non_empty("MULVERSE_ARTIFACT_STORAGE_DIR")
                .unwrap_or_else(|| "./artifact-storage".to_string()),
            artifact_storage_provider: non_empty("MULVERSE_ARTIFACT_STORAGE_PROVIDER")
                .unwrap_or_else(|| "local".to_string())
                .to_ascii_lowercase(),
            artifact_staging_dir: non_empty("MULVERSE_ARTIFACT_STAGING_DIR")
                .unwrap_or_else(|| "./artifact-staging".to_string()),
            cloudflare_account_id: non_empty("CLOUDFLARE_ACCOUNT_ID"),
            cloudflare_r2_bucket: non_empty("CLOUDFLARE_R2_BUCKET"),
            cloudflare_r2_access_key_id: non_empty("CLOUDFLARE_R2_ACCESS_KEY_ID"),
            cloudflare_r2_secret_access_key: non_empty("CLOUDFLARE_R2_SECRET_ACCESS_KEY"),
            cloudflare_r2_public_base_url: non_empty("CLOUDFLARE_R2_PUBLIC_BASE_URL")
                .unwrap_or_else(|| "https://updates.mulverse.com".to_string())
                .trim_end_matches('/')
                .to_string(),
            release_api_token: non_empty("MULVERSE_RELEASE_API_TOKEN"),
            public_base_url: non_empty("MULVERSE_PUBLIC_BASE_URL")
                .unwrap_or_else(|| "https://api.mulverse.com".to_string())
                .trim_end_matches('/')
                .to_string(),
            google_client_id: non_empty("GOOGLE_CLIENT_ID"),
            google_client_secret: non_empty("GOOGLE_CLIENT_SECRET"),
            google_redirect_uri: non_empty("GOOGLE_REDIRECT_URI"),
            auth_challenge_secret: non_empty("MULVERSE_AUTH_CHALLENGE_SECRET")
                .unwrap_or_else(|| uuid::Uuid::new_v4().to_string()),
            commerce_encryption_key: non_empty("MULVERSE_COMMERCE_ENCRYPTION_KEY"),
            commerce_encryption_key_version: non_empty("MULVERSE_COMMERCE_ENCRYPTION_KEY_VERSION")
                .and_then(|v| v.parse::<i32>().ok())
                .filter(|v| *v > 0)
                .unwrap_or(1),
            commerce_encryption_keys: non_empty("MULVERSE_COMMERCE_ENCRYPTION_KEYS"),
            commerce_require_mfa: bool_flag("MULVERSE_COMMERCE_REQUIRE_MFA", true),
            admin_loopback_only: bool_flag("MULVERSE_ADMIN_LOOPBACK_ONLY", is_loopback_host),
            allowed_origins,
            commerce_sync_enabled: bool_flag("MULVERSE_COMMERCE_SYNC_ENABLED", true),
            commerce_sync_tick_secs: non_empty("MULVERSE_COMMERCE_SYNC_TICK_SECS")
                .and_then(|v| v.parse::<u64>().ok())
                .map(|s| s.clamp(5, 3600))
                .unwrap_or(30),
            commerce_allow_loopback_suppliers: bool_flag(
                "MULVERSE_COMMERCE_ALLOW_LOOPBACK_SUPPLIERS",
                false,
            ),
        }
    }
}

fn read_local_dotenv_map() -> HashMap<String, String> {
    let mut map = HashMap::new();
    let candidates = [
        PathBuf::from(".env"),
        PathBuf::from("apps/platform/.env"),
        PathBuf::from(env!("CARGO_MANIFEST_DIR")).join(".env"),
    ];
    for path in candidates {
        if let Ok(content) = std::fs::read_to_string(path) {
            parse_dotenv_into(&content, &mut map);
            break;
        }
    }
    map
}

fn parse_dotenv_into(content: &str, out: &mut HashMap<String, String>) {
    for raw_line in content.lines() {
        let trimmed = raw_line.trim();
        if trimmed.is_empty() || trimmed.starts_with('#') {
            continue;
        }
        let line = trimmed.strip_prefix("export ").unwrap_or(trimmed).trim();
        let Some((key_raw, val_raw)) = line.split_once('=') else {
            continue;
        };
        let key = key_raw.trim();
        if key.is_empty() {
            continue;
        }
        let val_trimmed = val_raw.trim();
        let unquoted = if val_trimmed.len() >= 2
            && ((val_trimmed.starts_with('"') && val_trimmed.ends_with('"'))
                || (val_trimmed.starts_with('\'') && val_trimmed.ends_with('\'')))
        {
            &val_trimmed[1..val_trimmed.len() - 1]
        } else {
            val_trimmed
        };
        out.entry(key.to_owned())
            .or_insert_with(|| unquoted.to_owned());
    }
}
