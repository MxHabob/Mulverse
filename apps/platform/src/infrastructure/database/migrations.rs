use sea_orm::{
    ConnectionTrait, DatabaseBackend, DatabaseConnection, Schema,
    sea_query::{Expr, Index},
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

/// Create missing tables and indexes from the SeaORM entities, then apply seeds.
pub async fn run(db: &DatabaseConnection) -> Result<(), sea_orm::DbErr> {
    let schema = Schema::new(DatabaseBackend::Postgres);

    ensure_entity!(db, schema, entities::products::Entity);
    ensure_entity!(db, schema, entities::organizations::Entity);
    ensure_entity!(db, schema, entities::users::Entity);
    ensure_entity!(db, schema, entities::signing_keys::Entity);
    ensure_entity!(db, schema, entities::entitlement_definitions::Entity);
    ensure_entity!(db, schema, entities::limit_definitions::Entity);
    ensure_entity!(db, schema, entities::product_organizations::Entity);
    ensure_entity!(db, schema, entities::product_editions::Entity);
    ensure_entity!(db, schema, entities::product_plans::Entity);
    ensure_entity!(db, schema, entities::product_keys::Entity);
    ensure_entity!(db, schema, entities::roles::Entity);
    ensure_entity!(db, schema, entities::departments::Entity);
    ensure_entity!(db, schema, entities::employees::Entity);
    ensure_entity!(db, schema, entities::permissions::Entity);
    ensure_entity!(db, schema, entities::release_channels::Entity);
    ensure_entity!(db, schema, entities::organization_memberships::Entity);
    ensure_entity!(db, schema, entities::organization_invitations::Entity);
    ensure_entity!(db, schema, entities::licenses::Entity);
    ensure_entity!(db, schema, entities::license_entitlements::Entity);
    ensure_entity!(db, schema, entities::license_limits::Entity);
    ensure_entity!(db, schema, entities::activations::Entity);
    ensure_entity!(db, schema, entities::trial_devices::Entity);
    ensure_entity!(db, schema, entities::trial_challenges::Entity);
    ensure_entity!(db, schema, entities::releases::Entity);
    ensure_entity!(db, schema, entities::release_artifacts::Entity);
    ensure_entity!(db, schema, entities::audit_events::Entity);
    ensure_entity!(db, schema, entities::user_sessions::Entity);
    ensure_entity!(db, schema, entities::role_permissions::Entity);
    ensure_entity!(db, schema, entities::membership_roles::Entity);
    ensure_entity!(db, schema, entities::plan_entitlements::Entity);
    let mut plan_limits_table = schema.create_table_from_entity(entities::plan_limits::Entity);
    plan_limits_table
        .if_not_exists()
        .check(Expr::col(entities::plan_limits::Column::MaxValue).gte(0));
    db.execute(
        db.get_database_backend()
            .build(&plan_limits_table.to_owned()),
    )
    .await?;

    ensure_composite_indexes(db).await?;
    seed::run(db).await?;

    tracing::info!("Database schema is up to date and seed data is present");
    Ok(())
}

async fn ensure_composite_indexes(db: &DatabaseConnection) -> Result<(), sea_orm::DbErr> {
    let indexes = [
        Index::create()
            .name("idx_product_organizations_product_org")
            .table(entities::product_organizations::Entity)
            .col(entities::product_organizations::Column::ProductId)
            .col(entities::product_organizations::Column::OrganizationId)
            .unique()
            .if_not_exists()
            .to_owned(),
        Index::create()
            .name("idx_product_editions_product_stable_key")
            .table(entities::product_editions::Entity)
            .col(entities::product_editions::Column::ProductId)
            .col(entities::product_editions::Column::StableKey)
            .unique()
            .if_not_exists()
            .to_owned(),
        Index::create()
            .name("idx_product_plans_edition_stable_key")
            .table(entities::product_plans::Entity)
            .col(entities::product_plans::Column::EditionId)
            .col(entities::product_plans::Column::StableKey)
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
            .name("idx_release_channels_product_stable_key")
            .table(entities::release_channels::Entity)
            .col(entities::release_channels::Column::ProductId)
            .col(entities::release_channels::Column::StableKey)
            .unique()
            .if_not_exists()
            .to_owned(),
        Index::create()
            .name("idx_releases_product_version")
            .table(entities::releases::Entity)
            .col(entities::releases::Column::ProductId)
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
            .name("idx_departments_organization_code")
            .table(entities::departments::Entity)
            .col(entities::departments::Column::OrganizationId)
            .col(entities::departments::Column::Code)
            .unique()
            .if_not_exists()
            .to_owned(),
        Index::create()
            .name("idx_employees_organization_number")
            .table(entities::employees::Entity)
            .col(entities::employees::Column::OrganizationId)
            .col(entities::employees::Column::EmployeeNumber)
            .unique()
            .if_not_exists()
            .to_owned(),
        Index::create()
            .name("idx_employees_organization_email")
            .table(entities::employees::Entity)
            .col(entities::employees::Column::OrganizationId)
            .col(entities::employees::Column::WorkEmail)
            .unique()
            .if_not_exists()
            .to_owned(),
        Index::create()
            .name("idx_organization_memberships_organization_user")
            .table(entities::organization_memberships::Entity)
            .col(entities::organization_memberships::Column::OrganizationId)
            .col(entities::organization_memberships::Column::UserId)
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
            .name("idx_entitlement_definitions_product_stable_key")
            .table(entities::entitlement_definitions::Entity)
            .col(entities::entitlement_definitions::Column::ProductId)
            .col(entities::entitlement_definitions::Column::StableKey)
            .unique()
            .if_not_exists()
            .to_owned(),
        Index::create()
            .name("idx_limit_definitions_product_stable_key")
            .table(entities::limit_definitions::Entity)
            .col(entities::limit_definitions::Column::ProductId)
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
        DatabaseBackend, EntityTrait, QueryFilter, Statement,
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

        run(&db)
            .await
            .expect("Failed to initialize schema and seeds");

        let plans = entities::product_plans::Entity::find()
            .filter(
                entities::product_plans::Column::ProductId
                    .eq("11111111-1111-4111-8111-111111111111"),
            )
            .all(&db)
            .await
            .expect("Failed to query seeded Orbis plans");
        assert_eq!(plans.len(), 5);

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
                ("30000000-0000-4000-8000-000000000001", 100),
                ("30000000-0000-4000-8000-000000000002", 25),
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
