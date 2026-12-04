pub mod activations_repo;
pub mod application_keys_repo;
pub mod applications_repo;
pub mod artifacts_repo;
pub mod audit_repo;
pub mod catalog_repo;
pub mod commerce_migrations;
pub mod commerce_repo;
pub mod customers_repo;
pub mod deployments_repo;
pub mod employees_repo;
pub mod entities;
pub mod entitlements_repo;
pub mod licenses_repo;
pub mod migrations;
pub mod orbis_api_keys_repo;
pub mod rbac_repo;
pub mod releases_repo;
pub mod seed;
pub mod signing_repo;
pub mod users_repo;

use sea_orm::{ConnectOptions, Database, DatabaseConnection};

/// Initialize the PostgreSQL connection.
pub async fn init_pool(database_url: &str) -> Result<DatabaseConnection, sea_orm::DbErr> {
    let mut options = ConnectOptions::new(database_url.to_string());
    options.max_connections(5);
    Database::connect(options).await
}
