use crate::domain::signing::*;
use crate::error::Result;
use sqlx::SqlitePool;
use uuid::Uuid;

pub struct SqliteSigningKeyRepository {
    pool: SqlitePool,
}
impl SqliteSigningKeyRepository {
    pub fn new(pool: SqlitePool) -> Self {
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
impl SigningKeyRepository for SqliteSigningKeyRepository {
    async fn create(&self, k: &SigningKey) -> Result<()> {
        sqlx::query("INSERT INTO signing_keys (id,key_version,algorithm,public_key_b64,private_key_encrypted_b64,status,created_at,rotated_at) VALUES (?,?,?,?,?,?,?,?)")
            .bind(k.id.to_string()).bind(k.key_version).bind(&k.algorithm).bind(&k.public_key_b64).bind(&k.private_key_encrypted_b64)
            .bind(k.status.as_str()).bind(k.created_at.to_rfc3339()).bind(k.rotated_at.map(|v| v.to_rfc3339()))
            .execute(&self.pool).await?;
        Ok(())
    }

    async fn find_active(&self) -> Result<Option<SigningKey>> {
        let row = sqlx::query_as::<_, SKRow>(
            "SELECT * FROM signing_keys WHERE status = 'active' ORDER BY key_version DESC LIMIT 1",
        )
        .fetch_optional(&self.pool)
        .await?;
        Ok(row.map(|r| r.into_domain()))
    }

    async fn find_by_id(&self, id: Uuid) -> Result<Option<SigningKey>> {
        let row = sqlx::query_as::<_, SKRow>("SELECT * FROM signing_keys WHERE id = ?")
            .bind(id.to_string())
            .fetch_optional(&self.pool)
            .await?;
        Ok(row.map(|r| r.into_domain()))
    }

    async fn find_by_kid(&self, kid: &str) -> Result<Option<SigningKey>> {
        let row = sqlx::query_as::<_, SKRow>("SELECT * FROM signing_keys WHERE id = ?")
            .bind(kid)
            .fetch_optional(&self.pool)
            .await?;
        Ok(row.map(|r| r.into_domain()))
    }

    async fn list_all(&self) -> Result<Vec<SigningKey>> {
        let rows =
            sqlx::query_as::<_, SKRow>("SELECT * FROM signing_keys ORDER BY key_version DESC")
                .fetch_all(&self.pool)
                .await?;
        Ok(rows.into_iter().map(|r| r.into_domain()).collect())
    }

    async fn update(&self, k: &SigningKey) -> Result<()> {
        sqlx::query("UPDATE signing_keys SET status=?,rotated_at=? WHERE id=?")
            .bind(k.status.as_str())
            .bind(k.rotated_at.map(|v| v.to_rfc3339()))
            .bind(k.id.to_string())
            .execute(&self.pool)
            .await?;
        Ok(())
    }
}

#[derive(sqlx::FromRow)]
struct SKRow {
    id: String,
    key_version: i32,
    algorithm: String,
    public_key_b64: String,
    private_key_encrypted_b64: String,
    status: String,
    created_at: String,
    rotated_at: Option<String>,
}

impl SKRow {
    fn into_domain(self) -> SigningKey {
        SigningKey {
            id: Uuid::parse_str(&self.id).unwrap(),
            key_version: self.key_version,
            algorithm: self.algorithm,
            public_key_b64: self.public_key_b64,
            private_key_encrypted_b64: self.private_key_encrypted_b64,
            status: SigningKeyStatus::from_str(&self.status).unwrap_or(SigningKeyStatus::Active),
            created_at: parse_dt(&self.created_at),
            rotated_at: parse_opt_dt(&self.rotated_at),
        }
    }
}
