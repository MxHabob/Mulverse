use sea_orm::{
    ConnectionTrait, DatabaseBackend, DatabaseConnection, Schema, Statement, TransactionTrait,
    sea_query::Index,
};

use super::{entities, seed};

macro_rules! ensure_entity {
    ($db:expr, $schema:expr, $entity:expr) => {{
        let table = $schema
            .create_table_from_entity($entity)
            .if_not_exists()
            .to_owned();
        $db.execute($db.get_database_backend().build(&table))
            .await?;

        for mut index in $schema.create_index_from_entity($entity) {
            index.if_not_exists();
            $db.execute($db.get_database_backend().build(&index))
                .await?;
        }
    }};
}

/// Create missing tables and indexes, apply versioned schema migrations, then seed data.
pub async fn run(db: &DatabaseConnection) -> Result<(), sea_orm::DbErr> {
    run_legacy_domain_renames(db).await?;

    let schema = Schema::new(DatabaseBackend::Postgres);

    ensure_entity!(db, schema, entities::applications::Entity);
    ensure_entity!(db, schema, entities::customers::Entity);
    ensure_entity!(db, schema, entities::users::Entity);
    ensure_entity!(db, schema, entities::signing_keys::Entity);
    ensure_entity!(db, schema, entities::entitlement_definitions::Entity);
    ensure_entity!(db, schema, entities::limit_definitions::Entity);
    ensure_entity!(db, schema, entities::application_customers::Entity);
    ensure_entity!(db, schema, entities::application_editions::Entity);
    ensure_entity!(db, schema, entities::application_plans::Entity);
    ensure_entity!(db, schema, entities::application_keys::Entity);
    ensure_entity!(db, schema, entities::departments::Entity);
    ensure_entity!(db, schema, entities::roles::Entity);
    ensure_entity!(db, schema, entities::deployments::Entity);
    ensure_entity!(db, schema, entities::deployment_endpoints::Entity);
    ensure_entity!(db, schema, entities::orbis_api_keys::Entity);
    ensure_entity!(db, schema, entities::employees::Entity);
    ensure_entity!(db, schema, entities::permissions::Entity);
    ensure_entity!(db, schema, entities::release_channels::Entity);
    ensure_entity!(db, schema, entities::customer_memberships::Entity);
    ensure_entity!(db, schema, entities::customer_invitations::Entity);
    ensure_entity!(db, schema, entities::licenses::Entity);
    ensure_entity!(db, schema, entities::license_entitlements::Entity);
    ensure_entity!(db, schema, entities::license_limits::Entity);
    ensure_entity!(db, schema, entities::activations::Entity);
    ensure_entity!(db, schema, entities::trial_devices::Entity);
    db.execute_unprepared("ALTER TABLE trial_devices ADD COLUMN IF NOT EXISTS application_id TEXT")
        .await?;
    ensure_entity!(db, schema, entities::trial_challenges::Entity);
    ensure_entity!(db, schema, entities::releases::Entity);
    ensure_entity!(db, schema, entities::release_artifacts::Entity);
    ensure_entity!(db, schema, entities::audit_events::Entity);
    ensure_entity!(db, schema, entities::user_sessions::Entity);
    ensure_entity!(db, schema, entities::role_permissions::Entity);
    ensure_entity!(db, schema, entities::membership_roles::Entity);
    ensure_entity!(db, schema, entities::department_resources::Entity);
    ensure_entity!(db, schema, entities::plan_entitlements::Entity);
    ensure_entity!(db, schema, entities::plan_limits::Entity);

    ensure_composite_indexes(db).await?;
    run_schema_migrations(db).await?;
    super::commerce_migrations::up(db).await?;
    seed::run(db).await?;

    tracing::info!("Database schema is up to date and seed data is present");
    Ok(())
}

async fn run_legacy_domain_renames(db: &DatabaseConnection) -> Result<(), sea_orm::DbErr> {
    let tx = db.begin().await?;
    for (legacy, current) in [
        ("products", "applications"),
        ("organizations", "customers"),
        ("product_editions", "application_editions"),
        ("product_plans", "application_plans"),
        ("product_organizations", "application_customers"),
        ("product_keys", "application_keys"),
        ("organization_memberships", "customer_memberships"),
        ("organization_invitations", "customer_invitations"),
    ] {
        tx.execute_unprepared(&format!(
            "DO $$
             DECLARE target_has_rows BOOLEAN;
             BEGIN
                 IF to_regclass(format('%I.%I', current_schema(), '{legacy}')) IS NOT NULL THEN
                     IF to_regclass(format('%I.%I', current_schema(), '{current}')) IS NOT NULL THEN
                         EXECUTE format(
                             'SELECT EXISTS (SELECT 1 FROM %I.%I LIMIT 1)',
                             current_schema(),
                             '{current}'
                         ) INTO target_has_rows;
                         IF target_has_rows THEN
                             RAISE EXCEPTION
                                 'Cannot migrate legacy table {legacy}: {current} already contains data';
                         END IF;
                         EXECUTE format(
                             'DROP TABLE %I.%I',
                             current_schema(),
                             '{current}'
                         );
                     END IF;
                     EXECUTE format(
                         'ALTER TABLE %I.%I RENAME TO %I',
                         current_schema(),
                         '{legacy}',
                         '{current}'
                     );
                 END IF;
             END $$;"
        ))
        .await?;
    }

    for (table, legacy, current) in [
        ("applications", "product_type", "application_type"),
        ("application_editions", "product_id", "application_id"),
        ("application_plans", "product_id", "application_id"),
        ("application_customers", "product_id", "application_id"),
        ("application_customers", "organization_id", "customer_id"),
        ("application_keys", "product_id", "application_id"),
        (
            "application_keys",
            "issued_to_organization_id",
            "issued_to_customer_id",
        ),
        ("entitlement_definitions", "product_id", "application_id"),
        ("limit_definitions", "product_id", "application_id"),
        ("licenses", "product_id", "application_id"),
        ("licenses", "organization_id", "customer_id"),
        (
            "licenses",
            "product_organization_id",
            "application_customer_id",
        ),
        ("licenses", "product_key_id", "application_key_id"),
        ("activations", "product_id", "application_id"),
        ("activations", "organization_id", "customer_id"),
        ("release_channels", "product_id", "application_id"),
        ("releases", "product_id", "application_id"),
        ("audit_events", "product_id", "application_id"),
        ("audit_events", "organization_id", "customer_id"),
        ("orbis_api_keys", "organization_id", "customer_id"),
        (
            "orbis_api_keys",
            "product_organization_id",
            "application_customer_id",
        ),
        ("departments", "organization_id", "customer_id"),
        ("employees", "organization_id", "customer_id"),
        ("roles", "organization_id", "customer_id"),
        ("roles", "product_id", "application_id"),
        ("customer_memberships", "organization_id", "customer_id"),
        ("customer_invitations", "organization_id", "customer_id"),
        ("trial_devices", "organization_id", "customer_id"),
    ] {
        tx.execute_unprepared(&format!(
            "DO $$
             BEGIN
                 IF EXISTS (
                     SELECT 1 FROM information_schema.columns
                     WHERE table_schema = current_schema()
                       AND table_name = '{table}'
                       AND column_name = '{legacy}'
                 ) THEN
                     IF EXISTS (
                         SELECT 1 FROM information_schema.columns
                         WHERE table_schema = current_schema()
                           AND table_name = '{table}'
                           AND column_name = '{current}'
                     ) THEN
                         RAISE EXCEPTION
                             'Cannot migrate {table}.{legacy}: {table}.{current} already exists';
                     END IF;
                     EXECUTE format(
                         'ALTER TABLE %I.%I RENAME COLUMN %I TO %I',
                         current_schema(),
                         '{table}',
                         '{legacy}',
                         '{current}'
                     );
                 END IF;
             END $$;"
        ))
        .await?;
    }
    tx.commit().await?;
    Ok(())
}

async fn run_schema_migrations(db: &DatabaseConnection) -> Result<(), sea_orm::DbErr> {
    db.execute_unprepared(
        "CREATE TABLE IF NOT EXISTS schema_migrations (
            version BIGINT PRIMARY KEY,
            applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )",
    )
    .await?;

    let migration_applied = db
        .query_one(Statement::from_string(
            DatabaseBackend::Postgres,
            "SELECT version FROM schema_migrations WHERE version = 1".to_owned(),
        ))
        .await?
        .is_some();
    if !migration_applied {
        let tx = db.begin().await?;
        let has_legacy_activation_limit = tx
            .query_one(Statement::from_string(
                DatabaseBackend::Postgres,
                "SELECT column_name FROM information_schema.columns
             WHERE table_schema = current_schema()
               AND table_name = 'licenses'
               AND column_name = 'max_activations'"
                    .to_owned(),
            ))
            .await?
            .is_some();
        let has_legacy_limit_key = tx
            .query_one(Statement::from_string(
                DatabaseBackend::Postgres,
                "SELECT column_name FROM information_schema.columns
                 WHERE table_schema = current_schema()
                   AND table_name = 'license_limits'
                   AND column_name = 'limit_key'"
                    .to_owned(),
            ))
            .await?
            .is_some();

        if has_legacy_activation_limit {
            tx.execute_unprepared(
            "INSERT INTO limit_definitions
                (id, application_id, stable_key, name, description, unit, status, created_at, updated_at)
             SELECT gen_random_uuid()::text, licenses.application_id, 'devices.max',
                    'Maximum Devices', 'Maximum concurrently activated devices.',
                    'devices', 'active', NOW()::text, NOW()::text
             FROM licenses
             WHERE licenses.max_activations IS NOT NULL
             ON CONFLICT (application_id, stable_key) DO NOTHING",
        )
        .await?;
            let insert_license_limits = if has_legacy_limit_key {
                "INSERT INTO license_limits
                    (id, license_id, limit_definition_id, limit_key, max_value, created_at)
                 SELECT gen_random_uuid()::text, licenses.id, limit_definitions.id,
                        limit_definitions.stable_key, licenses.max_activations::BIGINT, NOW()::text
                 FROM licenses
                 JOIN limit_definitions
                   ON limit_definitions.application_id = licenses.application_id
                  AND limit_definitions.stable_key = 'devices.max'
                 WHERE licenses.max_activations IS NOT NULL
                 ON CONFLICT (license_id, limit_definition_id)
                 DO UPDATE SET max_value = EXCLUDED.max_value"
            } else {
                "INSERT INTO license_limits
                    (id, license_id, limit_definition_id, max_value, created_at)
                 SELECT gen_random_uuid()::text, licenses.id, limit_definitions.id,
                        licenses.max_activations::BIGINT, NOW()::text
                 FROM licenses
                 JOIN limit_definitions
                   ON limit_definitions.application_id = licenses.application_id
                  AND limit_definitions.stable_key = 'devices.max'
                 WHERE licenses.max_activations IS NOT NULL
                 ON CONFLICT (license_id, limit_definition_id)
                 DO UPDATE SET max_value = EXCLUDED.max_value"
            };
            tx.execute_unprepared(insert_license_limits).await?;
        }

        tx.execute_unprepared(
            "ALTER TABLE licenses
            ALTER COLUMN issued_at TYPE TIMESTAMPTZ USING issued_at::TIMESTAMPTZ,
            ALTER COLUMN valid_from TYPE TIMESTAMPTZ USING valid_from::TIMESTAMPTZ,
            ALTER COLUMN valid_until TYPE TIMESTAMPTZ USING valid_until::TIMESTAMPTZ,
            ALTER COLUMN suspended_at TYPE TIMESTAMPTZ USING suspended_at::TIMESTAMPTZ,
            ALTER COLUMN revoked_at TYPE TIMESTAMPTZ USING revoked_at::TIMESTAMPTZ,
            ALTER COLUMN created_at TYPE TIMESTAMPTZ USING created_at::TIMESTAMPTZ,
            ALTER COLUMN updated_at TYPE TIMESTAMPTZ USING updated_at::TIMESTAMPTZ",
        )
        .await?;
        tx.execute_unprepared(
            "ALTER TABLE plan_limits ALTER COLUMN max_value DROP NOT NULL;
         ALTER TABLE license_limits ALTER COLUMN max_value DROP NOT NULL;
         ALTER TABLE plan_limits DROP CONSTRAINT IF EXISTS ck_plan_limits_nonnegative;
         ALTER TABLE license_limits DROP CONSTRAINT IF EXISTS ck_license_limits_nonnegative;
         ALTER TABLE plan_limits ADD CONSTRAINT ck_plan_limits_nonnegative
             CHECK (max_value IS NULL OR max_value >= 0);
         ALTER TABLE license_limits ADD CONSTRAINT ck_license_limits_nonnegative
             CHECK (max_value IS NULL OR max_value >= 0)",
        )
        .await?;
        tx.execute_unprepared(
            "ALTER TABLE license_entitlements DROP COLUMN IF EXISTS entitlement_key;
         ALTER TABLE license_limits DROP COLUMN IF EXISTS limit_key",
        )
        .await?;
        if has_legacy_activation_limit {
            tx.execute_unprepared("ALTER TABLE licenses DROP COLUMN max_activations")
                .await?;
        }

        tx.execute_unprepared(
            "CREATE UNIQUE INDEX IF NOT EXISTS uq_application_editions_application_id_id
             ON application_editions (application_id, id);
         CREATE UNIQUE INDEX IF NOT EXISTS uq_application_plans_application_id_id
             ON application_plans (application_id, id);
         CREATE UNIQUE INDEX IF NOT EXISTS uq_application_plans_id_edition_id
             ON application_plans (id, edition_id);
         CREATE UNIQUE INDEX IF NOT EXISTS uq_application_customers_application_customer_id
             ON application_customers (application_id, customer_id, id);
         CREATE UNIQUE INDEX IF NOT EXISTS uq_licenses_id_application_org
             ON licenses (id, application_id, customer_id);
         ALTER TABLE application_plans
             ADD CONSTRAINT fk_plans_edition_application
             FOREIGN KEY (application_id, edition_id)
             REFERENCES application_editions (application_id, id);
         ALTER TABLE licenses
             ADD CONSTRAINT fk_licenses_edition_application
             FOREIGN KEY (application_id, edition_id)
             REFERENCES application_editions (application_id, id),
             ADD CONSTRAINT fk_licenses_plan_application
             FOREIGN KEY (application_id, plan_id)
             REFERENCES application_plans (application_id, id),
             ADD CONSTRAINT fk_licenses_plan_edition
             FOREIGN KEY (plan_id, edition_id)
             REFERENCES application_plans (id, edition_id),
             ADD CONSTRAINT fk_licenses_application_customer
             FOREIGN KEY (application_id, customer_id, application_customer_id)
             REFERENCES application_customers (application_id, customer_id, id);
         ALTER TABLE application_keys
             ADD CONSTRAINT fk_application_keys_edition_application
             FOREIGN KEY (application_id, edition_id)
             REFERENCES application_editions (application_id, id),
             ADD CONSTRAINT fk_application_keys_plan_application
             FOREIGN KEY (application_id, plan_id)
             REFERENCES application_plans (application_id, id),
             ADD CONSTRAINT fk_application_keys_plan_edition
             FOREIGN KEY (plan_id, edition_id)
             REFERENCES application_plans (id, edition_id);
         ALTER TABLE activations
             ADD CONSTRAINT fk_activations_license_context
             FOREIGN KEY (license_id, application_id, customer_id)
             REFERENCES licenses (id, application_id, customer_id);
         ALTER TABLE license_entitlements
             ADD CONSTRAINT fk_license_entitlements_definition
             FOREIGN KEY (entitlement_definition_id)
             REFERENCES entitlement_definitions (id);
         ALTER TABLE license_limits
             ADD CONSTRAINT fk_license_limits_definition
             FOREIGN KEY (limit_definition_id)
             REFERENCES limit_definitions (id)",
        )
        .await?;

        tx.execute(Statement::from_string(
            DatabaseBackend::Postgres,
            "INSERT INTO schema_migrations (version) VALUES (1)".to_owned(),
        ))
        .await?;
        tx.commit().await?;
    }

    let denormalized_grants_migration_applied = db
        .query_one(Statement::from_string(
            DatabaseBackend::Postgres,
            "SELECT version FROM schema_migrations WHERE version = 2".to_owned(),
        ))
        .await?
        .is_some();
    if !denormalized_grants_migration_applied {
        let tx = db.begin().await?;
        tx.execute_unprepared(
            "ALTER TABLE license_entitlements DROP COLUMN IF EXISTS entitlement_key;
             ALTER TABLE license_limits DROP COLUMN IF EXISTS limit_key",
        )
        .await?;
        tx.execute(Statement::from_string(
            DatabaseBackend::Postgres,
            "INSERT INTO schema_migrations (version) VALUES (2)".to_owned(),
        ))
        .await?;
        tx.commit().await?;
    }

    let customer_profile_migration_applied = db
        .query_one(Statement::from_string(
            DatabaseBackend::Postgres,
            "SELECT version FROM schema_migrations WHERE version = 3".to_owned(),
        ))
        .await?
        .is_some();
    if !customer_profile_migration_applied {
        let tx = db.begin().await?;
        tx.execute_unprepared("ALTER TABLE customers ADD COLUMN IF NOT EXISTS profile_json TEXT")
            .await?;
        tx.execute(Statement::from_string(
            DatabaseBackend::Postgres,
            "INSERT INTO schema_migrations (version) VALUES (3)".to_owned(),
        ))
        .await?;
        tx.commit().await?;
    }

    let key_license_term_migration_applied = db
        .query_one(Statement::from_string(
            DatabaseBackend::Postgres,
            "SELECT version FROM schema_migrations WHERE version = 4".to_owned(),
        ))
        .await?
        .is_some();
    if !key_license_term_migration_applied {
        let tx = db.begin().await?;
        tx.execute_unprepared(
            "ALTER TABLE application_keys
             ADD COLUMN IF NOT EXISTS license_validity_days BIGINT",
        )
        .await?;
        tx.execute(Statement::from_string(
            DatabaseBackend::Postgres,
            "INSERT INTO schema_migrations (version) VALUES (4)".to_owned(),
        ))
        .await?;
        tx.commit().await?;
    }

    let key_type_migration_applied = db
        .query_one(Statement::from_string(
            DatabaseBackend::Postgres,
            "SELECT version FROM schema_migrations WHERE version = 5".to_owned(),
        ))
        .await?
        .is_some();
    if !key_type_migration_applied {
        let tx = db.begin().await?;
        tx.execute_unprepared(
            "ALTER TABLE application_keys
             ADD COLUMN IF NOT EXISTS key_type TEXT NOT NULL DEFAULT 'customer_bound';
             UPDATE application_keys
             SET key_type = CASE
                 WHEN issued_to_customer_id IS NULL THEN 'redeemable'
                 ELSE 'customer_bound'
             END",
        )
        .await?;
        tx.execute(Statement::from_string(
            DatabaseBackend::Postgres,
            "INSERT INTO schema_migrations (version) VALUES (5)".to_owned(),
        ))
        .await?;
        tx.commit().await?;
    }

    let company_scope_migration_applied = db
        .query_one(Statement::from_string(
            DatabaseBackend::Postgres,
            "SELECT version FROM schema_migrations WHERE version = 6".to_owned(),
        ))
        .await?
        .is_some();
    if !company_scope_migration_applied {
        let tx = db.begin().await?;
        tx.execute_unprepared(
            "ALTER TABLE departments ALTER COLUMN customer_id DROP NOT NULL;
             ALTER TABLE employees ALTER COLUMN customer_id DROP NOT NULL;
             ALTER TABLE roles ADD COLUMN IF NOT EXISTS department_id TEXT;
             CREATE INDEX IF NOT EXISTS idx_roles_department_id ON roles (department_id);
             CREATE UNIQUE INDEX IF NOT EXISTS idx_departments_company_code
                 ON departments (code) WHERE customer_id IS NULL;
             CREATE UNIQUE INDEX IF NOT EXISTS idx_employees_company_number
                 ON employees (employee_number) WHERE customer_id IS NULL;
             CREATE UNIQUE INDEX IF NOT EXISTS idx_employees_company_email
                 ON employees (work_email) WHERE customer_id IS NULL;
             CREATE UNIQUE INDEX IF NOT EXISTS idx_employees_company_user
                 ON employees (user_id) WHERE customer_id IS NULL AND user_id IS NOT NULL;
             CREATE UNIQUE INDEX IF NOT EXISTS idx_employees_customer_user
                 ON employees (customer_id, user_id) WHERE customer_id IS NOT NULL AND user_id IS NOT NULL;
             CREATE INDEX IF NOT EXISTS idx_department_resources_resource
                 ON department_resources (resource_type, resource_id);
             DO $$ BEGIN
                 IF NOT EXISTS (
                     SELECT 1 FROM pg_constraint
                     WHERE conrelid = 'roles'::regclass
                       AND contype = 'f'
                       AND pg_get_constraintdef(oid) LIKE 'FOREIGN KEY (department_id)%'
                 ) THEN
                     ALTER TABLE roles ADD CONSTRAINT fk_roles_department_id
                         FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE CASCADE;
                 END IF;
             END $$;",
        )
        .await?;
        tx.execute(Statement::from_string(
            DatabaseBackend::Postgres,
            "INSERT INTO schema_migrations (version) VALUES (6)".to_owned(),
        ))
        .await?;
        tx.commit().await?;
    }

    let tier_entitlement_migration_applied = db
        .query_one(Statement::from_string(
            DatabaseBackend::Postgres,
            "SELECT version FROM schema_migrations WHERE version = 7".to_owned(),
        ))
        .await?
        .is_some();
    if !tier_entitlement_migration_applied {
        let tx = db.begin().await?;
        tx.execute_unprepared(
            "ALTER TABLE plan_entitlements ADD COLUMN IF NOT EXISTS \"value\" TEXT;
             ALTER TABLE license_entitlements ADD COLUMN IF NOT EXISTS \"value\" TEXT",
        )
        .await?;
        tx.execute(Statement::from_string(
            DatabaseBackend::Postgres,
            "INSERT INTO schema_migrations (version) VALUES (7)".to_owned(),
        ))
        .await?;
        tx.commit().await?;
    }

    Ok(())
}

async fn ensure_composite_indexes(db: &DatabaseConnection) -> Result<(), sea_orm::DbErr> {
    let indexes = [
        Index::create()
            .name("idx_application_customers_application_org")
            .table(entities::application_customers::Entity)
            .col(entities::application_customers::Column::ApplicationId)
            .col(entities::application_customers::Column::CustomerId)
            .unique()
            .if_not_exists()
            .to_owned(),
        Index::create()
            .name("idx_application_editions_application_stable_key")
            .table(entities::application_editions::Entity)
            .col(entities::application_editions::Column::ApplicationId)
            .col(entities::application_editions::Column::StableKey)
            .unique()
            .if_not_exists()
            .to_owned(),
        Index::create()
            .name("idx_application_plans_edition_stable_key")
            .table(entities::application_plans::Entity)
            .col(entities::application_plans::Column::EditionId)
            .col(entities::application_plans::Column::StableKey)
            .unique()
            .if_not_exists()
            .to_owned(),
        Index::create()
            .name("idx_license_entitlements_license_definition")
            .table(entities::license_entitlements::Entity)
            .col(entities::license_entitlements::Column::LicenseId)
            .col(entities::license_entitlements::Column::EntitlementDefinitionId)
            .unique()
            .if_not_exists()
            .to_owned(),
        Index::create()
            .name("idx_license_limits_license_definition")
            .table(entities::license_limits::Entity)
            .col(entities::license_limits::Column::LicenseId)
            .col(entities::license_limits::Column::LimitDefinitionId)
            .unique()
            .if_not_exists()
            .to_owned(),
        Index::create()
            .name("idx_activations_license_installation")
            .table(entities::activations::Entity)
            .col(entities::activations::Column::LicenseId)
            .col(entities::activations::Column::InstallationId)
            .unique()
            .if_not_exists()
            .to_owned(),
        Index::create()
            .name("idx_release_channels_application_stable_key")
            .table(entities::release_channels::Entity)
            .col(entities::release_channels::Column::ApplicationId)
            .col(entities::release_channels::Column::StableKey)
            .unique()
            .if_not_exists()
            .to_owned(),
        Index::create()
            .name("idx_releases_application_version")
            .table(entities::releases::Entity)
            .col(entities::releases::Column::ApplicationId)
            .col(entities::releases::Column::Version)
            .unique()
            .if_not_exists()
            .to_owned(),
        Index::create()
            .name("idx_releases_version_sort")
            .table(entities::releases::Entity)
            .col(entities::releases::Column::VersionMajor)
            .col(entities::releases::Column::VersionMinor)
            .col(entities::releases::Column::VersionPatch)
            .if_not_exists()
            .to_owned(),
        Index::create()
            .name("idx_release_artifacts_release_platform_architecture")
            .table(entities::release_artifacts::Entity)
            .col(entities::release_artifacts::Column::ReleaseId)
            .col(entities::release_artifacts::Column::Platform)
            .col(entities::release_artifacts::Column::Architecture)
            .unique()
            .if_not_exists()
            .to_owned(),
        Index::create()
            .name("idx_audit_events_resource")
            .table(entities::audit_events::Entity)
            .col(entities::audit_events::Column::ResourceType)
            .col(entities::audit_events::Column::ResourceId)
            .if_not_exists()
            .to_owned(),
        Index::create()
            .name("idx_departments_customer_code")
            .table(entities::departments::Entity)
            .col(entities::departments::Column::CustomerId)
            .col(entities::departments::Column::Code)
            .unique()
            .if_not_exists()
            .to_owned(),
        Index::create()
            .name("idx_employees_customer_number")
            .table(entities::employees::Entity)
            .col(entities::employees::Column::CustomerId)
            .col(entities::employees::Column::EmployeeNumber)
            .unique()
            .if_not_exists()
            .to_owned(),
        Index::create()
            .name("idx_employees_customer_email")
            .table(entities::employees::Entity)
            .col(entities::employees::Column::CustomerId)
            .col(entities::employees::Column::WorkEmail)
            .unique()
            .if_not_exists()
            .to_owned(),
        Index::create()
            .name("idx_customer_memberships_customer_user")
            .table(entities::customer_memberships::Entity)
            .col(entities::customer_memberships::Column::CustomerId)
            .col(entities::customer_memberships::Column::UserId)
            .unique()
            .if_not_exists()
            .to_owned(),
        Index::create()
            .name("idx_permissions_resource_action_scope")
            .table(entities::permissions::Entity)
            .col(entities::permissions::Column::Resource)
            .col(entities::permissions::Column::Action)
            .col(entities::permissions::Column::Scope)
            .unique()
            .if_not_exists()
            .to_owned(),
        Index::create()
            .name("idx_entitlement_definitions_application_stable_key")
            .table(entities::entitlement_definitions::Entity)
            .col(entities::entitlement_definitions::Column::ApplicationId)
            .col(entities::entitlement_definitions::Column::StableKey)
            .unique()
            .if_not_exists()
            .to_owned(),
        Index::create()
            .name("idx_limit_definitions_application_stable_key")
            .table(entities::limit_definitions::Entity)
            .col(entities::limit_definitions::Column::ApplicationId)
            .col(entities::limit_definitions::Column::StableKey)
            .unique()
            .if_not_exists()
            .to_owned(),
    ];

    for index in indexes {
        db.execute(db.get_database_backend().build(&index)).await?;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use sea_orm::{
        ActiveModelTrait, ActiveValue::Set, ColumnTrait, ConnectOptions, ConnectionTrait, Database,
        DatabaseBackend, EntityTrait, QueryFilter, Schema, Statement,
    };

    use super::{entities, run};

    #[tokio::test]
    async fn rerunning_schema_and_seeds_preserves_existing_user_data() {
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

        let schema_builder = Schema::new(DatabaseBackend::Postgres);
        let customers_table = schema_builder
            .create_table_from_entity(entities::customers::Entity)
            .if_not_exists()
            .to_owned();
        db.execute(db.get_database_backend().build(&customers_table))
            .await
            .expect("Failed to create customers table for seed conflict test");
        entities::customers::ActiveModel {
            id: Set("99999999-9999-4999-8999-999999999999".to_owned()),
            name: Set("Existing Mulverse tenant".to_owned()),
            slug: Set("mulverse-technologies".to_owned()),
            profile_json: Set(None),
            status: Set("active".to_owned()),
            created_at: Set(chrono::Utc::now().to_rfc3339()),
            updated_at: Set(chrono::Utc::now().to_rfc3339()),
        }
        .insert(&db)
        .await
        .expect("Failed to create existing canonical customer");

        run(&db)
            .await
            .expect("Failed to initialize schema and seeds");

        let plans = entities::application_plans::Entity::find()
            .filter(
                entities::application_plans::Column::ApplicationId
                    .eq("11111111-1111-4111-8111-111111111111"),
            )
            .all(&db)
            .await
            .expect("Failed to query seeded Orbis plans");
        assert_eq!(plans.len(), 5);

        let seeded_application_customer = entities::application_customers::Entity::find()
            .filter(
                entities::application_customers::Column::Id
                    .eq("12121212-1212-4212-8212-121212121212"),
            )
            .one(&db)
            .await
            .expect("Failed to query seeded application customer")
            .expect("Seeded application customer should exist");
        assert_eq!(
            seeded_application_customer.customer_id,
            "99999999-9999-4999-8999-999999999999"
        );

        let trial_limits = entities::plan_limits::Entity::find()
            .filter(
                entities::plan_limits::Column::PlanId.eq("41000000-0000-4000-8000-000000000001"),
            )
            .all(&db)
            .await
            .expect("Failed to query seeded trial limits");
        assert_eq!(
            trial_limits
                .iter()
                .map(|limit| (limit.limit_definition_id.as_str(), limit.max_value))
                .collect::<std::collections::HashSet<_>>(),
            std::collections::HashSet::from([
                ("30000000-0000-4000-8000-000000000001", Some(100)),
                ("30000000-0000-4000-8000-000000000002", Some(25)),
            ])
        );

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

        run(&db).await.expect("Failed to rerun schema and seeds");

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

        let company_department =
            entities::departments::Entity::find_by_id("70000000-0000-0000-0000-000000000002")
                .one(&db)
                .await
                .expect("Failed to query company administration department")
                .expect("Company administration department should be seeded");
        assert!(company_department.customer_id.is_none());

        let company_employee = entities::employees::Entity::find()
            .filter(entities::employees::Column::UserId.eq(user.id))
            .filter(entities::employees::Column::CustomerId.is_null())
            .one(&db)
            .await
            .expect("Failed to query internal company employee")
            .expect("Seeded administrator should belong to an internal department");
        assert_eq!(
            company_employee.department_id.as_deref(),
            Some("70000000-0000-0000-0000-000000000002")
        );

        let company_role =
            entities::roles::Entity::find_by_id("00000000-0000-0000-0000-000000000009")
                .one(&db)
                .await
                .expect("Failed to query company administrator role")
                .expect("Company administrator role should be seeded");
        assert_eq!(
            company_role.department_id.as_deref(),
            Some("70000000-0000-0000-0000-000000000002")
        );
        let role_permissions = entities::role_permissions::Entity::find()
            .filter(entities::role_permissions::Column::RoleId.eq(&company_role.id))
            .all(&db)
            .await
            .expect("Failed to query seeded company role permissions");
        assert_eq!(role_permissions.len(), 14);

        // Verify reversible Commerce migration (down -> drop commerce tables & remove version 8 -> up -> restore)
        super::super::commerce_migrations::down(&db)
            .await
            .expect("Commerce migration rollback should succeed cleanly");
        let after_down_exists = db
            .query_one(Statement::from_string(
                DatabaseBackend::Postgres,
                "SELECT to_regclass(format('%I.commerce_supplier_accounts', current_schema())) IS NOT NULL AS exists".to_owned(),
            ))
            .await
            .expect("Query table existence")
            .and_then(|row| row.try_get::<bool>("", "exists").ok())
            .unwrap_or(true);
        assert!(
            !after_down_exists,
            "Commerce tables must be dropped on rollback"
        );

        // Existing non-commerce tables must remain intact after rollback
        let users_after_down = entities::users::Entity::find()
            .all(&db)
            .await
            .expect("Users intact");
        assert!(!users_after_down.is_empty());

        super::super::commerce_migrations::up(&db)
            .await
            .expect("Commerce migration re-apply should succeed");

        let department_resources = entities::department_resources::Entity::find()
            .filter(
                entities::department_resources::Column::DepartmentId
                    .eq("70000000-0000-0000-0000-000000000002"),
            )
            .all(&db)
            .await
            .expect("Failed to query seeded company department resources");
        assert_eq!(department_resources.len(), 2);

        // Verify Commerce RBAC (seeded admin authorized, newly created unprivileged user denied by default)
        use crate::domain::commerce::CommerceRepository as _;
        use crate::domain::rbac::RbacRepository as _;

        let rbac_repo =
            crate::infrastructure::database::rbac_repo::PgRbacRepository::new(db.clone());
        let admin_user_id = company_employee
            .user_id
            .as_deref()
            .expect("Seeded company employee should have user_id");
        let admin_id = uuid::Uuid::parse_str(admin_user_id).expect("Valid seeded admin UUID");
        for action in ["read", "write", "publish"] {
            assert!(
                rbac_repo
                    .user_has_permission(admin_id, "commerce", action)
                    .await
                    .expect("Query seeded admin commerce permission"),
                "Seeded admin should hold commerce:{action}"
            );
        }

        let unprivileged_id = uuid::Uuid::new_v4();
        let now_rfc = chrono::Utc::now().to_rfc3339();
        entities::users::ActiveModel {
            id: Set(unprivileged_id.to_string()),
            email: Set(format!("unpriv-{}@example.com", unprivileged_id.simple())),
            password_hash: Set(None),
            first_name: Set("Unpriv".to_owned()),
            last_name: Set("User".to_owned()),
            display_name: Set(None),
            avatar_url: Set(None),
            phone_number: Set(None),
            status: Set("active".to_owned()),
            email_verified: Set(true),
            mfa_enabled: Set(false),
            mfa_secret: Set(None),
            locale: Set("en".to_owned()),
            timezone: Set("UTC".to_owned()),
            last_login_at: Set(None),
            last_login_ip: Set(None),
            created_at: Set(now_rfc.clone()),
            updated_at: Set(now_rfc),
        }
        .insert(&db)
        .await
        .expect("Insert unprivileged user for RBAC default-deny test");

        for action in ["read", "write", "publish"] {
            assert!(
                !rbac_repo
                    .user_has_permission(unprivileged_id, "commerce", action)
                    .await
                    .expect("Query unprivileged commerce permission"),
                "Unprivileged user must be denied commerce:{action} by default"
            );
        }

        // Verify end-to-end encrypted supplier persistence & audit trail in PostgreSQL
        let vault = std::sync::Arc::new(
            crate::infrastructure::security::SupplierSecretVault::from_env_values(
                Some("0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef"),
                1,
                None,
            )
            .expect("Valid test vault"),
        );
        let commerce_repo = std::sync::Arc::new(
            crate::infrastructure::database::commerce_repo::PgCommerceRepository::new(db.clone()),
        );
        let audit_repo = std::sync::Arc::new(
            crate::infrastructure::database::audit_repo::PgAuditRepository::new(db.clone()),
        );
        let commerce_svc = crate::application::commerce::CommerceService::new(
            commerce_repo.clone(),
            audit_repo,
            vault,
        );
        let raw_test_secret = "pg-test-supplier-key-do-not-leak";
        let created = commerce_svc
            .create_supplier_account(
                admin_id,
                crate::application::commerce::CreateSupplierAccountInput {
                    supplier_kind: crate::domain::commerce::SupplierKind::Canboso,
                    account_label: "pg-test-primary".to_owned(),
                    base_url: None,
                    default_currency: Some("USD".to_owned()),
                    sync_interval_secs: Some(300),
                    timeout_ms: Some(10_000),
                    enabled: Some(true),
                    api_key: Some(raw_test_secret.to_owned()),
                },
            )
            .await
            .expect("Create encrypted supplier account in PostgreSQL");

        let raw_row =
            entities::commerce_supplier_accounts::Entity::find_by_id(created.id.to_string())
                .one(&db)
                .await
                .expect("Query commerce_supplier_accounts row")
                .expect("Supplier row should exist");
        let ciphertext = raw_row
            .api_key_ciphertext
            .as_deref()
            .expect("Ciphertext should be stored");
        assert!(
            !ciphertext.contains(raw_test_secret),
            "Database ciphertext must never contain plaintext secret"
        );

        let stored = commerce_repo
            .find_supplier_account_by_id(created.id)
            .await
            .expect("Load supplier domain record")
            .expect("Supplier domain record should exist");
        let decrypted = commerce_svc
            .decrypt_secret_for_read_only_sync(&stored)
            .await
            .expect("Decrypt supplier secret for read-only sync");
        assert_eq!(decrypted.expose(), raw_test_secret);

        let audit_row = entities::audit_events::Entity::find()
            .filter(entities::audit_events::Column::ResourceId.eq(created.id.to_string()))
            .one(&db)
            .await
            .expect("Query supplier creation audit event")
            .expect("Supplier creation audit event should exist");
        assert_eq!(audit_row.event_type, "SUPPLIER_ACCOUNT_CREATED");
        assert!(
            !audit_row
                .details
                .as_deref()
                .unwrap_or_default()
                .contains(raw_test_secret),
            "Audit event details must never leak plaintext supplier key"
        );

        // Verify transactional snapshot upsert, change tracking, and failure preservation in PostgreSQL
        let mut updated_acc = stored.clone();
        let sync_t1 = chrono::Utc::now();
        updated_acc.connection_status = crate::domain::commerce::SupplierConnectionStatus::Healthy;
        updated_acc.last_sync_at = Some(sync_t1);
        updated_acc.last_success_at = Some(sync_t1);
        let snap_t1 = crate::domain::commerce::SupplierSnapshotRecord {
            id: uuid::Uuid::new_v4(),
            supplier_account_id: updated_acc.id,
            is_last_good: true,
            product_count: 1,
            raw_payload_json: "{\"products\":[{\"id\":\"pg_1\"}]}".to_owned(),
            prices_updated_at: None,
            fetched_at: sync_t1,
            latency_ms: Some(42),
            status: "healthy".to_owned(),
            error_message: None,
        };
        let offer_v1 = vec![crate::domain::commerce::NormalizedSupplierOffer {
            external_product_id: "pg_1".to_owned(),
            name: "PG Verified Offer".to_owned(),
            description: None,
            category_hint: None,
            product_classification: crate::domain::commerce::OfferClassification::StandardDigital,
            wholesale_cost: "10.00".to_owned(),
            wholesale_currency: "USD".to_owned(),
            reference_retail_price: None,
            stock_kind: crate::domain::commerce::StockKind::Finite,
            stock_quantity: Some(5),
            duration_value: None,
            duration_unit: None,
            warranty_kind: Some("term".to_owned()),
            warranty_days: Some(30),
            warranty_summary: Some("30 days".to_owned()),
            activation_mode: crate::domain::commerce::ActivationMode::Account,
            delivery_mode: Some("account".to_owned()),
            min_quantity: 1,
            max_quantity: Some(5),
            price_per: 1,
            promotions_json: None,
            requirements_json: None,
            raw_metadata_json: None,
            is_available: true,
            is_excluded: false,
            exclusion_reason: None,
        }];
        let diff1 = commerce_repo
            .apply_healthy_catalog_sync(&updated_acc, &snap_t1, &offer_v1, sync_t1)
            .await
            .expect("Persist initial healthy snapshot in Postgres");
        assert_eq!(diff1.created_count, 1);

        // Failed sync immediately after must keep snap_t1 as last_good and preserve the offer
        let sync_t2 = sync_t1 + chrono::Duration::seconds(10);
        updated_acc.connection_status = crate::domain::commerce::SupplierConnectionStatus::Error;
        updated_acc.last_sync_at = Some(sync_t2);
        updated_acc.last_error = Some("simulated upstream 500".to_owned());
        let snap_fail = crate::domain::commerce::SupplierSnapshotRecord {
            id: uuid::Uuid::new_v4(),
            supplier_account_id: updated_acc.id,
            is_last_good: false,
            product_count: 0,
            raw_payload_json: "{}".to_owned(),
            prices_updated_at: None,
            fetched_at: sync_t2,
            latency_ms: Some(15),
            status: "error".to_owned(),
            error_message: Some("simulated upstream 500".to_owned()),
        };
        commerce_repo
            .record_failed_sync(&updated_acc, &snap_fail)
            .await
            .expect("Persist failed snapshot cleanly");
        let last_good = commerce_repo
            .find_last_good_snapshot(updated_acc.id)
            .await
            .expect("Find last good snapshot")
            .expect("Last good snapshot should still exist");
        assert_eq!(last_good.id, snap_t1.id);
        assert_eq!(
            commerce_repo
                .list_offers_by_account(updated_acc.id)
                .await
                .unwrap()
                .len(),
            1
        );
        assert_eq!(
            commerce_repo
                .list_offer_changes(Some(updated_acc.id), 10)
                .await
                .unwrap()
                .len(),
            1
        );

        // Verify re-running seed::run is strictly additive: preserves custom role_permissions,
        // existing Argon2id password_hash, MFA settings, and active sessions.
        let custom_perm_id = uuid::Uuid::new_v4().to_string();
        entities::permissions::ActiveModel {
            id: Set(custom_perm_id.clone()),
            resource: Set("commerce_custom".to_owned()),
            action: Set("audit".to_owned()),
            scope: Set("platform".to_owned()),
            description: Set(Some("Custom test permission".to_owned())),
            created_at: Set(chrono::Utc::now().to_rfc3339()),
        }
        .insert(&db)
        .await
        .expect("Insert custom test permission");
        entities::role_permissions::ActiveModel {
            role_id: Set(company_role.id.clone()),
            permission_id: Set(custom_perm_id.clone()),
        }
        .insert(&db)
        .await
        .expect("Assign custom test permission to company role");

        use sea_orm::IntoActiveModel as _;
        let mut admin_model = entities::users::Entity::find_by_id(admin_id.to_string())
            .one(&db)
            .await
            .expect("Load seeded admin user")
            .expect("Seeded admin user exists")
            .into_active_model();
        let existing_hash = crate::application::users::UserService::hash_password("PreserveMe!2026")
            .expect("Hash admin password");
        admin_model.password_hash = Set(Some(existing_hash.clone()));
        admin_model.mfa_enabled = Set(true);
        admin_model.mfa_secret = Set(Some("JBSWY3DPEHPK3PXP".to_owned()));
        admin_model.update(&db).await.expect("Persist admin password and MFA");

        crate::infrastructure::database::seed::run(&db)
            .await
            .expect("Re-running seed::run must be non-destructive");

        let preserved_custom = entities::role_permissions::Entity::find()
            .filter(entities::role_permissions::Column::RoleId.eq(&company_role.id))
            .filter(entities::role_permissions::Column::PermissionId.eq(&custom_perm_id))
            .one(&db)
            .await
            .expect("Query custom role permission after re-seed");
        assert!(
            preserved_custom.is_some(),
            "seed::run must preserve existing/custom role_permissions instead of deleting them"
        );
        let preserved_admin = entities::users::Entity::find_by_id(admin_id.to_string())
            .one(&db)
            .await
            .expect("Reload admin after re-seed")
            .expect("Admin exists after re-seed");
        assert_eq!(preserved_admin.password_hash.as_deref(), Some(existing_hash.as_str()));
        assert!(preserved_admin.mfa_enabled);
        assert_eq!(preserved_admin.mfa_secret.as_deref(), Some("JBSWY3DPEHPK3PXP"));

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
