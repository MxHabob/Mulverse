use crate::domain::catalog::*;
use crate::error::Result;
use sqlx::SqlitePool;
use uuid::Uuid;

pub struct SqliteCatalogRepository {
    pool: SqlitePool,
}
impl SqliteCatalogRepository {
    pub fn new(pool: SqlitePool) -> Self {
        Self { pool }
    }

    async fn load_plan_config(
        &self,
        plan_id: &str,
    ) -> Result<(Vec<PlanEntitlement>, Vec<PlanLimit>)> {
        let entitlement_rows = sqlx::query_as::<_, (String, i64)>(
            "SELECT entitlement_definition_id, granted FROM plan_entitlements WHERE plan_id = ?",
        )
        .bind(plan_id)
        .fetch_all(&self.pool)
        .await?;
        let limit_rows = sqlx::query_as::<_, (String, i64)>(
            "SELECT limit_definition_id, max_value FROM plan_limits WHERE plan_id = ?",
        )
        .bind(plan_id)
        .fetch_all(&self.pool)
        .await?;

        Ok((
            entitlement_rows
                .into_iter()
                .map(|(id, granted)| PlanEntitlement {
                    entitlement_definition_id: Uuid::parse_str(&id).unwrap(),
                    granted: granted != 0,
                })
                .collect(),
            limit_rows
                .into_iter()
                .map(|(id, max_value)| PlanLimit {
                    limit_definition_id: Uuid::parse_str(&id).unwrap(),
                    max_value,
                })
                .collect(),
        ))
    }
}

fn parse_dt(s: &str) -> chrono::DateTime<chrono::Utc> {
    chrono::DateTime::parse_from_rfc3339(s)
        .map(|dt| dt.with_timezone(&chrono::Utc))
        .unwrap_or_else(|_| chrono::Utc::now())
}

#[async_trait::async_trait]
impl CatalogRepository for SqliteCatalogRepository {
    async fn create_edition(&self, e: &ProductEdition) -> Result<()> {
        sqlx::query("INSERT INTO product_editions (id, product_id, stable_key, name, description, status, display_order, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?)")
            .bind(e.id.to_string()).bind(e.product_id.to_string()).bind(&e.stable_key).bind(&e.name).bind(&e.description)
            .bind(e.status.as_str()).bind(e.display_order).bind(e.created_at.to_rfc3339()).bind(e.updated_at.to_rfc3339())
            .execute(&self.pool).await?;
        Ok(())
    }

    async fn find_edition_by_id(&self, id: Uuid) -> Result<Option<ProductEdition>> {
        let row = sqlx::query_as::<_, EditionRow>("SELECT * FROM product_editions WHERE id = ?")
            .bind(id.to_string())
            .fetch_optional(&self.pool)
            .await?;
        Ok(row.map(|r| r.into_domain()))
    }

    async fn list_editions_by_product(&self, product_id: Uuid) -> Result<Vec<ProductEdition>> {
        let rows = sqlx::query_as::<_, EditionRow>(
            "SELECT * FROM product_editions WHERE product_id = ? ORDER BY display_order",
        )
        .bind(product_id.to_string())
        .fetch_all(&self.pool)
        .await?;
        Ok(rows.into_iter().map(|r| r.into_domain()).collect())
    }

    async fn update_edition(&self, e: &ProductEdition) -> Result<()> {
        sqlx::query("UPDATE product_editions SET name=?, description=?, status=?, display_order=?, updated_at=? WHERE id=?")
            .bind(&e.name).bind(&e.description).bind(e.status.as_str()).bind(e.display_order).bind(e.updated_at.to_rfc3339()).bind(e.id.to_string())
            .execute(&self.pool).await?;
        Ok(())
    }

    async fn delete_edition(&self, id: Uuid) -> Result<()> {
        sqlx::query("DELETE FROM product_editions WHERE id = ?")
            .bind(id.to_string())
            .execute(&self.pool)
            .await
            .map_err(|error| crate::error::AppError::delete_conflict(
                error,
                "Edition cannot be deleted while plans, licenses, or product keys reference it.",
            ))?;
        Ok(())
    }

    async fn create_plan(&self, p: &ProductPlan) -> Result<()> {
        let mut tx = self.pool.begin().await?;
        sqlx::query("INSERT INTO product_plans (id, product_id, edition_id, stable_key, name, description, status, display_order, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)")
            .bind(p.id.to_string()).bind(p.product_id.to_string()).bind(p.edition_id.to_string()).bind(&p.stable_key).bind(&p.name)
            .bind(&p.description).bind(p.status.as_str()).bind(p.display_order).bind(p.created_at.to_rfc3339()).bind(p.updated_at.to_rfc3339())
            .execute(&mut *tx).await?;
        for entitlement in &p.entitlements {
            sqlx::query("INSERT INTO plan_entitlements (plan_id, entitlement_definition_id, granted) VALUES (?, ?, ?)")
                .bind(p.id.to_string())
                .bind(entitlement.entitlement_definition_id.to_string())
                .bind(i64::from(entitlement.granted))
                .execute(&mut *tx)
                .await?;
        }
        for limit in &p.limits {
            sqlx::query("INSERT INTO plan_limits (plan_id, limit_definition_id, max_value) VALUES (?, ?, ?)")
                .bind(p.id.to_string())
                .bind(limit.limit_definition_id.to_string())
                .bind(limit.max_value)
                .execute(&mut *tx)
                .await?;
        }
        tx.commit().await?;
        Ok(())
    }

    async fn find_plan_by_id(&self, id: Uuid) -> Result<Option<ProductPlan>> {
        let row = sqlx::query_as::<_, PlanRow>("SELECT * FROM product_plans WHERE id = ?")
            .bind(id.to_string())
            .fetch_optional(&self.pool)
            .await?;
        match row {
            Some(row) => {
                let (entitlements, limits) = self.load_plan_config(&row.id).await?;
                Ok(Some(row.into_domain(entitlements, limits)))
            }
            None => Ok(None),
        }
    }

    async fn list_plans_by_edition(&self, edition_id: Uuid) -> Result<Vec<ProductPlan>> {
        let rows = sqlx::query_as::<_, PlanRow>(
            "SELECT * FROM product_plans WHERE edition_id = ? ORDER BY display_order",
        )
        .bind(edition_id.to_string())
        .fetch_all(&self.pool)
        .await?;
        let mut plans = Vec::with_capacity(rows.len());
        for row in rows {
            let (entitlements, limits) = self.load_plan_config(&row.id).await?;
            plans.push(row.into_domain(entitlements, limits));
        }
        Ok(plans)
    }

    async fn list_plans_by_product(&self, product_id: Uuid) -> Result<Vec<ProductPlan>> {
        let rows = sqlx::query_as::<_, PlanRow>(
            "SELECT * FROM product_plans WHERE product_id = ? ORDER BY display_order",
        )
        .bind(product_id.to_string())
        .fetch_all(&self.pool)
        .await?;
        let mut plans = Vec::with_capacity(rows.len());
        for row in rows {
            let (entitlements, limits) = self.load_plan_config(&row.id).await?;
            plans.push(row.into_domain(entitlements, limits));
        }
        Ok(plans)
    }

    async fn update_plan(&self, p: &ProductPlan) -> Result<()> {
        let mut tx = self.pool.begin().await?;
        sqlx::query("UPDATE product_plans SET name=?, description=?, status=?, display_order=?, updated_at=? WHERE id=?")
            .bind(&p.name).bind(&p.description).bind(p.status.as_str()).bind(p.display_order).bind(p.updated_at.to_rfc3339()).bind(p.id.to_string())
            .execute(&mut *tx).await?;
        sqlx::query("DELETE FROM plan_entitlements WHERE plan_id = ?")
            .bind(p.id.to_string())
            .execute(&mut *tx)
            .await?;
        sqlx::query("DELETE FROM plan_limits WHERE plan_id = ?")
            .bind(p.id.to_string())
            .execute(&mut *tx)
            .await?;
        for entitlement in &p.entitlements {
            sqlx::query("INSERT INTO plan_entitlements (plan_id, entitlement_definition_id, granted) VALUES (?, ?, ?)")
                .bind(p.id.to_string())
                .bind(entitlement.entitlement_definition_id.to_string())
                .bind(i64::from(entitlement.granted))
                .execute(&mut *tx)
                .await?;
        }
        for limit in &p.limits {
            sqlx::query("INSERT INTO plan_limits (plan_id, limit_definition_id, max_value) VALUES (?, ?, ?)")
                .bind(p.id.to_string())
                .bind(limit.limit_definition_id.to_string())
                .bind(limit.max_value)
                .execute(&mut *tx)
                .await?;
        }
        tx.commit().await?;
        Ok(())
    }

    async fn delete_plan(&self, id: Uuid) -> Result<()> {
        sqlx::query("DELETE FROM product_plans WHERE id = ?")
            .bind(id.to_string())
            .execute(&self.pool)
            .await
            .map_err(|error| {
                crate::error::AppError::delete_conflict(
                    error,
                    "Plan cannot be deleted while licenses or product keys reference it.",
                )
            })?;
        Ok(())
    }
}

#[derive(sqlx::FromRow)]
struct EditionRow {
    id: String,
    product_id: String,
    stable_key: String,
    name: String,
    description: Option<String>,
    status: String,
    display_order: i32,
    created_at: String,
    updated_at: String,
}

impl EditionRow {
    fn into_domain(self) -> ProductEdition {
        ProductEdition {
            id: Uuid::parse_str(&self.id).unwrap(),
            product_id: Uuid::parse_str(&self.product_id).unwrap(),
            stable_key: self.stable_key,
            name: self.name,
            description: self.description,
            status: CatalogItemStatus::from_str(&self.status).unwrap_or(CatalogItemStatus::Active),
            display_order: self.display_order,
            created_at: parse_dt(&self.created_at),
            updated_at: parse_dt(&self.updated_at),
        }
    }
}

#[derive(sqlx::FromRow)]
struct PlanRow {
    id: String,
    product_id: String,
    edition_id: String,
    stable_key: String,
    name: String,
    description: Option<String>,
    status: String,
    display_order: i32,
    created_at: String,
    updated_at: String,
}

impl PlanRow {
    fn into_domain(
        self,
        entitlements: Vec<PlanEntitlement>,
        limits: Vec<PlanLimit>,
    ) -> ProductPlan {
        ProductPlan {
            id: Uuid::parse_str(&self.id).unwrap(),
            product_id: Uuid::parse_str(&self.product_id).unwrap(),
            edition_id: Uuid::parse_str(&self.edition_id).unwrap(),
            stable_key: self.stable_key,
            name: self.name,
            description: self.description,
            status: CatalogItemStatus::from_str(&self.status).unwrap_or(CatalogItemStatus::Active),
            display_order: self.display_order,
            entitlements,
            limits,
            created_at: parse_dt(&self.created_at),
            updated_at: parse_dt(&self.updated_at),
        }
    }
}
