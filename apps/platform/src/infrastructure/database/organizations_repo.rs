use crate::domain::organizations::*;
use crate::error::Result;
use sqlx::SqlitePool;
use uuid::Uuid;

pub struct SqliteOrganizationRepository {
    pool: SqlitePool,
}

impl SqliteOrganizationRepository {
    pub fn new(pool: SqlitePool) -> Self {
        Self { pool }
    }
}

fn parse_dt(s: &str) -> chrono::DateTime<chrono::Utc> {
    chrono::DateTime::parse_from_rfc3339(s)
        .map(|dt| dt.with_timezone(&chrono::Utc))
        .unwrap_or_else(|_| chrono::Utc::now())
}

#[async_trait::async_trait]
impl OrganizationRepository for SqliteOrganizationRepository {
    async fn create(&self, org: &Organization) -> Result<()> {
        sqlx::query(
            "INSERT INTO organizations (id, name, slug, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
        )
        .bind(org.id.to_string()).bind(&org.name).bind(&org.slug)
        .bind(org.status.as_str()).bind(org.created_at.to_rfc3339()).bind(org.updated_at.to_rfc3339())
        .execute(&self.pool).await?;
        Ok(())
    }

    async fn find_by_id(&self, id: Uuid) -> Result<Option<Organization>> {
        let row = sqlx::query_as::<_, OrgRow>("SELECT * FROM organizations WHERE id = ?")
            .bind(id.to_string())
            .fetch_optional(&self.pool)
            .await?;
        Ok(row.map(|r| r.into_domain()))
    }

    async fn find_by_slug(&self, slug: &str) -> Result<Option<Organization>> {
        let row = sqlx::query_as::<_, OrgRow>("SELECT * FROM organizations WHERE slug = ?")
            .bind(slug)
            .fetch_optional(&self.pool)
            .await?;
        Ok(row.map(|r| r.into_domain()))
    }

    async fn list_all(&self) -> Result<Vec<Organization>> {
        let rows = sqlx::query_as::<_, OrgRow>("SELECT * FROM organizations ORDER BY created_at")
            .fetch_all(&self.pool)
            .await?;
        Ok(rows.into_iter().map(|r| r.into_domain()).collect())
    }

    async fn update(&self, org: &Organization) -> Result<()> {
        sqlx::query(
            "UPDATE organizations SET name = ?, slug = ?, status = ?, updated_at = ? WHERE id = ?",
        )
        .bind(&org.name)
        .bind(&org.slug)
        .bind(org.status.as_str())
        .bind(org.updated_at.to_rfc3339())
        .bind(org.id.to_string())
        .execute(&self.pool)
        .await?;
        Ok(())
    }

    async fn create_product_organization(&self, po: &ProductOrganization) -> Result<()> {
        sqlx::query(
            "INSERT INTO product_organizations (id, product_id, organization_id, status, environment, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)",
        )
        .bind(po.id.to_string()).bind(po.product_id.to_string()).bind(po.organization_id.to_string())
        .bind(po.status.as_str()).bind(&po.environment)
        .bind(po.created_at.to_rfc3339()).bind(po.updated_at.to_rfc3339())
        .execute(&self.pool).await?;
        Ok(())
    }

    async fn find_product_organization(
        &self,
        product_id: Uuid,
        organization_id: Uuid,
    ) -> Result<Option<ProductOrganization>> {
        let row = sqlx::query_as::<_, PORow>(
            "SELECT * FROM product_organizations WHERE product_id = ? AND organization_id = ?",
        )
        .bind(product_id.to_string())
        .bind(organization_id.to_string())
        .fetch_optional(&self.pool)
        .await?;
        Ok(row.map(|r| r.into_domain()))
    }

    async fn list_by_organization(
        &self,
        organization_id: Uuid,
    ) -> Result<Vec<ProductOrganization>> {
        let rows = sqlx::query_as::<_, PORow>(
            "SELECT * FROM product_organizations WHERE organization_id = ?",
        )
        .bind(organization_id.to_string())
        .fetch_all(&self.pool)
        .await?;
        Ok(rows.into_iter().map(|r| r.into_domain()).collect())
    }

    async fn list_by_product(&self, product_id: Uuid) -> Result<Vec<ProductOrganization>> {
        let rows =
            sqlx::query_as::<_, PORow>("SELECT * FROM product_organizations WHERE product_id = ?")
                .bind(product_id.to_string())
                .fetch_all(&self.pool)
                .await?;
        Ok(rows.into_iter().map(|r| r.into_domain()).collect())
    }

    async fn update_product_organization(&self, po: &ProductOrganization) -> Result<()> {
        sqlx::query("UPDATE product_organizations SET status = ?, environment = ?, updated_at = ? WHERE id = ?")
            .bind(po.status.as_str()).bind(&po.environment)
            .bind(po.updated_at.to_rfc3339()).bind(po.id.to_string())
            .execute(&self.pool).await?;
        Ok(())
    }
}

#[derive(sqlx::FromRow)]
struct OrgRow {
    id: String,
    name: String,
    slug: String,
    status: String,
    created_at: String,
    updated_at: String,
}

impl OrgRow {
    fn into_domain(self) -> Organization {
        Organization {
            id: Uuid::parse_str(&self.id).expect("invalid org id"),
            name: self.name,
            slug: self.slug,
            status: OrganizationStatus::from_str(&self.status)
                .unwrap_or(OrganizationStatus::Active),
            created_at: parse_dt(&self.created_at),
            updated_at: parse_dt(&self.updated_at),
        }
    }
}

#[derive(sqlx::FromRow)]
struct PORow {
    id: String,
    product_id: String,
    organization_id: String,
    status: String,
    environment: Option<String>,
    created_at: String,
    updated_at: String,
}

impl PORow {
    fn into_domain(self) -> ProductOrganization {
        ProductOrganization {
            id: Uuid::parse_str(&self.id).expect("invalid po id"),
            product_id: Uuid::parse_str(&self.product_id).expect("invalid product_id"),
            organization_id: Uuid::parse_str(&self.organization_id).expect("invalid org_id"),
            status: ProductOrganizationStatus::from_str(&self.status)
                .unwrap_or(ProductOrganizationStatus::Active),
            environment: self.environment,
            created_at: parse_dt(&self.created_at),
            updated_at: parse_dt(&self.updated_at),
        }
    }
}
