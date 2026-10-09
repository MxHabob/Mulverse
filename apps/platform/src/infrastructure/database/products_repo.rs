use crate::domain::products::{Product, ProductRepository, ProductStatus, ProductType};
use crate::error::Result;
use crate::infrastructure::database::entities::products::{ActiveModel, Column, Entity, Model};
use sea_orm::{
    ActiveModelTrait, ColumnTrait, DatabaseConnection, EntityTrait, QueryFilter, QueryOrder, Set,
};
use uuid::Uuid;

pub struct PgProductRepository {
    pool: DatabaseConnection,
}

impl PgProductRepository {
    pub fn new(pool: DatabaseConnection) -> Self {
        Self { pool }
    }
}

#[async_trait::async_trait]
impl ProductRepository for PgProductRepository {
    async fn create(&self, product: &Product) -> Result<()> {
        ActiveModel {
            id: Set(product.id.to_string()),
            stable_key: Set(product.stable_key.clone()),
            name: Set(product.name.clone()),
            slug: Set(product.slug.clone()),
            description: Set(product.description.clone()),
            status: Set(product.status.as_str().to_string()),
            product_type: Set(product.product_type.as_str().to_string()),
            created_at: Set(product.created_at.to_rfc3339()),
            updated_at: Set(product.updated_at.to_rfc3339()),
        }
        .insert(&self.pool)
        .await?;
        Ok(())
    }

    async fn find_by_id(&self, id: Uuid) -> Result<Option<Product>> {
        let model = Entity::find()
            .filter(Column::Id.eq(id.to_string()))
            .one(&self.pool)
            .await?;
        Ok(model.map(Model::into_domain))
    }

    async fn find_by_stable_key(&self, key: &str) -> Result<Option<Product>> {
        let model = Entity::find()
            .filter(Column::StableKey.eq(key))
            .one(&self.pool)
            .await?;
        Ok(model.map(Model::into_domain))
    }

    async fn find_by_slug(&self, slug: &str) -> Result<Option<Product>> {
        let model = Entity::find()
            .filter(Column::Slug.eq(slug))
            .one(&self.pool)
            .await?;
        Ok(model.map(Model::into_domain))
    }

    async fn list_all(&self) -> Result<Vec<Product>> {
        let models = Entity::find()
            .order_by_asc(Column::CreatedAt)
            .all(&self.pool)
            .await?;
        Ok(models.into_iter().map(Model::into_domain).collect())
    }

    async fn update(&self, product: &Product) -> Result<()> {
        ActiveModel {
            id: Set(product.id.to_string()),
            name: Set(product.name.clone()),
            slug: Set(product.slug.clone()),
            description: Set(product.description.clone()),
            status: Set(product.status.as_str().to_string()),
            product_type: Set(product.product_type.as_str().to_string()),
            updated_at: Set(product.updated_at.to_rfc3339()),
            ..Default::default()
        }
        .update(&self.pool)
        .await?;
        Ok(())
    }

    async fn delete(&self, id: Uuid) -> Result<()> {
        Entity::delete_by_id(id.to_string())
            .exec(&self.pool)
            .await
            .map_err(|error| {
                crate::error::AppError::delete_conflict(
                    error,
                    "Product cannot be deleted while related catalog, license, organization, key, or release records exist.",
                )
            })?;
        Ok(())
    }
}

impl Model {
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
