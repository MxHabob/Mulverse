use chrono::Utc;
use serde::Deserialize;
use std::sync::Arc;
use uuid::Uuid;

use crate::domain::audit::{AuditEvent, AuditRepository};
use crate::domain::products::{Product, ProductRepository, ProductStatus, ProductType};
use crate::error::{AppError, Result};

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct CreateProductRequest {
    pub stable_key: String,
    pub name: String,
    pub slug: String,
    pub description: Option<String>,
    pub product_type: ProductType,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct UpdateProductRequest {
    pub name: Option<String>,
    pub description: Option<String>,
    pub status: Option<ProductStatus>,
    pub product_type: Option<ProductType>,
}

pub struct ProductService {
    product_repo: Arc<dyn ProductRepository>,
    audit_repo: Arc<dyn AuditRepository>,
}

impl ProductService {
    pub fn new(
        product_repo: Arc<dyn ProductRepository>,
        audit_repo: Arc<dyn AuditRepository>,
    ) -> Self {
        Self {
            product_repo,
            audit_repo,
        }
    }

    pub async fn create_product(&self, req: CreateProductRequest) -> Result<Product> {
        let stable_key = req.stable_key.trim().to_uppercase();
        if stable_key.is_empty() {
            return Err(AppError::validation("Product stable_key cannot be empty"));
        }
        let slug = req.slug.trim().to_lowercase();
        if slug.is_empty() {
            return Err(AppError::validation("Product slug cannot be empty"));
        }
        let name = req.name.trim().to_string();
        if name.is_empty() {
            return Err(AppError::validation("Product name cannot be empty"));
        }

        if let Some(existing) = self.product_repo.find_by_stable_key(&stable_key).await? {
            return Err(AppError::conflict(format!(
                "Product with stable_key '{stable_key}' already exists (ID: {})",
                existing.id
            )));
        }

        if let Some(existing) = self.product_repo.find_by_slug(&slug).await? {
            return Err(AppError::conflict(format!(
                "Product with slug '{slug}' already exists (ID: {})",
                existing.id
            )));
        }

        let now = Utc::now();
        let product = Product {
            id: Uuid::new_v4(),
            stable_key,
            name,
            slug,
            description: req.description,
            status: ProductStatus::Active,
            product_type: req.product_type,
            created_at: now,
            updated_at: now,
        };

        self.product_repo.create(&product).await?;

        let audit = AuditEvent::new(
            "PRODUCT_CREATED",
            "Product",
            product.id.to_string(),
            "CREATE",
        )
        .with_product(product.id)
        .with_details(format!("Created product {}", product.name));
        let _ = self.audit_repo.create(&audit).await;

        Ok(product)
    }

    pub async fn get_product(&self, id: Uuid) -> Result<Product> {
        self.product_repo
            .find_by_id(id)
            .await?
            .ok_or_else(|| AppError::not_found("Product", id.to_string()))
    }

    pub async fn get_product_by_key(&self, key: &str) -> Result<Product> {
        self.product_repo
            .find_by_stable_key(key)
            .await?
            .ok_or_else(|| AppError::not_found("Product", key))
    }

    pub async fn get_product_by_slug(&self, slug: &str) -> Result<Product> {
        self.product_repo
            .find_by_slug(slug)
            .await?
            .ok_or_else(|| AppError::not_found("Product", slug))
    }

    pub async fn list_products(&self) -> Result<Vec<Product>> {
        self.product_repo.list_all().await
    }

    pub async fn update_product(&self, id: Uuid, req: UpdateProductRequest) -> Result<Product> {
        let mut product = self.get_product(id).await?;

        if let Some(name) = req.name {
            let name = name.trim().to_string();
            if !name.is_empty() {
                product.name = name;
            }
        }
        if req.description.is_some() {
            product.description = req.description;
        }
        if let Some(status) = req.status {
            product.status = status;
        }
        if let Some(pt) = req.product_type {
            product.product_type = pt;
        }
        product.updated_at = Utc::now();

        self.product_repo.update(&product).await?;

        let audit = AuditEvent::new(
            "PRODUCT_UPDATED",
            "Product",
            product.id.to_string(),
            "UPDATE",
        )
        .with_product(product.id)
        .with_details(format!("Updated product {}", product.name));
        let _ = self.audit_repo.create(&audit).await;

        Ok(product)
    }

    pub async fn delete_product(&self, id: Uuid) -> Result<()> {
        let product = self.get_product(id).await?;
        self.product_repo.delete(id).await?;

        let audit = AuditEvent::new("PRODUCT_DELETED", "Product", id.to_string(), "DELETE")
            .with_details(format!("Deleted product {}", product.name));
        let _ = self.audit_repo.create(&audit).await;

        Ok(())
    }
}
