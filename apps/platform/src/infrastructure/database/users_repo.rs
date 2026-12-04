use crate::domain::users::*;
use crate::error::Result;
use crate::infrastructure::database::entities::{employees, user_sessions, users};
use sea_orm::sea_query::Expr;
use sea_orm::{
    ActiveModelTrait, ColumnTrait, DatabaseConnection, EntityTrait, QueryFilter, QueryOrder,
    QuerySelect, Set,
};
use uuid::Uuid;

pub struct PgUserRepository {
    db: DatabaseConnection,
}

impl PgUserRepository {
    pub fn new(db: DatabaseConnection) -> Self {
        Self { db }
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

fn user_into_domain(row: users::Model) -> User {
    User {
        id: Uuid::parse_str(&row.id).unwrap(),
        email: row.email,
        password_hash: row.password_hash,
        first_name: row.first_name,
        last_name: row.last_name,
        display_name: row.display_name,
        avatar_url: row.avatar_url,
        phone_number: row.phone_number,
        status: UserStatus::from_str(&row.status).unwrap_or(UserStatus::Active),
        email_verified: row.email_verified,
        mfa_enabled: row.mfa_enabled,
        mfa_secret: row.mfa_secret,
        locale: row.locale,
        timezone: row.timezone,
        last_login_at: parse_opt_dt(&row.last_login_at),
        last_login_ip: row.last_login_ip,
        created_at: parse_dt(&row.created_at),
        updated_at: parse_dt(&row.updated_at),
    }
}

fn session_into_domain(row: user_sessions::Model) -> UserSession {
    UserSession {
        id: Uuid::parse_str(&row.id).unwrap(),
        user_id: Uuid::parse_str(&row.user_id).unwrap(),
        token_hash: row.token_hash,
        device_info: row.device_info,
        ip_address: row.ip_address,
        user_agent: row.user_agent,
        is_revoked: row.is_revoked,
        expires_at: parse_dt(&row.expires_at),
        created_at: parse_dt(&row.created_at),
        last_active_at: parse_dt(&row.last_active_at),
    }
}

#[async_trait::async_trait]
impl UserRepository for PgUserRepository {
    async fn create(&self, u: &User) -> Result<()> {
        users::ActiveModel {
            id: Set(u.id.to_string()),
            email: Set(u.email.clone()),
            password_hash: Set(u.password_hash.clone()),
            first_name: Set(u.first_name.clone()),
            last_name: Set(u.last_name.clone()),
            display_name: Set(u.display_name.clone()),
            avatar_url: Set(u.avatar_url.clone()),
            phone_number: Set(u.phone_number.clone()),
            status: Set(u.status.as_str().to_owned()),
            email_verified: Set(u.email_verified),
            mfa_enabled: Set(u.mfa_enabled),
            mfa_secret: Set(u.mfa_secret.clone()),
            locale: Set(u.locale.clone()),
            timezone: Set(u.timezone.clone()),
            last_login_at: Set(u.last_login_at.map(|v| v.to_rfc3339())),
            last_login_ip: Set(u.last_login_ip.clone()),
            created_at: Set(u.created_at.to_rfc3339()),
            updated_at: Set(u.updated_at.to_rfc3339()),
        }
        .insert(&self.db)
        .await?;
        Ok(())
    }

    async fn find_by_id(&self, id: Uuid) -> Result<Option<User>> {
        Ok(users::Entity::find_by_id(id.to_string())
            .one(&self.db)
            .await?
            .map(user_into_domain))
    }

    async fn find_by_email(&self, email: &str) -> Result<Option<User>> {
        Ok(users::Entity::find()
            .filter(users::Column::Email.eq(email))
            .one(&self.db)
            .await?
            .map(user_into_domain))
    }

    async fn list_all(&self, limit: i64, offset: i64) -> Result<Vec<User>> {
        let rows = users::Entity::find()
            .order_by_desc(users::Column::CreatedAt)
            .limit(limit as u64)
            .offset(offset as u64)
            .all(&self.db)
            .await?;
        Ok(rows.into_iter().map(user_into_domain).collect())
    }

    async fn update(&self, u: &User) -> Result<()> {
        users::ActiveModel {
            id: Set(u.id.to_string()),
            email: Set(u.email.clone()),
            password_hash: Set(u.password_hash.clone()),
            first_name: Set(u.first_name.clone()),
            last_name: Set(u.last_name.clone()),
            display_name: Set(u.display_name.clone()),
            avatar_url: Set(u.avatar_url.clone()),
            phone_number: Set(u.phone_number.clone()),
            status: Set(u.status.as_str().to_owned()),
            email_verified: Set(u.email_verified),
            mfa_enabled: Set(u.mfa_enabled),
            mfa_secret: Set(u.mfa_secret.clone()),
            locale: Set(u.locale.clone()),
            timezone: Set(u.timezone.clone()),
            last_login_at: Set(u.last_login_at.map(|v| v.to_rfc3339())),
            last_login_ip: Set(u.last_login_ip.clone()),
            updated_at: Set(u.updated_at.to_rfc3339()),
            ..Default::default()
        }
        .update(&self.db)
        .await?;

        employees::Entity::update_many()
            .col_expr(
                employees::Column::FirstName,
                Expr::value(u.first_name.clone()),
            )
            .col_expr(
                employees::Column::LastName,
                Expr::value(u.last_name.clone()),
            )
            .col_expr(
                employees::Column::UpdatedAt,
                Expr::value(u.updated_at.to_rfc3339()),
            )
            .filter(employees::Column::UserId.eq(u.id.to_string()))
            .exec(&self.db)
            .await?;

        Ok(())
    }

    async fn delete(&self, id: Uuid) -> Result<()> {
        users::Entity::delete_by_id(id.to_string())
            .exec(&self.db)
            .await?;
        Ok(())
    }

    async fn create_session(&self, s: &UserSession) -> Result<()> {
        user_sessions::ActiveModel {
            id: Set(s.id.to_string()),
            user_id: Set(s.user_id.to_string()),
            token_hash: Set(s.token_hash.clone()),
            device_info: Set(s.device_info.clone()),
            ip_address: Set(s.ip_address.clone()),
            user_agent: Set(s.user_agent.clone()),
            is_revoked: Set(s.is_revoked),
            expires_at: Set(s.expires_at.to_rfc3339()),
            created_at: Set(s.created_at.to_rfc3339()),
            last_active_at: Set(s.last_active_at.to_rfc3339()),
        }
        .insert(&self.db)
        .await?;
        Ok(())
    }

    async fn find_session_by_token_hash(&self, token_hash: &str) -> Result<Option<UserSession>> {
        Ok(user_sessions::Entity::find()
            .filter(user_sessions::Column::TokenHash.eq(token_hash))
            .filter(user_sessions::Column::IsRevoked.eq(false))
            .one(&self.db)
            .await?
            .map(session_into_domain))
    }

    async fn list_sessions_by_user(&self, user_id: Uuid) -> Result<Vec<UserSession>> {
        let rows = user_sessions::Entity::find()
            .filter(user_sessions::Column::UserId.eq(user_id.to_string()))
            .order_by_desc(user_sessions::Column::CreatedAt)
            .all(&self.db)
            .await?;
        Ok(rows.into_iter().map(session_into_domain).collect())
    }

    async fn revoke_session(&self, session_id: Uuid) -> Result<()> {
        user_sessions::ActiveModel {
            id: Set(session_id.to_string()),
            is_revoked: Set(true),
            ..Default::default()
        }
        .update(&self.db)
        .await?;
        Ok(())
    }

    async fn update_session_activity(&self, session_id: Uuid) -> Result<()> {
        user_sessions::ActiveModel {
            id: Set(session_id.to_string()),
            last_active_at: Set(chrono::Utc::now().to_rfc3339()),
            ..Default::default()
        }
        .update(&self.db)
        .await?;
        Ok(())
    }
}
