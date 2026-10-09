pub mod activations_repo;
pub mod artifacts_repo;
pub mod audit_repo;
pub mod catalog_repo;
pub mod employees_repo;
pub mod entitlements_repo;
pub mod licenses_repo;
pub mod migrations;
pub mod organizations_repo;
pub mod product_keys_repo;
pub mod products_repo;
pub mod rbac_repo;
pub mod releases_repo;
pub mod signing_repo;
pub mod users_repo;

use sqlx::PgPool;
use sqlx::postgres::PgPoolOptions;

/// Initialize the PostgreSQL connection pool.
pub async fn init_pool(database_url: &str) -> Result<PgPool, sqlx::Error> {
    PgPoolOptions::new()
        .max_connections(5)
        .connect(database_url)
        .await
}
