use crate::domain::products::{Product, ProductRepository, ProductStatus, ProductType};
use crate::error::Result;
use sqlx::PgPool;
use uuid::Uuid;

pub struct PgProductRepository {
    pool: PgPool,
}

impl PgProductRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }
}

#[async_trait::async_trait]
impl ProductRepository for PgProductRepository {
    async fn create(&self, product: &Product) -> Result<()> {
        sqlx::query(
            "INSERT INTO products (id, stable_key, name, slug, description, status, product_type, created_at, updated_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)",
        )
        .bind(product.id.to_string())
        .bind(&product.stable_key)
        .bind(&product.name)
        .bind(&product.slug)
        .bind(&product.description)
        .bind(product.status.as_str())
        .bind(product.product_type.as_str())
        .bind(product.created_at.to_rfc3339())
        .bind(product.updated_at.to_rfc3339())
        .execute(&self.pool)
        .await?;
        Ok(())
    }

    async fn find_by_id(&self, id: Uuid) -> Result<Option<Product>> {
        let row = sqlx::query_as::<_, ProductRow>("SELECT * FROM products WHERE id = $1")
            .bind(id.to_string())
            .fetch_optional(&self.pool)
            .await?;
        Ok(row.map(|r| r.into_domain()))
    }

    async fn find_by_stable_key(&self, key: &str) -> Result<Option<Product>> {
        let row = sqlx::query_as::<_, ProductRow>("SELECT * FROM products WHERE stable_key = $1")
            .bind(key)
            .fetch_optional(&self.pool)
            .await?;
        Ok(row.map(|r| r.into_domain()))
    }

    async fn find_by_slug(&self, slug: &str) -> Result<Option<Product>> {
        let row = sqlx::query_as::<_, ProductRow>("SELECT * FROM products WHERE slug = $1")
            .bind(slug)
            .fetch_optional(&self.pool)
            .await?;
        Ok(row.map(|r| r.into_domain()))
    }

    async fn list_all(&self) -> Result<Vec<Product>> {
        let rows = sqlx::query_as::<_, ProductRow>("SELECT * FROM products ORDER BY created_at")
            .fetch_all(&self.pool)
            .await?;
        Ok(rows.into_iter().map(|r| r.into_domain()).collect())
    }

    async fn update(&self, product: &Product) -> Result<()> {
        sqlx::query(
            "UPDATE products SET name = $1, slug = $2, description = $3, status = $4, product_type = $5, updated_at = $6
             WHERE id = $7",
        )
        .bind(&product.name)
        .bind(&product.slug)
        .bind(&product.description)
        .bind(product.status.as_str())
        .bind(product.product_type.as_str())
        .bind(product.updated_at.to_rfc3339())
        .bind(product.id.to_string())
        .execute(&self.pool)
        .await?;
        Ok(())
    }

    async fn delete(&self, id: Uuid) -> Result<()> {
        sqlx::query("DELETE FROM products WHERE id = $1")
            .bind(id.to_string())
            .execute(&self.pool)
            .await
            .map_err(|error| crate::error::AppError::delete_conflict(
                error,
                "Product cannot be deleted while related catalog, license, organization, key, or release records exist.",
            ))?;
        Ok(())
    }
}

#[derive(sqlx::FromRow)]
struct ProductRow {
    id: String,
    stable_key: String,
    name: String,
    slug: String,
    description: Option<String>,
    status: String,
    product_type: String,
    created_at: String,
    updated_at: String,
}

impl ProductRow {
    fn into_domain(self) -> Product {
        Product {
            id: Uuid::parse_str(&self.id).expect("invalid product id"),
            stable_key: self.stable_key,
            name: self.name,
            slug: self.slug,
            description: self.description,
            status: ProductStatus::from_str(&self.status).unwrap_or(ProductStatus::Active),
            product_type: ProductType::from_str(&self.product_type)
                .unwrap_or(ProductType::DesktopApplication),
            created_at: chrono::DateTime::parse_from_rfc3339(&self.created_at)
                .map(|dt| dt.with_timezone(&chrono::Utc))
                .unwrap_or_else(|_| chrono::Utc::now()),
            updated_at: chrono::DateTime::parse_from_rfc3339(&self.updated_at)
                .map(|dt| dt.with_timezone(&chrono::Utc))
                .unwrap_or_else(|_| chrono::Utc::now()),
        }
    }
}
