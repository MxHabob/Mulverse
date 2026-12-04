use argon2::password_hash::SaltString;
use argon2::{Algorithm, Argon2, Params, PasswordHash, PasswordHasher, PasswordVerifier, Version};
use chrono::{Duration, Utc};
use serde::{Deserialize, Serialize};
use std::sync::Arc;
use subtle::ConstantTimeEq;
use uuid::Uuid;

use crate::application::totp;
use crate::domain::audit::{AuditEvent, AuditRepository};
use crate::domain::users::{User, UserRepository, UserSession, UserStatus};
use crate::error::{AppError, Result};

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct CreateUserRequest {
    pub email: String,
    pub password: Option<String>,
    pub first_name: String,
    pub last_name: String,
    pub phone_number: Option<String>,
    pub locale: Option<String>,
    pub timezone: Option<String>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct UpdateUserRequest {
    pub email: Option<String>,
    pub password: Option<String>,
    pub first_name: Option<String>,
    pub last_name: Option<String>,
    pub display_name: Option<String>,
    pub avatar_url: Option<String>,
    pub phone_number: Option<String>,
    pub locale: Option<String>,
    pub timezone: Option<String>,
    pub status: Option<UserStatus>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct LoginRequest {
    pub email: String,
    pub password: Option<String>,
    pub device_info: Option<String>,
    pub ip_address: Option<String>,
    pub user_agent: Option<String>,
}

#[derive(Debug, Serialize, utoipa::ToSchema)]
pub struct LoginResponse {
    pub user: User,
    pub session_token: String,
    pub expires_at: String,
    pub mfa_required: bool,
    pub mfa_challenge_token: Option<String>,
}

#[derive(Debug, Serialize, utoipa::ToSchema)]
pub struct MfaSetupResponse {
    pub secret: String,
    pub otpauth_uri: String,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct MfaCodeRequest {
    pub code: String,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct MfaChallengeRequest {
    pub challenge_token: String,
    pub code: String,
    pub device_info: Option<String>,
    pub ip_address: Option<String>,
    pub user_agent: Option<String>,
}

#[derive(Debug, Serialize, utoipa::ToSchema)]
pub struct GoogleOAuthUrlResponse {
    pub configured: bool,
    pub authorize_url: Option<String>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct GoogleOAuthCallbackRequest {
    pub code: String,
    pub state: Option<String>,
    pub redirect_uri: Option<String>,
    pub device_info: Option<String>,
    pub ip_address: Option<String>,
    pub user_agent: Option<String>,
}

pub struct UserService {
    user_repo: Arc<dyn UserRepository>,
    audit_repo: Arc<dyn AuditRepository>,
}

impl UserService {
    pub fn new(user_repo: Arc<dyn UserRepository>, audit_repo: Arc<dyn AuditRepository>) -> Self {
        Self {
            user_repo,
            audit_repo,
        }
    }

    /// Hash a password using Argon2id with a fresh random 128-bit salt (PHC string format).
    pub fn hash_password(password: &str) -> Result<String> {
        let mut salt_bytes = [0u8; 16];
        rand::RngCore::fill_bytes(&mut rand::rngs::OsRng, &mut salt_bytes);
        let salt = SaltString::encode_b64(&salt_bytes)
            .map_err(|e| AppError::Internal(format!("Salt generation error: {e}")))?;
        let argon2 = Argon2::new(Algorithm::Argon2id, Version::V0x13, Params::DEFAULT);
        argon2
            .hash_password(password.as_bytes(), &salt)
            .map(|h| h.to_string())
            .map_err(|e| AppError::Internal(format!("Argon2id password hash error: {e}")))
    }

    /// Verifies a password against either Argon2id PHC hashes or legacy BLAKE3 hex digests.
    /// Returns `(is_valid, needs_rehash_to_argon2id)` so legacy accounts upgrade transparently on login.
    pub fn verify_password_with_upgrade(password: &str, stored_hash: &str) -> (bool, bool) {
        if stored_hash.starts_with("$argon2") {
            let Ok(parsed) = PasswordHash::new(stored_hash) else {
                return (false, false);
            };
            let ok = Argon2::default()
                .verify_password(password.as_bytes(), &parsed)
                .is_ok();
            let needs_upgrade = ok && !stored_hash.starts_with("$argon2id$");
            return (ok, needs_upgrade);
        }

        // Backward-compatibility path for legacy unsalted 64-char hex BLAKE3 hashes
        if stored_hash.len() == 64 && stored_hash.bytes().all(|b| b.is_ascii_hexdigit()) {
            let legacy_digest = blake3::hash(password.as_bytes()).to_hex().to_string();
            let ok = legacy_digest
                .as_bytes()
                .ct_eq(stored_hash.as_bytes())
                .unwrap_u8()
                == 1;
            return (ok, ok);
        }

        (false, false)
    }

    fn hash_token(token: &str) -> String {
        blake3::hash(token.as_bytes()).to_hex().to_string()
    }

    pub async fn create_user(&self, req: CreateUserRequest) -> Result<User> {
        let email = req.email.trim().to_lowercase();
        if email.is_empty() || !email.contains('@') {
            return Err(AppError::validation("Invalid email address"));
        }

        if self.user_repo.find_by_email(&email).await?.is_some() {
            return Err(AppError::conflict(format!(
                "User with email '{email}' already exists"
            )));
        }

        let password_hash = req
            .password
            .as_deref()
            .map(Self::hash_password)
            .transpose()?;
        let now = Utc::now();

        let user = User {
            id: Uuid::new_v4(),
            email,
            password_hash,
            first_name: req.first_name.trim().to_string(),
            last_name: req.last_name.trim().to_string(),
            display_name: Some(format!(
                "{} {}",
                req.first_name.trim(),
                req.last_name.trim()
            )),
            avatar_url: None,
            phone_number: req.phone_number,
            status: UserStatus::Active,
            email_verified: false,
            mfa_enabled: false,
            mfa_secret: None,
            locale: req.locale.unwrap_or_else(|| "en".to_string()),
            timezone: req.timezone.unwrap_or_else(|| "UTC".to_string()),
            last_login_at: None,
            last_login_ip: None,
            created_at: now,
            updated_at: now,
        };

        self.user_repo.create(&user).await?;

        let audit = AuditEvent::new("USER_CREATED", "User", user.id.to_string(), "CREATE")
            .with_details(format!("Created user account {}", user.email));
        let _ = self.audit_repo.create(&audit).await;

        Ok(user)
    }

    pub async fn login(&self, req: LoginRequest) -> Result<LoginResponse> {
        self.login_with_mfa(req, "").await
    }

    pub async fn login_with_mfa(
        &self,
        req: LoginRequest,
        challenge_secret: &str,
    ) -> Result<LoginResponse> {
        let email = req.email.trim().to_lowercase();
        let user = self
            .user_repo
            .find_by_email(&email)
            .await?
            .ok_or_else(|| AppError::unauthorized("Invalid credentials"))?;

        if user.status != UserStatus::Active {
            return Err(AppError::forbidden("User account is not active"));
        }

        let Some(expected_hash) = user.password_hash.as_deref() else {
            return Err(AppError::unauthorized(
                "Account password is not initialized. Set your password via commerce_cli admin-password first.",
            ));
        };

        let provided = req.password.as_deref().unwrap_or("");
        let (is_valid, needs_upgrade) = Self::verify_password_with_upgrade(provided, expected_hash);
        if !is_valid {
            return Err(AppError::unauthorized("Invalid credentials"));
        }

        let mut user = user;
        if needs_upgrade {
            let upgraded = Self::hash_password(provided)?;
            user.password_hash = Some(upgraded);
            user.updated_at = Utc::now();
            self.user_repo.update(&user).await?;
            let audit = AuditEvent::new(
                "USER_PASSWORD_UPGRADED",
                "User",
                user.id.to_string(),
                "UPDATE",
            )
            .with_details("Upgraded legacy password digest to Argon2id on login");
            let _ = self.audit_repo.create(&audit).await;
        }

        if user.mfa_enabled && !challenge_secret.is_empty() {
            let challenge_token =
                totp::sign_ephemeral_token(challenge_secret, &format!("mfa:{}", user.id), 300);
            return Ok(LoginResponse {
                user,
                session_token: String::new(),
                expires_at: String::new(),
                mfa_required: true,
                mfa_challenge_token: Some(challenge_token),
            });
        }

        self.issue_session(user, req.device_info, req.ip_address, req.user_agent)
            .await
    }

    async fn issue_session(
        &self,
        user: User,
        device_info: Option<String>,
        ip_address: Option<String>,
        user_agent: Option<String>,
    ) -> Result<LoginResponse> {
        let session_raw_token = format!("sess_{}_{}", Uuid::new_v4(), Uuid::new_v4());
        let token_hash = Self::hash_token(&session_raw_token);
        let now = Utc::now();
        let expires_at = now + Duration::days(30);

        let session = UserSession {
            id: Uuid::new_v4(),
            user_id: user.id,
            token_hash,
            device_info,
            ip_address: ip_address.clone(),
            user_agent,
            is_revoked: false,
            expires_at,
            created_at: now,
            last_active_at: now,
        };

        self.user_repo.create_session(&session).await?;

        let mut updated_user = user.clone();
        updated_user.last_login_at = Some(now);
        updated_user.last_login_ip = ip_address;
        let _ = self.user_repo.update(&updated_user).await;

        Ok(LoginResponse {
            user,
            session_token: session_raw_token,
            expires_at: expires_at.to_rfc3339(),
            mfa_required: false,
            mfa_challenge_token: None,
        })
    }

    pub async fn setup_mfa(&self, user_id: Uuid) -> Result<MfaSetupResponse> {
        let mut user = self.get_user(user_id).await?;
        let secret = totp::generate_secret();
        let otpauth_uri = totp::otpauth_uri("Mulverse", &user.email, &secret);
        user.mfa_secret = Some(secret.clone());
        user.updated_at = Utc::now();
        self.user_repo.update(&user).await?;
        Ok(MfaSetupResponse {
            secret,
            otpauth_uri,
        })
    }

    pub async fn verify_and_enable_mfa(&self, user_id: Uuid, code: &str) -> Result<User> {
        let mut user = self.get_user(user_id).await?;
        let secret = user
            .mfa_secret
            .as_deref()
            .ok_or_else(|| AppError::validation("MFA setup has not been initiated"))?;
        if !totp::verify_totp(secret, code) {
            return Err(AppError::validation("Invalid 2FA verification code"));
        }
        user.mfa_enabled = true;
        user.updated_at = Utc::now();
        self.user_repo.update(&user).await?;

        let audit = AuditEvent::new("MFA_ENABLED", "User", user.id.to_string(), "UPDATE")
            .with_details(format!("Enabled 2FA for user {}", user.email));
        let _ = self.audit_repo.create(&audit).await;
        Ok(user)
    }

    pub async fn disable_mfa(&self, user_id: Uuid, code: &str) -> Result<User> {
        let mut user = self.get_user(user_id).await?;
        if let Some(secret) = user.mfa_secret.as_deref() {
            if !totp::verify_totp(secret, code) {
                return Err(AppError::validation("Invalid 2FA verification code"));
            }
        }
        user.mfa_enabled = false;
        user.mfa_secret = None;
        user.updated_at = Utc::now();
        self.user_repo.update(&user).await?;

        let audit = AuditEvent::new("MFA_DISABLED", "User", user.id.to_string(), "UPDATE")
            .with_details(format!("Disabled 2FA for user {}", user.email));
        let _ = self.audit_repo.create(&audit).await;
        Ok(user)
    }

    pub async fn verify_mfa_challenge(
        &self,
        req: MfaChallengeRequest,
        challenge_secret: &str,
    ) -> Result<LoginResponse> {
        let payload = totp::verify_ephemeral_token(challenge_secret, &req.challenge_token)
            .ok_or_else(|| AppError::unauthorized("Invalid or expired MFA challenge"))?;
        let user_id_str = payload
            .strip_prefix("mfa:")
            .ok_or_else(|| AppError::unauthorized("Invalid MFA challenge"))?;
        let user_id = Uuid::parse_str(user_id_str)
            .map_err(|_| AppError::unauthorized("Invalid MFA challenge"))?;
        let user = self.get_user(user_id).await?;
        if user.status != UserStatus::Active {
            return Err(AppError::forbidden("User account is not active"));
        }
        let secret = user
            .mfa_secret
            .as_deref()
            .ok_or_else(|| AppError::unauthorized("MFA is not configured"))?;
        if !totp::verify_totp(secret, &req.code) {
            return Err(AppError::unauthorized("Invalid 2FA verification code"));
        }
        self.issue_session(user, req.device_info, req.ip_address, req.user_agent)
            .await
    }

    pub async fn logout(&self, raw_token: &str) -> Result<()> {
        let token_hash = Self::hash_token(raw_token);
        if let Some(session) = self
            .user_repo
            .find_session_by_token_hash(&token_hash)
            .await?
        {
            self.user_repo.revoke_session(session.id).await?;
        }
        Ok(())
    }

    pub async fn list_sessions(&self, user_id: Uuid) -> Result<Vec<UserSession>> {
        self.user_repo.list_sessions_by_user(user_id).await
    }

    pub async fn revoke_user_session(&self, user_id: Uuid, session_id: Uuid) -> Result<()> {
        let sessions = self.user_repo.list_sessions_by_user(user_id).await?;
        if !sessions.iter().any(|s| s.id == session_id) {
            return Err(AppError::not_found("UserSession", session_id.to_string()));
        }
        self.user_repo.revoke_session(session_id).await
    }

    pub async fn login_oauth_user(
        &self,
        email: &str,
        avatar_url: Option<String>,
        challenge_secret: &str,
        device_info: Option<String>,
        ip_address: Option<String>,
        user_agent: Option<String>,
    ) -> Result<LoginResponse> {
        let normalized_email = email.trim().to_lowercase();
        let mut user = self
            .user_repo
            .find_by_email(&normalized_email)
            .await?
            .ok_or_else(|| {
                AppError::forbidden(
                    "No platform account exists for this email. Contact your administrator.",
                )
            })?;

        if user.status != UserStatus::Active {
            return Err(AppError::forbidden("User account is not active"));
        }

        if !user.email_verified || (avatar_url.is_some() && user.avatar_url != avatar_url) {
            user.email_verified = true;
            if avatar_url.is_some() {
                user.avatar_url = avatar_url;
            }
            user.updated_at = Utc::now();
            let _ = self.user_repo.update(&user).await;
        }

        if user.mfa_enabled && !challenge_secret.is_empty() {
            let challenge_token =
                totp::sign_ephemeral_token(challenge_secret, &format!("mfa:{}", user.id), 300);
            return Ok(LoginResponse {
                user,
                session_token: String::new(),
                expires_at: String::new(),
                mfa_required: true,
                mfa_challenge_token: Some(challenge_token),
            });
        }

        self.issue_session(user, device_info, ip_address, user_agent)
            .await
    }

    pub async fn validate_session(&self, raw_token: &str) -> Result<User> {
        let token_hash = Self::hash_token(raw_token);
        let session = self
            .user_repo
            .find_session_by_token_hash(&token_hash)
            .await?
            .ok_or_else(|| AppError::unauthorized("Invalid or expired session"))?;

        if Utc::now() > session.expires_at {
            return Err(AppError::unauthorized("Session has expired"));
        }

        let user = self
            .user_repo
            .find_by_id(session.user_id)
            .await?
            .ok_or_else(|| AppError::unauthorized("User not found"))?;

        if user.status != UserStatus::Active {
            return Err(AppError::forbidden("User account is not active"));
        }

        let _ = self.user_repo.update_session_activity(session.id).await;

        Ok(user)
    }

    pub async fn get_user(&self, id: Uuid) -> Result<User> {
        self.user_repo
            .find_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("User", id.to_string()))
    }

    pub async fn find_user_by_email(&self, email: &str) -> Result<Option<User>> {
        let email = email.trim().to_lowercase();
        self.user_repo.find_by_email(&email).await
    }

    pub async fn get_user_by_email(&self, email: &str) -> Result<User> {
        let email = email.trim().to_lowercase();
        self.user_repo
            .find_by_email(&email)
            .await?
            .ok_or_else(|| AppError::not_found("User", email))
    }

    pub async fn list_users(&self, limit: Option<i64>, offset: Option<i64>) -> Result<Vec<User>> {
        self.user_repo
            .list_all(limit.unwrap_or(50), offset.unwrap_or(0))
            .await
    }

    pub async fn update_user(&self, id: Uuid, req: UpdateUserRequest) -> Result<User> {
        let mut user = self.get_user(id).await?;

        if let Some(email) = req.email {
            let normalized = email.trim().to_lowercase();
            if normalized.is_empty() || !normalized.contains('@') {
                return Err(AppError::validation("Invalid email address"));
            }
            if normalized != user.email {
                if let Some(existing) = self.user_repo.find_by_email(&normalized).await? {
                    if existing.id != user.id {
                        return Err(AppError::conflict(format!(
                            "User with email '{normalized}' already exists"
                        )));
                    }
                }
                user.email = normalized;
            }
        }
        if let Some(password) = req.password {
            let trimmed = password.trim();
            if !trimmed.is_empty() {
                if trimmed.len() < 8 {
                    return Err(AppError::validation(
                        "Password must be at least 8 characters",
                    ));
                }
                user.password_hash = Some(Self::hash_password(trimmed)?);
            }
        }
        if let Some(first_name) = req.first_name {
            user.first_name = first_name.trim().to_string();
        }
        if let Some(last_name) = req.last_name {
            user.last_name = last_name.trim().to_string();
        }
        if let Some(display_name) = req.display_name {
            user.display_name = Some(display_name);
        }
        if req.avatar_url.is_some() {
            user.avatar_url = req.avatar_url;
        }
        if req.phone_number.is_some() {
            user.phone_number = req.phone_number;
        }
        if let Some(locale) = req.locale {
            user.locale = locale;
        }
        if let Some(timezone) = req.timezone {
            user.timezone = timezone;
        }
        if let Some(status) = req.status {
            user.status = status;
        }
        user.updated_at = Utc::now();

        self.user_repo.update(&user).await?;

        let audit = AuditEvent::new("USER_UPDATED", "User", user.id.to_string(), "UPDATE")
            .with_details(format!("Updated user account {}", user.email));
        let _ = self.audit_repo.create(&audit).await;

        Ok(user)
    }

    pub async fn delete_user(&self, id: Uuid) -> Result<()> {
        let user = self.get_user(id).await?;
        self.user_repo.delete(id).await?;

        let audit = AuditEvent::new("USER_DELETED", "User", id.to_string(), "DELETE")
            .with_details(format!("Deleted user account {}", user.email));
        let _ = self.audit_repo.create(&audit).await;

        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::application::commerce::tests::InMemoryAuditRepo;
    use std::sync::Mutex;

    struct InMemoryUserRepo {
        users: Mutex<Vec<User>>,
        sessions: Mutex<Vec<UserSession>>,
    }

    impl InMemoryUserRepo {
        fn new(users: Vec<User>) -> Self {
            Self {
                users: Mutex::new(users),
                sessions: Mutex::new(Vec::new()),
            }
        }
    }

    #[async_trait::async_trait]
    impl UserRepository for InMemoryUserRepo {
        async fn create(&self, user: &User) -> Result<()> {
            self.users.lock().unwrap().push(user.clone());
            Ok(())
        }
        async fn find_by_id(&self, id: Uuid) -> Result<Option<User>> {
            Ok(self
                .users
                .lock()
                .unwrap()
                .iter()
                .find(|u| u.id == id)
                .cloned())
        }
        async fn find_by_email(&self, email: &str) -> Result<Option<User>> {
            Ok(self
                .users
                .lock()
                .unwrap()
                .iter()
                .find(|u| u.email == email)
                .cloned())
        }
        async fn list_all(&self, _limit: i64, _offset: i64) -> Result<Vec<User>> {
            Ok(self.users.lock().unwrap().clone())
        }
        async fn update(&self, user: &User) -> Result<()> {
            let mut guard = self.users.lock().unwrap();
            if let Some(slot) = guard.iter_mut().find(|u| u.id == user.id) {
                *slot = user.clone();
            }
            Ok(())
        }
        async fn delete(&self, id: Uuid) -> Result<()> {
            self.users.lock().unwrap().retain(|u| u.id != id);
            Ok(())
        }
        async fn create_session(&self, session: &UserSession) -> Result<()> {
            self.sessions.lock().unwrap().push(session.clone());
            Ok(())
        }
        async fn find_session_by_token_hash(
            &self,
            token_hash: &str,
        ) -> Result<Option<UserSession>> {
            Ok(self
                .sessions
                .lock()
                .unwrap()
                .iter()
                .find(|s| s.token_hash == token_hash)
                .cloned())
        }
        async fn list_sessions_by_user(&self, user_id: Uuid) -> Result<Vec<UserSession>> {
            Ok(self
                .sessions
                .lock()
                .unwrap()
                .iter()
                .filter(|s| s.user_id == user_id)
                .cloned()
                .collect())
        }
        async fn revoke_session(&self, _id: Uuid) -> Result<()> {
            Ok(())
        }
        async fn update_session_activity(&self, _id: Uuid) -> Result<()> {
            Ok(())
        }
    }

    fn base_user(password_hash: Option<String>) -> User {
        let now = Utc::now();
        User {
            id: Uuid::new_v4(),
            email: "admin@mulverse.com".to_string(),
            password_hash,
            first_name: "Admin".to_string(),
            last_name: "User".to_string(),
            display_name: Some("Admin User".to_string()),
            avatar_url: None,
            phone_number: None,
            status: UserStatus::Active,
            email_verified: true,
            mfa_enabled: false,
            mfa_secret: None,
            locale: "en".to_string(),
            timezone: "UTC".to_string(),
            last_login_at: None,
            last_login_ip: None,
            created_at: now,
            updated_at: now,
        }
    }

    #[test]
    fn hashes_passwords_with_salted_argon2id() {
        let h1 = UserService::hash_password("CorrectHorseBatteryStaple!").unwrap();
        let h2 = UserService::hash_password("CorrectHorseBatteryStaple!").unwrap();
        assert!(h1.starts_with("$argon2id$"));
        assert!(h2.starts_with("$argon2id$"));
        assert_ne!(h1, h2);

        let (valid, needs_upgrade) =
            UserService::verify_password_with_upgrade("CorrectHorseBatteryStaple!", &h1);
        assert!(valid);
        assert!(!needs_upgrade);

        let (bad, _) = UserService::verify_password_with_upgrade("wrong", &h1);
        assert!(!bad);
    }

    #[tokio::test]
    async fn upgrades_legacy_blake3_hash_to_argon2id_on_login_and_rejects_uninitialized() {
        // 1. Account with password_hash = None must fail closed
        let uninit_repo = Arc::new(InMemoryUserRepo::new(vec![base_user(None)]));
        let svc_uninit = UserService::new(uninit_repo, Arc::new(InMemoryAuditRepo::new()));
        let err = svc_uninit
            .login(LoginRequest {
                email: "admin@mulverse.com".to_string(),
                password: Some("anything".to_string()),
                device_info: None,
                ip_address: None,
                user_agent: None,
            })
            .await
            .unwrap_err();
        assert!(err.to_string().contains("not initialized"));

        // 2. Legacy BLAKE3 hash logs in cleanly and is transparently rehashed to Argon2id
        let legacy_hash = blake3::hash(b"LegacyStrongPass!2026").to_hex().to_string();
        let repo = Arc::new(InMemoryUserRepo::new(vec![base_user(Some(legacy_hash))]));
        let svc = UserService::new(repo.clone(), Arc::new(InMemoryAuditRepo::new()));
        let res = svc
            .login(LoginRequest {
                email: "admin@mulverse.com".to_string(),
                password: Some("LegacyStrongPass!2026".to_string()),
                device_info: None,
                ip_address: None,
                user_agent: None,
            })
            .await
            .unwrap();
        assert!(!res.session_token.is_empty());

        let stored = repo
            .find_by_email("admin@mulverse.com")
            .await
            .unwrap()
            .unwrap();
        assert!(stored.password_hash.unwrap().starts_with("$argon2id$"));
    }

    #[tokio::test]
    async fn mfa_challenge_flow_and_session_validation_work() {
        let user_id = Uuid::new_v4();
        let mut user = base_user(Some(UserService::hash_password("MfaStrongPass!2026").unwrap()));
        user.id = user_id;
        let repo = Arc::new(InMemoryUserRepo::new(vec![user]));
        let svc = UserService::new(repo.clone(), Arc::new(InMemoryAuditRepo::new()));

        let setup = svc.setup_mfa(user_id).await.unwrap();
        let code = totp::current_totp_code_for_test(&setup.secret);
        let enabled_user = svc.verify_and_enable_mfa(user_id, &code).await.unwrap();
        assert!(enabled_user.mfa_enabled);

        let challenge_secret = "test-mfa-challenge-secret";
        let login_res = svc
            .login_with_mfa(
                LoginRequest {
                    email: "admin@mulverse.com".to_string(),
                    password: Some("MfaStrongPass!2026".to_string()),
                    device_info: Some("Mulverse Commerce".to_string()),
                    ip_address: None,
                    user_agent: None,
                },
                challenge_secret,
            )
            .await
            .unwrap();
        assert!(login_res.mfa_required);
        assert!(login_res.session_token.is_empty());
        let challenge_token = login_res.mfa_challenge_token.unwrap();

        let code2 = totp::current_totp_code_for_test(&setup.secret);
        let verified = svc
            .verify_mfa_challenge(
                MfaChallengeRequest {
                    challenge_token,
                    code: code2,
                    device_info: Some("Mulverse Commerce".to_string()),
                    ip_address: None,
                    user_agent: None,
                },
                challenge_secret,
            )
            .await
            .unwrap();
        assert!(!verified.mfa_required);
        assert!(!verified.session_token.is_empty());

        let validated_user = svc.validate_session(&verified.session_token).await.unwrap();
        assert_eq!(validated_user.id, user_id);
        assert!(validated_user.mfa_enabled);
    }
}
