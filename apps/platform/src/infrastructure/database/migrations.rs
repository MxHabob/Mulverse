use sqlx::SqlitePool;

/// Run all database migrations in order.
/// Each migration is idempotent (uses IF NOT EXISTS).
pub async fn run(pool: &SqlitePool) -> Result<(), sqlx::Error> {
    // Ensure migrations tracking table exists
    sqlx::query(
        "CREATE TABLE IF NOT EXISTS _migrations (
            version INTEGER PRIMARY KEY,
            name TEXT NOT NULL,
            applied_at TEXT NOT NULL DEFAULT (datetime('now'))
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
            4,
            "create_entitlements",
            include_str!("sql/004_entitlements.sql"),
        ),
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
            17,
            "repair_seeded_baseline",
            include_str!("sql/017_repair_seeded_baseline.sql"),
        ),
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

            sqlx::query("INSERT INTO _migrations (version, name) VALUES (?, ?)")
                .bind(version)
                .bind(name)
                .execute(pool)
                .await?;
        }
    }

    tracing::info!("All migrations applied successfully");
    Ok(())
}
