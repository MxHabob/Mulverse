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

use sqlx::sqlite::{SqliteConnectOptions, SqliteJournalMode, SqlitePoolOptions, SqliteSynchronous};
use sqlx::SqlitePool;
use std::str::FromStr;

/// Initialize the SQLite connection pool with WAL mode for concurrent reads.
pub async fn init_pool(database_url: &str) -> Result<SqlitePool, sqlx::Error> {
    let options = SqliteConnectOptions::from_str(database_url)?
        .journal_mode(SqliteJournalMode::Wal)
        .synchronous(SqliteSynchronous::Normal)
        .create_if_missing(true)
        .foreign_keys(true);

    SqlitePoolOptions::new()
        .max_connections(5)
        .connect_with(options)
        .await
}
