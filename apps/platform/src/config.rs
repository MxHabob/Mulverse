/// Application configuration loaded from environment variables.
pub struct AppConfig {
    pub host: String,
    pub port: u16,
    pub database_url: String,
    /// Directory where signing key material is stored (encrypted at rest).
    pub signing_key_dir: String,
}

impl AppConfig {
    pub fn from_env() -> Self {
        Self {
            host: std::env::var("MULVERSE_HOST").unwrap_or_else(|_| "0.0.0.0".to_string()),
            port: std::env::var("MULVERSE_PORT")
                .ok()
                .and_then(|v| v.parse().ok())
                .unwrap_or(3100),
            database_url: std::env::var("MULVERSE_DATABASE_URL")
                .unwrap_or_else(|_| "sqlite:mulverse_platform.db?mode=rwc".to_string()),
            signing_key_dir: std::env::var("MULVERSE_SIGNING_KEY_DIR")
                .unwrap_or_else(|_| "./keys".to_string()),
        }
    }
}
