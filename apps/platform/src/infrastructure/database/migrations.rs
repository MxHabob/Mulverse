use sea_orm::{
    ActiveModelTrait, ActiveValue::Set, ConnectionTrait, DatabaseBackend, DatabaseConnection,
    EntityTrait, QueryOrder, Statement,
};

use super::entities;

/// Run all database migrations in order.
/// Each migration is idempotent (uses IF NOT EXISTS).
pub async fn run(db: &DatabaseConnection) -> Result<(), sea_orm::DbErr> {
    db.execute(Statement::from_string(
        DatabaseBackend::Postgres,
        "CREATE TABLE IF NOT EXISTS _migrations (
            version BIGINT PRIMARY KEY,
            name TEXT NOT NULL,
            applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP::text
        )",
    ))
    .await?;

    let applied: Vec<i64> = entities::_migrations::Entity::find()
        .order_by_asc(entities::_migrations::Column::Version)
        .all(db)
        .await?
        .into_iter()
        .map(|migration| migration.version)
        .collect();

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
        // This creates entitlement_definitions and limit_definitions referenced by migration 6.
        (
            18,
            "entitlements_and_plan_configuration",
            include_str!("sql/018_entitlements_and_plan_configuration.sql"),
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
            19,
            "normalize_entitlement_types",
            include_str!("sql/019_normalize_entitlement_types.sql"),
        ),
        // Version 17 is intentionally not applied because it could overwrite seeded data.
    ];

    for (version, name, sql) in &migrations {
        if !applied.contains(version) {
            tracing::info!("Applying migration {}: {}", version, name);

            for statement in sql.split(';') {
                let trimmed = statement.trim();
                if !trimmed.is_empty() {
                    db.execute(Statement::from_string(
                        DatabaseBackend::Postgres,
                        trimmed.to_owned(),
                    ))
                    .await?;
                }
            }

            entities::_migrations::ActiveModel {
                version: Set(*version),
                name: Set((*name).to_owned()),
                applied_at: Set(chrono::Utc::now().to_rfc3339()),
            }
            .insert(db)
            .await?;
        }
    }

    tracing::info!("All migrations applied successfully");
    Ok(())
}

#[cfg(test)]
mod tests {
    use sea_orm::{
        ActiveModelTrait, ActiveValue::Set, ColumnTrait, ConnectOptions, ConnectionTrait, Database,
        DatabaseBackend, EntityTrait, QueryFilter, Statement,
    };

    use super::{entities, run};

    #[tokio::test]
    async fn rerunning_seed_migrations_preserves_existing_user_data() {
        let database_url = std::env::var("MULVERSE_TEST_DATABASE_URL")
            .expect("MULVERSE_TEST_DATABASE_URL must be set to run database tests");
        let mut options = ConnectOptions::new(database_url.clone());
        options.max_connections(1);
        let admin_db = Database::connect(options)
            .await
            .expect("Failed to connect to the PostgreSQL test database");
        let schema = format!("mulverse_test_{}", uuid::Uuid::new_v4().simple());
        admin_db
            .execute(Statement::from_string(
                DatabaseBackend::Postgres,
                format!("CREATE SCHEMA {schema}"),
            ))
            .await
            .expect("Failed to create an isolated test schema");
        let separator = if database_url.contains('?') { '&' } else { '?' };
        let schema_url = format!("{database_url}{separator}options=-c%20search_path%3D{schema}");
        let mut options = ConnectOptions::new(schema_url);
        options.max_connections(1);
        let db = Database::connect(options)
            .await
            .expect("Failed to connect to the isolated PostgreSQL test schema");

        run(&db).await.expect("Failed to run initial migrations");

        let user = entities::users::Entity::find()
            .filter(entities::users::Column::Email.eq("admin@mulverse.com"))
            .one(&db)
            .await
            .expect("Failed to find seeded user")
            .expect("Seeded user should exist");
        let mut user: entities::users::ActiveModel = user.into();
        user.password_hash = Set(Some("existing-password-hash".to_owned()));
        user.status = Set("suspended".to_owned());
        user.email_verified = Set(false);
        user.update(&db)
            .await
            .expect("Failed to set existing user data");

        entities::_migrations::Entity::delete_many()
            .filter(entities::_migrations::Column::Version.gte(15))
            .exec(&db)
            .await
            .expect("Failed to reset seed migration history");

        run(&db).await.expect("Failed to rerun seed migrations");

        let user = entities::users::Entity::find()
            .filter(entities::users::Column::Email.eq("admin@mulverse.com"))
            .one(&db)
            .await
            .expect("Failed to query seeded user")
            .expect("Seeded user should still exist");

        assert_eq!(
            user.password_hash.as_deref(),
            Some("existing-password-hash")
        );
        assert_eq!(user.status, "suspended");
        assert!(!user.email_verified);

        drop(db);
        admin_db
            .execute(Statement::from_string(
                DatabaseBackend::Postgres,
                format!("DROP SCHEMA {schema} CASCADE"),
            ))
            .await
            .expect("Failed to remove the isolated test schema");
    }
}
