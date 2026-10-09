use crate::domain::entitlements::*;
use crate::error::Result;
use sqlx::PgPool;
use uuid::Uuid;

pub struct PgEntitlementRepository {
    pool: PgPool,
}
impl PgEntitlementRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }
}

fn parse_dt(s: &str) -> chrono::DateTime<chrono::Utc> {
    chrono::DateTime::parse_from_rfc3339(s)
        .map(|dt| dt.with_timezone(&chrono::Utc))
        .unwrap_or_else(|_| chrono::Utc::now())
}

#[async_trait::async_trait]
impl EntitlementRepository for PgEntitlementRepository {
    async fn create_entitlement(&self, d: &EntitlementDefinition) -> Result<()> {
        sqlx::query("INSERT INTO entitlement_definitions (id,product_id,stable_key,name,description,entitlement_type,status,created_at,updated_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)")
            .bind(d.id.to_string()).bind(d.product_id.to_string()).bind(&d.stable_key).bind(&d.name).bind(&d.description)
            .bind(d.entitlement_type.as_str()).bind(d.status.as_str()).bind(d.created_at.to_rfc3339()).bind(d.updated_at.to_rfc3339())
            .execute(&self.pool).await?;
        Ok(())
    }

    async fn find_entitlement_by_id(&self, id: Uuid) -> Result<Option<EntitlementDefinition>> {
        let row = sqlx::query_as::<_, EntRow>("SELECT * FROM entitlement_definitions WHERE id = $1")
            .bind(id.to_string())
            .fetch_optional(&self.pool)
            .await?;
        Ok(row.map(|r| r.into_domain()))
    }

    async fn find_entitlement_by_key(
        &self,
        product_id: Uuid,
        stable_key: &str,
    ) -> Result<Option<EntitlementDefinition>> {
        let row = sqlx::query_as::<_, EntRow>(
            "SELECT * FROM entitlement_definitions WHERE product_id = $1 AND stable_key = $2",
        )
        .bind(product_id.to_string())
        .bind(stable_key)
        .fetch_optional(&self.pool)
        .await?;
        Ok(row.map(|r| r.into_domain()))
    }

    async fn list_entitlements_by_product(
        &self,
        product_id: Uuid,
    ) -> Result<Vec<EntitlementDefinition>> {
        let rows = sqlx::query_as::<_, EntRow>(
            "SELECT * FROM entitlement_definitions WHERE product_id = $1 ORDER BY stable_key",
        )
        .bind(product_id.to_string())
        .fetch_all(&self.pool)
        .await?;
        Ok(rows.into_iter().map(|r| r.into_domain()).collect())
    }

    async fn update_entitlement(&self, d: &EntitlementDefinition) -> Result<()> {
        sqlx::query("UPDATE entitlement_definitions SET name=$1,description=$2,entitlement_type=$3,status=$4,updated_at=$5 WHERE id=$6")
            .bind(&d.name).bind(&d.description).bind(d.entitlement_type.as_str()).bind(d.status.as_str()).bind(d.updated_at.to_rfc3339()).bind(d.id.to_string())
            .execute(&self.pool).await?;
        Ok(())
    }

    async fn delete_entitlement(&self, id: Uuid) -> Result<()> {
        sqlx::query("DELETE FROM entitlement_definitions WHERE id = $1")
            .bind(id.to_string())
            .execute(&self.pool)
            .await
            .map_err(|error| {
                crate::error::AppError::delete_conflict(
                    error,
                    "Entitlement cannot be deleted because it is assigned to one or more licenses.",
                )
            })?;
        Ok(())
    }

    async fn create_limit(&self, d: &LimitDefinition) -> Result<()> {
        sqlx::query("INSERT INTO limit_definitions (id,product_id,stable_key,name,description,unit,status,created_at,updated_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)")
            .bind(d.id.to_string()).bind(d.product_id.to_string()).bind(&d.stable_key).bind(&d.name).bind(&d.description)
            .bind(&d.unit).bind(d.status.as_str()).bind(d.created_at.to_rfc3339()).bind(d.updated_at.to_rfc3339())
            .execute(&self.pool).await?;
        Ok(())
    }

    async fn find_limit_by_id(&self, id: Uuid) -> Result<Option<LimitDefinition>> {
        let row = sqlx::query_as::<_, LimRow>("SELECT * FROM limit_definitions WHERE id = $1")
            .bind(id.to_string())
            .fetch_optional(&self.pool)
            .await?;
        Ok(row.map(|r| r.into_domain()))
    }

    async fn find_limit_by_key(
        &self,
        product_id: Uuid,
        stable_key: &str,
    ) -> Result<Option<LimitDefinition>> {
        let row = sqlx::query_as::<_, LimRow>(
            "SELECT * FROM limit_definitions WHERE product_id = $1 AND stable_key = $2",
        )
        .bind(product_id.to_string())
        .bind(stable_key)
        .fetch_optional(&self.pool)
        .await?;
        Ok(row.map(|r| r.into_domain()))
    }

    async fn list_limits_by_product(&self, product_id: Uuid) -> Result<Vec<LimitDefinition>> {
        let rows = sqlx::query_as::<_, LimRow>(
            "SELECT * FROM limit_definitions WHERE product_id = $1 ORDER BY stable_key",
        )
        .bind(product_id.to_string())
        .fetch_all(&self.pool)
        .await?;
        Ok(rows.into_iter().map(|r| r.into_domain()).collect())
    }

    async fn update_limit(&self, d: &LimitDefinition) -> Result<()> {
        sqlx::query("UPDATE limit_definitions SET name=$1,description=$2,unit=$3,status=$4,updated_at=$5 WHERE id=$6")
            .bind(&d.name).bind(&d.description).bind(&d.unit).bind(d.status.as_str()).bind(d.updated_at.to_rfc3339()).bind(d.id.to_string())
            .execute(&self.pool).await?;
        Ok(())
    }
}

#[derive(sqlx::FromRow)]
struct EntRow {
    id: String,
    product_id: String,
    stable_key: String,
    name: String,
    description: Option<String>,
    entitlement_type: String,
    status: String,
    created_at: String,
    updated_at: String,
}
impl EntRow {
    fn into_domain(self) -> EntitlementDefinition {
        EntitlementDefinition {
            id: Uuid::parse_str(&self.id).unwrap(),
            product_id: Uuid::parse_str(&self.product_id).unwrap(),
            stable_key: self.stable_key,
            name: self.name,
            description: self.description,
            entitlement_type: EntitlementType::from_str(&self.entitlement_type)
                .unwrap_or(EntitlementType::Boolean),
            status: DefinitionStatus::from_str(&self.status).unwrap_or(DefinitionStatus::Active),
            created_at: parse_dt(&self.created_at),
            updated_at: parse_dt(&self.updated_at),
        }
    }
}

#[derive(sqlx::FromRow)]
struct LimRow {
    id: String,
    product_id: String,
    stable_key: String,
    name: String,
    description: Option<String>,
    unit: Option<String>,
    status: String,
    created_at: String,
    updated_at: String,
}
impl LimRow {
    fn into_domain(self) -> LimitDefinition {
        LimitDefinition {
            id: Uuid::parse_str(&self.id).unwrap(),
            product_id: Uuid::parse_str(&self.product_id).unwrap(),
            stable_key: self.stable_key,
            name: self.name,
            description: self.description,
            unit: self.unit,
            status: DefinitionStatus::from_str(&self.status).unwrap_or(DefinitionStatus::Active),
            created_at: parse_dt(&self.created_at),
            updated_at: parse_dt(&self.updated_at),
        }
    }
}
