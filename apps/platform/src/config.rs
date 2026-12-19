/// Application configuration loaded from environment variables.
pub struct AppConfig {
    pub host: String,
    pub port: u16,
    pub database_url: String,
    /// Directory where signing key material is stored (encrypted at rest).
    pub signing_key_dir: String,
    /// Persistent directory where local release artifacts are stored.
    pub artifact_storage_dir: String,
    pub cloudflare_api_token: Option<String>,
    pub cloudflare_zone_id: Option<String>,
    pub orbis_lan_base_domain: String,
    /// Bearer token used by release automation.
    pub release_api_token: Option<String>,
    /// Public HTTPS origin used in Tauri updater download URLs.
    pub public_base_url: String,
    pub google_client_id: Option<String>,
    pub google_client_secret: Option<String>,
    pub google_redirect_uri: Option<String>,
    pub auth_challenge_secret: String,
}

impl AppConfig {
    pub fn from_env() -> Self {
        Self {
            host: std::env::var("MULVERSE_HOST").unwrap_or_else(|_| "0.0.0.0".to_string()),
            port: std::env::var("MULVERSE_PORT")
                .ok()
                .and_then(|v| v.parse().ok())
                .unwrap_or(8080),
            database_url: std::env::var("MULVERSE_DATABASE_URL")
                .expect("MULVERSE_DATABASE_URL must be set to a PostgreSQL connection string"),
            signing_key_dir: std::env::var("MULVERSE_SIGNING_KEY_DIR")
                .unwrap_or_else(|_| "./keys".to_string()),
            artifact_storage_dir: std::env::var("MULVERSE_ARTIFACT_STORAGE_DIR")
                .unwrap_or_else(|_| "./artifact-storage".to_string()),
            cloudflare_api_token: std::env::var("CLOUDFLARE_API_TOKEN")
                .ok()
                .filter(|v| !v.trim().is_empty()),
            cloudflare_zone_id: std::env::var("CLOUDFLARE_ZONE_ID")
                .ok()
                .filter(|v| !v.trim().is_empty()),
            orbis_lan_base_domain: std::env::var("ORBIS_LAN_BASE_DOMAIN")
                .unwrap_or_else(|_| "lan.mulverse.com".to_string())
                .trim()
                .trim_start_matches("*.")
                .trim_matches('.')
                .to_ascii_lowercase(),
            release_api_token: std::env::var("MULVERSE_RELEASE_API_TOKEN").ok(),
            public_base_url: std::env::var("MULVERSE_PUBLIC_BASE_URL")
                .unwrap_or_else(|_| "https://api.mulverse.com".to_string())
                .trim_end_matches('/')
                .to_string(),
            google_client_id: std::env::var("GOOGLE_CLIENT_ID")
                .ok()
                .filter(|v| !v.trim().is_empty()),
            google_client_secret: std::env::var("GOOGLE_CLIENT_SECRET")
                .ok()
                .filter(|v| !v.trim().is_empty()),
            google_redirect_uri: std::env::var("GOOGLE_REDIRECT_URI")
                .ok()
                .filter(|v| !v.trim().is_empty()),
            auth_challenge_secret: std::env::var("MULVERSE_AUTH_CHALLENGE_SECRET")
                .unwrap_or_else(|_| uuid::Uuid::new_v4().to_string()),
        }
    }
}
