use crate::domain::product_keys::*;
use crate::error::Result;
use sqlx::PgPool;
use uuid::Uuid;

pub struct PgProductKeyRepository {
    pool: PgPool,
}
impl PgProductKeyRepository {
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
impl ProductKeyRepository for PgProductKeyRepository {
    async fn create(&self, k: &ProductKey) -> Result<()> {
        sqlx::query(
            "INSERT INTO product_keys (id,product_id,edition_id,plan_id,key_hash,key_prefix,status,issued_to_organization_id,generated_at,issued_at,activated_at,revoked_at,revoked_by,revocation_reason,expires_at,created_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)")
            .bind(k.id.to_string()).bind(k.product_id.to_string())
            .bind(k.edition_id.map(|v| v.to_string())).bind(k.plan_id.map(|v| v.to_string()))
            .bind(&k.key_hash).bind(&k.key_prefix).bind(k.status.as_str())
            .bind(k.issued_to_organization_id.map(|v| v.to_string()))
            .bind(k.generated_at.to_rfc3339())
            .bind(k.issued_at.map(|v| v.to_rfc3339())).bind(k.activated_at.map(|v| v.to_rfc3339()))
            .bind(k.revoked_at.map(|v| v.to_rfc3339())).bind(&k.revoked_by).bind(&k.revocation_reason)
            .bind(k.expires_at.map(|v| v.to_rfc3339())).bind(k.created_at.to_rfc3339())
            .execute(&self.pool).await?;
        Ok(())
    }

    async fn find_by_id(&self, id: Uuid) -> Result<Option<ProductKey>> {
        let row = sqlx::query_as::<_, KeyRow>("SELECT * FROM product_keys WHERE id = $1")
            .bind(id.to_string())
            .fetch_optional(&self.pool)
            .await?;
        Ok(row.map(|r| r.into_domain()))
    }

    async fn find_by_hash(&self, key_hash: &str) -> Result<Option<ProductKey>> {
        let row = sqlx::query_as::<_, KeyRow>("SELECT * FROM product_keys WHERE key_hash = $1")
            .bind(key_hash)
            .fetch_optional(&self.pool)
            .await?;
        Ok(row.map(|r| r.into_domain()))
    }

    async fn list_by_product(&self, product_id: Uuid) -> Result<Vec<ProductKey>> {
        let rows = sqlx::query_as::<_, KeyRow>(
            "SELECT * FROM product_keys WHERE product_id = $1 ORDER BY created_at DESC",
        )
        .bind(product_id.to_string())
        .fetch_all(&self.pool)
        .await?;
        Ok(rows.into_iter().map(|r| r.into_domain()).collect())
    }

    async fn list_by_organization(&self, org_id: Uuid) -> Result<Vec<ProductKey>> {
        let rows = sqlx::query_as::<_, KeyRow>("SELECT * FROM product_keys WHERE issued_to_organization_id = $1 ORDER BY created_at DESC")
            .bind(org_id.to_string()).fetch_all(&self.pool).await?;
        Ok(rows.into_iter().map(|r| r.into_domain()).collect())
    }

    async fn update(&self, k: &ProductKey) -> Result<()> {
        sqlx::query("UPDATE product_keys SET status=$1,issued_to_organization_id=$2,issued_at=$3,activated_at=$4,revoked_at=$5,revoked_by=$6,revocation_reason=$7,expires_at=$8 WHERE id=$9")
            .bind(k.status.as_str())
            .bind(k.issued_to_organization_id.map(|v| v.to_string()))
            .bind(k.issued_at.map(|v| v.to_rfc3339())).bind(k.activated_at.map(|v| v.to_rfc3339()))
            .bind(k.revoked_at.map(|v| v.to_rfc3339())).bind(&k.revoked_by).bind(&k.revocation_reason)
            .bind(k.expires_at.map(|v| v.to_rfc3339())).bind(k.id.to_string())
            .execute(&self.pool).await?;
        Ok(())
    }
}

#[derive(sqlx::FromRow)]
struct KeyRow {
    id: String,
    product_id: String,
    edition_id: Option<String>,
    plan_id: Option<String>,
    key_hash: String,
    key_prefix: String,
    status: String,
    issued_to_organization_id: Option<String>,
    generated_at: String,
    issued_at: Option<String>,
    activated_at: Option<String>,
    revoked_at: Option<String>,
    revoked_by: Option<String>,
    revocation_reason: Option<String>,
    expires_at: Option<String>,
    created_at: String,
}

impl KeyRow {
    fn into_domain(self) -> ProductKey {
        ProductKey {
            id: Uuid::parse_str(&self.id).unwrap(),
            product_id: Uuid::parse_str(&self.product_id).unwrap(),
            edition_id: self
                .edition_id
                .as_ref()
                .and_then(|v| Uuid::parse_str(v).ok()),
            plan_id: self.plan_id.as_ref().and_then(|v| Uuid::parse_str(v).ok()),
            key_hash: self.key_hash,
            key_prefix: self.key_prefix,
            status: ProductKeyStatus::from_str(&self.status).unwrap_or(ProductKeyStatus::Generated),
            issued_to_organization_id: self
                .issued_to_organization_id
                .as_ref()
                .and_then(|v| Uuid::parse_str(v).ok()),
            generated_at: parse_dt(&self.generated_at),
            issued_at: parse_opt_dt(&self.issued_at),
            activated_at: parse_opt_dt(&self.activated_at),
            revoked_at: parse_opt_dt(&self.revoked_at),
            revoked_by: self.revoked_by,
            revocation_reason: self.revocation_reason,
            expires_at: parse_opt_dt(&self.expires_at),
            created_at: parse_dt(&self.created_at),
        }
    }
}
