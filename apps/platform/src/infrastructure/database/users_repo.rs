use crate::domain::users::*;
use crate::error::Result;
use sqlx::PgPool;
use uuid::Uuid;

pub struct PgUserRepository {
    pool: PgPool,
}

impl PgUserRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }
}

fn parse_dt(s: &str) -> chrono::DateTime<chrono::Utc> {
    chrono::DateTime::parse_from_rfc3339(s)
        .map(|dt| dt.with_timezone(&chrono::Utc))
        .unwrap_or_else(|_| chrono::Utc::now())
}

fn parse_opt_dt(s: &Option<String>) -> Option<chrono::DateTime<chrono::Utc>> {
    s.as_ref().and_then(|v| {
        chrono::DateTime::parse_from_rfc3339(v)
            .ok()
            .map(|dt| dt.with_timezone(&chrono::Utc))
    })
}

#[async_trait::async_trait]
impl UserRepository for PgUserRepository {
    async fn create(&self, u: &User) -> Result<()> {
        sqlx::query(
            "INSERT INTO users (id, email, password_hash, first_name, last_name, display_name, avatar_url, phone_number, status, email_verified, mfa_enabled, mfa_secret, locale, timezone, last_login_at, last_login_ip, created_at, updated_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)"
        )
        .bind(u.id.to_string())
        .bind(&u.email)
        .bind(&u.password_hash)
        .bind(&u.first_name)
        .bind(&u.last_name)
        .bind(&u.display_name)
        .bind(&u.avatar_url)
        .bind(&u.phone_number)
        .bind(u.status.as_str())
        .bind(u.email_verified)
        .bind(u.mfa_enabled)
        .bind(&u.mfa_secret)
        .bind(&u.locale)
        .bind(&u.timezone)
        .bind(u.last_login_at.map(|v| v.to_rfc3339()))
        .bind(&u.last_login_ip)
        .bind(u.created_at.to_rfc3339())
        .bind(u.updated_at.to_rfc3339())
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    async fn find_by_id(&self, id: Uuid) -> Result<Option<User>> {
        let row = sqlx::query_as::<_, UserRow>("SELECT * FROM users WHERE id = $1")
            .bind(id.to_string())
            .fetch_optional(&self.pool)
            .await?;

        Ok(row.map(|r| r.into_domain()))
    }

    async fn find_by_email(&self, email: &str) -> Result<Option<User>> {
        let row = sqlx::query_as::<_, UserRow>("SELECT * FROM users WHERE email = $1")
            .bind(email)
            .fetch_optional(&self.pool)
            .await?;

        Ok(row.map(|r| r.into_domain()))
    }

    async fn list_all(&self, limit: i64, offset: i64) -> Result<Vec<User>> {
        let rows = sqlx::query_as::<_, UserRow>(
            "SELECT * FROM users ORDER BY created_at DESC LIMIT $1 OFFSET $2",
        )
        .bind(limit)
        .bind(offset)
        .fetch_all(&self.pool)
        .await?;

        Ok(rows.into_iter().map(|r| r.into_domain()).collect())
    }

    async fn update(&self, u: &User) -> Result<()> {
        sqlx::query(
            "UPDATE users SET email=$1, password_hash=$2, first_name=$3, last_name=$4, display_name=$5, avatar_url=$6, phone_number=$7, status=$8, email_verified=$9, mfa_enabled=$10, mfa_secret=$11, locale=$12, timezone=$13, last_login_at=$14, last_login_ip=$15, updated_at=$16 WHERE id=$17"
        )
        .bind(&u.email)
        .bind(&u.password_hash)
        .bind(&u.first_name)
        .bind(&u.last_name)
        .bind(&u.display_name)
        .bind(&u.avatar_url)
        .bind(&u.phone_number)
        .bind(u.status.as_str())
        .bind(u.email_verified)
        .bind(u.mfa_enabled)
        .bind(&u.mfa_secret)
        .bind(&u.locale)
        .bind(&u.timezone)
        .bind(u.last_login_at.map(|v| v.to_rfc3339()))
        .bind(&u.last_login_ip)
        .bind(u.updated_at.to_rfc3339())
        .bind(u.id.to_string())
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    async fn create_session(&self, s: &UserSession) -> Result<()> {
        sqlx::query(
            "INSERT INTO user_sessions (id, user_id, token_hash, device_info, ip_address, user_agent, is_revoked, expires_at, created_at, last_active_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)"
        )
        .bind(s.id.to_string())
        .bind(s.user_id.to_string())
        .bind(&s.token_hash)
        .bind(&s.device_info)
        .bind(&s.ip_address)
        .bind(&s.user_agent)
        .bind(s.is_revoked)
        .bind(s.expires_at.to_rfc3339())
        .bind(s.created_at.to_rfc3339())
        .bind(s.last_active_at.to_rfc3339())
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    async fn find_session_by_token_hash(&self, token_hash: &str) -> Result<Option<UserSession>> {
        let row = sqlx::query_as::<_, SessionRow>(
            "SELECT * FROM user_sessions WHERE token_hash = $1 AND is_revoked = FALSE",
        )
        .bind(token_hash)
        .fetch_optional(&self.pool)
        .await?;

        Ok(row.map(|r| r.into_domain()))
    }

    async fn list_sessions_by_user(&self, user_id: Uuid) -> Result<Vec<UserSession>> {
        let rows = sqlx::query_as::<_, SessionRow>(
            "SELECT * FROM user_sessions WHERE user_id = $1 ORDER BY created_at DESC",
        )
        .bind(user_id.to_string())
        .fetch_all(&self.pool)
        .await?;

        Ok(rows.into_iter().map(|r| r.into_domain()).collect())
    }

    async fn revoke_session(&self, session_id: Uuid) -> Result<()> {
        sqlx::query("UPDATE user_sessions SET is_revoked = TRUE WHERE id = $1")
            .bind(session_id.to_string())
            .execute(&self.pool)
            .await?;

        Ok(())
    }

    async fn update_session_activity(&self, session_id: Uuid) -> Result<()> {
        sqlx::query("UPDATE user_sessions SET last_active_at = $1 WHERE id = $2")
            .bind(chrono::Utc::now().to_rfc3339())
            .bind(session_id.to_string())
            .execute(&self.pool)
            .await?;

        Ok(())
    }
}

#[derive(sqlx::FromRow)]
struct UserRow {
    id: String,
    email: String,
    password_hash: Option<String>,
    first_name: String,
    last_name: String,
    display_name: Option<String>,
    avatar_url: Option<String>,
    phone_number: Option<String>,
    status: String,
    email_verified: bool,
    mfa_enabled: bool,
    mfa_secret: Option<String>,
    locale: String,
    timezone: String,
    last_login_at: Option<String>,
    last_login_ip: Option<String>,
    created_at: String,
    updated_at: String,
}

impl UserRow {
    fn into_domain(self) -> User {
        User {
            id: Uuid::parse_str(&self.id).unwrap(),
            email: self.email,
            password_hash: self.password_hash,
            first_name: self.first_name,
            last_name: self.last_name,
            display_name: self.display_name,
            avatar_url: self.avatar_url,
            phone_number: self.phone_number,
            status: UserStatus::from_str(&self.status).unwrap_or(UserStatus::Active),
            email_verified: self.email_verified,
            mfa_enabled: self.mfa_enabled,
            mfa_secret: self.mfa_secret,
            locale: self.locale,
            timezone: self.timezone,
            last_login_at: parse_opt_dt(&self.last_login_at),
            last_login_ip: self.last_login_ip,
            created_at: parse_dt(&self.created_at),
            updated_at: parse_dt(&self.updated_at),
        }
    }
}

#[derive(sqlx::FromRow)]
struct SessionRow {
    id: String,
    user_id: String,
    token_hash: String,
    device_info: Option<String>,
    ip_address: Option<String>,
    user_agent: Option<String>,
    is_revoked: bool,
    expires_at: String,
    created_at: String,
    last_active_at: String,
}

impl SessionRow {
    fn into_domain(self) -> UserSession {
        UserSession {
            id: Uuid::parse_str(&self.id).unwrap(),
            user_id: Uuid::parse_str(&self.user_id).unwrap(),
            token_hash: self.token_hash,
            device_info: self.device_info,
            ip_address: self.ip_address,
            user_agent: self.user_agent,
            is_revoked: self.is_revoked,
            expires_at: parse_dt(&self.expires_at),
            created_at: parse_dt(&self.created_at),
            last_active_at: parse_dt(&self.last_active_at),
        }
    }
}
