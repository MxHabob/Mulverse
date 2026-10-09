use sqlx::PgPool;

/// Run all database migrations in order.
/// Each migration is idempotent (uses IF NOT EXISTS).
pub async fn run(pool: &PgPool) -> Result<(), sqlx::Error> {
    // Ensure migrations tracking table exists
    sqlx::query(
        "CREATE TABLE IF NOT EXISTS _migrations (
            version BIGINT PRIMARY KEY,
            name TEXT NOT NULL,
            applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP::text
        )",
    )
    .execute(pool)
    .await?;

    let applied: Vec<i64> = sqlx::query_scalar("SELECT version FROM _migrations ORDER BY version")
        .fetch_all(pool)
        .await?;

    let migrations: Vec<(i64, &str, &str)> = vec![
        (1, "create_products", include_str!("sql/001_products.sql")),
        (
            2,
            "create_organizations",
            include_str!("sql/002_organizations.sql"),
        ),
        (3, "create_catalog", include_str!("sql/003_catalog.sql")),
        (
            5,
            "create_product_keys",
            include_str!("sql/005_product_keys.sql"),
        ),
        (6, "create_licenses", include_str!("sql/006_licenses.sql")),
        (
            7,
            "create_activations",
            include_str!("sql/007_activations.sql"),
        ),
        (
            8,
            "create_signing_keys",
            include_str!("sql/008_signing_keys.sql"),
        ),
        (9, "create_releases", include_str!("sql/009_releases.sql")),
        (
            10,
            "create_artifacts",
            include_str!("sql/010_artifacts.sql"),
        ),
        (
            11,
            "create_audit_events",
            include_str!("sql/011_audit_events.sql"),
        ),
        (
            12,
            "create_users_and_identity",
            include_str!("sql/012_users_and_identity.sql"),
        ),
        (
            13,
            "create_employees_and_departments",
            include_str!("sql/013_employees_and_departments.sql"),
        ),
        (
            14,
            "create_rbac_and_memberships",
            include_str!("sql/014_rbac_and_memberships.sql"),
        ),
        (
            15,
            "seed_initial_data",
            include_str!("sql/015_seed_data.sql"),
        ),
        (
            16,
            "unique_license_product_keys",
            include_str!("sql/016_license_product_key_unique.sql"),
        ),
        (
            18,
            "entitlements_and_plan_configuration",
            include_str!("sql/018_entitlements_and_plan_configuration.sql"),
        ),
        (
            19,
            "normalize_entitlement_types",
            include_str!("sql/019_normalize_entitlement_types.sql"),
        ),
        // Version 17 is intentionally not applied because it could overwrite seeded data.
    ];

    for (version, name, sql) in &migrations {
        if !applied.contains(version) {
            tracing::info!("Applying migration {}: {}", version, name);

            // Execute each statement in the migration
            for statement in sql.split(';') {
                let trimmed = statement.trim();
                if !trimmed.is_empty() {
                    sqlx::query(trimmed).execute(pool).await?;
                }
            }

            sqlx::query("INSERT INTO _migrations (version, name) VALUES ($1, $2)")
                .bind(version)
                .bind(name)
                .execute(pool)
                .await?;
        }
    }

    tracing::info!("All migrations applied successfully");
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::run;
    use sqlx::postgres::PgPoolOptions;
    use sqlx::Executor;

    #[tokio::test]
    async fn rerunning_seed_migrations_preserves_existing_user_data() {
        let database_url = std::env::var("MULVERSE_TEST_DATABASE_URL")
            .expect("MULVERSE_TEST_DATABASE_URL must be set to run database tests");
        let admin_pool = PgPoolOptions::new()
            .max_connections(1)
            .connect(&database_url)
            .await
            .expect("Failed to connect to the PostgreSQL test database");
        let schema = format!("mulverse_test_{}", uuid::Uuid::new_v4().simple());
        let create_schema = format!("CREATE SCHEMA {schema}");
        admin_pool
            .execute(create_schema.as_str())
            .await
            .expect("Failed to create an isolated test schema");
        let separator = if database_url.contains('?') { '&' } else { '?' };
        let schema_url =
            format!("{database_url}{separator}options=-c%20search_path%3D{schema}");
        let pool = PgPoolOptions::new()
            .max_connections(1)
            .connect(&schema_url)
            .await
            .expect("Failed to connect to the isolated PostgreSQL test schema");
        drop(admin_pool);

        run(&pool).await.expect("Failed to run initial migrations");

        sqlx::query(
            "UPDATE users
             SET password_hash = 'existing-password-hash',
                 status = 'suspended',
                 email_verified = FALSE
             WHERE email = 'admin@mulverse.com'",
        )
        .execute(&pool)
        .await
        .expect("Failed to set existing user data");

        sqlx::query("DELETE FROM _migrations WHERE version >= 15")
            .execute(&pool)
            .await
            .expect("Failed to reset seed migration history");

        run(&pool)
            .await
            .expect("Failed to rerun seed migrations");

        let user = sqlx::query_as::<_, (Option<String>, String, bool)>(
            "SELECT password_hash, status, email_verified
             FROM users
             WHERE email = 'admin@mulverse.com'",
        )
        .fetch_one(&pool)
        .await
        .expect("Seeded user should still exist");

        assert_eq!(
            user,
            (
                Some("existing-password-hash".to_string()),
                "suspended".to_string(),
                false,
            )
        );
    }
}
