use chrono::{Duration, Utc};
use serde::{Deserialize, Serialize};
use std::sync::Arc;
use uuid::Uuid;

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

    fn hash_password(password: &str) -> String {
        blake3::hash(password.as_bytes()).to_hex().to_string()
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

        let password_hash = req.password.as_deref().map(Self::hash_password);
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
        let email = req.email.trim().to_lowercase();
        let user = self
            .user_repo
            .find_by_email(&email)
            .await?
            .ok_or_else(|| AppError::unauthorized("Invalid credentials"))?;

        if user.status != UserStatus::Active {
            return Err(AppError::forbidden("User account is not active"));
        }

        if let Some(expected_hash) = &user.password_hash {
            let provided = req.password.as_deref().unwrap_or("");
            if Self::hash_password(provided) != *expected_hash {
                return Err(AppError::unauthorized("Invalid credentials"));
            }
        }

        let session_raw_token = format!("sess_{}_{}", Uuid::new_v4(), Uuid::new_v4());
        let token_hash = Self::hash_token(&session_raw_token);
        let now = Utc::now();
        let expires_at = now + Duration::days(30);

        let session = UserSession {
            id: Uuid::new_v4(),
            user_id: user.id,
            token_hash,
            device_info: req.device_info,
            ip_address: req.ip_address.clone(),
            user_agent: req.user_agent,
            is_revoked: false,
            expires_at,
            created_at: now,
            last_active_at: now,
        };

        self.user_repo.create_session(&session).await?;

        // Update user last login
        let mut updated_user = user.clone();
        updated_user.last_login_at = Some(now);
        updated_user.last_login_ip = req.ip_address;
        let _ = self.user_repo.update(&updated_user).await;

        Ok(LoginResponse {
            user,
            session_token: session_raw_token,
            expires_at: expires_at.to_rfc3339(),
        })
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

        let _ = self.user_repo.update_session_activity(session.id).await;

        Ok(user)
    }

    pub async fn get_user(&self, id: Uuid) -> Result<User> {
        self.user_repo
            .find_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("User", id.to_string()))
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
}
