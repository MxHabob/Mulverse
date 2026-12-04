use sea_orm::{
    ConnectionTrait, DatabaseBackend, DatabaseConnection, Schema, Statement, TransactionTrait,
    sea_query::Index,
};

use super::entities;

pub const COMMERCE_MIGRATION_VERSION: i64 = 8;
pub const COMMERCE_OFFER_CHANGES_MIGRATION_VERSION: i64 = 9;
pub const COMMERCE_UNIFIED_CATALOG_MIGRATION_VERSION: i64 = 10;
pub const COMMERCE_PRICING_ENGINE_V2_MIGRATION_VERSION: i64 = 11;

async fn create_entity_tables<C: ConnectionTrait>(
    conn: &C,
    schema: &Schema,
) -> Result<(), sea_orm::DbErr> {
    macro_rules! create_commerce_entity {
        ($entity:expr) => {{
            let table = schema
                .create_table_from_entity($entity)
                .if_not_exists()
                .to_owned();
            conn.execute(conn.get_database_backend().build(&table))
                .await?;

            for mut index in schema.create_index_from_entity($entity) {
                index.if_not_exists();
                conn.execute(conn.get_database_backend().build(&index))
                    .await?;
            }
        }};
    }

    create_commerce_entity!(entities::commerce_supplier_accounts::Entity);
    create_commerce_entity!(entities::commerce_supplier_snapshots::Entity);
    create_commerce_entity!(entities::commerce_supplier_offers::Entity);
    create_commerce_entity!(entities::commerce_fx_rates::Entity);
    create_commerce_entity!(entities::commerce_pricing_rules::Entity);
    create_commerce_entity!(entities::commerce_canonical_products::Entity);
    create_commerce_entity!(entities::commerce_canonical_packages::Entity);
    create_commerce_entity!(entities::commerce_package_supplier_links::Entity);
    create_commerce_entity!(entities::commerce_published_snapshots::Entity);

    Ok(())
}

async fn create_commerce_indexes<C: ConnectionTrait>(conn: &C) -> Result<(), sea_orm::DbErr> {
    let indexes = [
        Index::create()
            .name("uq_commerce_supplier_offers_account_external")
            .table(entities::commerce_supplier_offers::Entity)
            .col(entities::commerce_supplier_offers::Column::SupplierAccountId)
            .col(entities::commerce_supplier_offers::Column::ExternalProductId)
            .unique()
            .if_not_exists()
            .to_owned(),
        Index::create()
            .name("uq_commerce_fx_rates_pair")
            .table(entities::commerce_fx_rates::Entity)
            .col(entities::commerce_fx_rates::Column::FromCurrency)
            .col(entities::commerce_fx_rates::Column::ToCurrency)
            .unique()
            .if_not_exists()
            .to_owned(),
        Index::create()
            .name("uq_commerce_pricing_rules_scope")
            .table(entities::commerce_pricing_rules::Entity)
            .col(entities::commerce_pricing_rules::Column::ScopeType)
            .col(entities::commerce_pricing_rules::Column::ScopeTargetId)
            .col(entities::commerce_pricing_rules::Column::DisplayCurrency)
            .unique()
            .if_not_exists()
            .to_owned(),
        Index::create()
            .name("uq_commerce_canonical_packages_product_slug")
            .table(entities::commerce_canonical_packages::Entity)
            .col(entities::commerce_canonical_packages::Column::CanonicalProductId)
            .col(entities::commerce_canonical_packages::Column::Slug)
            .unique()
            .if_not_exists()
            .to_owned(),
        Index::create()
            .name("uq_commerce_package_supplier_links_pair")
            .table(entities::commerce_package_supplier_links::Entity)
            .col(entities::commerce_package_supplier_links::Column::CanonicalPackageId)
            .col(entities::commerce_package_supplier_links::Column::SupplierOfferId)
            .unique()
            .if_not_exists()
            .to_owned(),
    ];

    for index in indexes {
        conn.execute(conn.get_database_backend().build(&index))
            .await?;
    }

    conn.execute_unprepared(
        "CREATE UNIQUE INDEX IF NOT EXISTS uq_commerce_published_snapshots_active
            ON commerce_published_snapshots (is_active)
            WHERE is_active = TRUE;
         CREATE INDEX IF NOT EXISTS idx_commerce_supplier_snapshots_last_good
            ON commerce_supplier_snapshots (supplier_account_id, is_last_good, fetched_at DESC);
         DO $$ BEGIN
             IF NOT EXISTS (
                 SELECT 1 FROM pg_constraint WHERE conname = 'ck_commerce_supplier_accounts_bounds'
             ) THEN
                 ALTER TABLE commerce_supplier_accounts
                     ADD CONSTRAINT ck_commerce_supplier_accounts_bounds
                     CHECK (sync_interval_secs >= 15 AND timeout_ms >= 500 AND encryption_key_version >= 1);
             END IF;
             IF NOT EXISTS (
                 SELECT 1 FROM pg_constraint WHERE conname = 'ck_commerce_supplier_offers_qty'
             ) THEN
                 ALTER TABLE commerce_supplier_offers
                     ADD CONSTRAINT ck_commerce_supplier_offers_qty
                     CHECK (min_quantity >= 1 AND price_per >= 1 AND (max_quantity IS NULL OR max_quantity >= min_quantity));
             END IF;
             IF NOT EXISTS (
                 SELECT 1 FROM pg_constraint WHERE conname = 'ck_commerce_package_supplier_links_role'
             ) THEN
                 ALTER TABLE commerce_package_supplier_links
                     ADD CONSTRAINT ck_commerce_package_supplier_links_role
                     CHECK (role IN ('primary', 'backup', 'alternative') AND priority >= 0);
             END IF;
         END $$;",
    )
    .await?;

    Ok(())
}

/// Applies the Commerce schema migrations (v8 baseline + v9 offer changes history) transactionally and idempotently.
pub async fn up(db: &DatabaseConnection) -> Result<(), sea_orm::DbErr> {
    db.execute_unprepared(
        "CREATE TABLE IF NOT EXISTS schema_migrations (
            version BIGINT PRIMARY KEY,
            applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )",
    )
    .await?;

    let applied_v8 = db
        .query_one(Statement::from_string(
            DatabaseBackend::Postgres,
            format!(
                "SELECT version FROM schema_migrations WHERE version = {COMMERCE_MIGRATION_VERSION}"
            ),
        ))
        .await?
        .is_some();

    if !applied_v8 {
        let tx = db.begin().await?;
        let schema = Schema::new(DatabaseBackend::Postgres);
        create_entity_tables(&tx, &schema).await?;
        create_commerce_indexes(&tx).await?;
        tx.execute(Statement::from_string(
            DatabaseBackend::Postgres,
            format!(
                "INSERT INTO schema_migrations (version) VALUES ({COMMERCE_MIGRATION_VERSION}) ON CONFLICT (version) DO NOTHING"
            ),
        ))
        .await?;
        tx.commit().await?;
    }

    let applied_v9 = db
        .query_one(Statement::from_string(
            DatabaseBackend::Postgres,
            format!(
                "SELECT version FROM schema_migrations WHERE version = {COMMERCE_OFFER_CHANGES_MIGRATION_VERSION}"
            ),
        ))
        .await?
        .is_some();

    if !applied_v9 {
        let tx = db.begin().await?;
        let schema = Schema::new(DatabaseBackend::Postgres);
        let changes_table = schema
            .create_table_from_entity(entities::commerce_supplier_offer_changes::Entity)
            .if_not_exists()
            .to_owned();
        tx.execute(tx.get_database_backend().build(&changes_table))
            .await?;

        for mut index in
            schema.create_index_from_entity(entities::commerce_supplier_offer_changes::Entity)
        {
            index.if_not_exists();
            tx.execute(tx.get_database_backend().build(&index)).await?;
        }

        tx.execute_unprepared(
            "CREATE INDEX IF NOT EXISTS idx_commerce_supplier_offer_changes_account_detected
                ON commerce_supplier_offer_changes (supplier_account_id, detected_at DESC);",
        )
        .await?;

        tx.execute(Statement::from_string(
            DatabaseBackend::Postgres,
            format!(
                "INSERT INTO schema_migrations (version) VALUES ({COMMERCE_OFFER_CHANGES_MIGRATION_VERSION}) ON CONFLICT (version) DO NOTHING"
            ),
        ))
        .await?;
        tx.commit().await?;
    }

    let applied_v10 = db
        .query_one(Statement::from_string(
            DatabaseBackend::Postgres,
            format!(
                "SELECT version FROM schema_migrations WHERE version = {COMMERCE_UNIFIED_CATALOG_MIGRATION_VERSION}"
            ),
        ))
        .await?
        .is_some();

    if !applied_v10 {
        let tx = db.begin().await?;
        tx.execute_unprepared(
            "ALTER TABLE commerce_canonical_products
                ADD COLUMN IF NOT EXISTS source_model TEXT NOT NULL DEFAULT 'hybrid',
                ADD COLUMN IF NOT EXISTS aliases_json TEXT,
                ADD COLUMN IF NOT EXISTS image_url TEXT,
                ADD COLUMN IF NOT EXISTS field_policies_json TEXT,
                ADD COLUMN IF NOT EXISTS field_provenance_json TEXT;
             ALTER TABLE commerce_canonical_packages
                ADD COLUMN IF NOT EXISTS source_model TEXT,
                ADD COLUMN IF NOT EXISTS account_type TEXT,
                ADD COLUMN IF NOT EXISTS delivery_mode TEXT,
                ADD COLUMN IF NOT EXISTS reliability_note_ar TEXT,
                ADD COLUMN IF NOT EXISTS reliability_note_en TEXT,
                ADD COLUMN IF NOT EXISTS manual_stock_kind TEXT,
                ADD COLUMN IF NOT EXISTS manual_stock_quantity INTEGER,
                ADD COLUMN IF NOT EXISTS min_quantity INTEGER NOT NULL DEFAULT 1,
                ADD COLUMN IF NOT EXISTS max_quantity INTEGER,
                ADD COLUMN IF NOT EXISTS package_attributes_json TEXT,
                ADD COLUMN IF NOT EXISTS field_policies_json TEXT,
                ADD COLUMN IF NOT EXISTS field_provenance_json TEXT,
                ADD COLUMN IF NOT EXISTS last_synced_from_offer_id TEXT,
                ADD COLUMN IF NOT EXISTS last_synced_at TIMESTAMPTZ,
                ADD COLUMN IF NOT EXISTS sync_status TEXT NOT NULL DEFAULT 'manual';
             ALTER TABLE commerce_package_supplier_links
                DROP CONSTRAINT IF EXISTS ck_commerce_package_supplier_links_role;
             ALTER TABLE commerce_package_supplier_links
                ADD CONSTRAINT ck_commerce_package_supplier_links_role
                CHECK (role IN ('primary', 'backup', 'alternative') AND priority >= 0);",
        )
        .await?;

        tx.execute(Statement::from_string(
            DatabaseBackend::Postgres,
            format!(
                "INSERT INTO schema_migrations (version) VALUES ({COMMERCE_UNIFIED_CATALOG_MIGRATION_VERSION}) ON CONFLICT (version) DO NOTHING"
            ),
        ))
        .await?;
        tx.commit().await?;
    }

    let applied_v11 = db
        .query_one(Statement::from_string(
            DatabaseBackend::Postgres,
            format!(
                "SELECT version FROM schema_migrations WHERE version = {COMMERCE_PRICING_ENGINE_V2_MIGRATION_VERSION}"
            ),
        ))
        .await?
        .is_some();

    if !applied_v11 {
        let tx = db.begin().await?;
        let schema = Schema::new(DatabaseBackend::Postgres);
        let fx_history_table = schema
            .create_table_from_entity(entities::commerce_fx_rate_history::Entity)
            .if_not_exists()
            .to_owned();
        tx.execute(tx.get_database_backend().build(&fx_history_table))
            .await?;

        for mut index in
            schema.create_index_from_entity(entities::commerce_fx_rate_history::Entity)
        {
            index.if_not_exists();
            tx.execute(tx.get_database_backend().build(&index)).await?;
        }

        tx.execute_unprepared(
            "ALTER TABLE commerce_fx_rates
                ADD COLUMN IF NOT EXISTS effective_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
             ALTER TABLE commerce_pricing_rules
                ADD COLUMN IF NOT EXISTS payment_fee_percent TEXT,
                ADD COLUMN IF NOT EXISTS operational_expenses_json TEXT;
             ALTER TABLE commerce_published_snapshots
                ADD COLUMN IF NOT EXISTS pricing_snapshot_json TEXT;
             CREATE INDEX IF NOT EXISTS idx_commerce_fx_rate_history_pair_recorded
                ON commerce_fx_rate_history (from_currency, to_currency, recorded_at DESC);",
        )
        .await?;

        tx.execute(Statement::from_string(
            DatabaseBackend::Postgres,
            format!(
                "INSERT INTO schema_migrations (version) VALUES ({COMMERCE_PRICING_ENGINE_V2_MIGRATION_VERSION}) ON CONFLICT (version) DO NOTHING"
            ),
        ))
        .await?;
        tx.commit().await?;
    }

    Ok(())
}

/// Safely rolls back the Commerce schema migrations without touching existing platform/licensing tables.
pub async fn down(db: &DatabaseConnection) -> Result<(), sea_orm::DbErr> {
    let tx = db.begin().await?;
    tx.execute_unprepared(
        "DROP TABLE IF EXISTS commerce_published_snapshots;
         DROP TABLE IF EXISTS commerce_package_supplier_links;
         DROP TABLE IF EXISTS commerce_canonical_packages;
         DROP TABLE IF EXISTS commerce_canonical_products;
         DROP TABLE IF EXISTS commerce_pricing_rules;
         DROP TABLE IF EXISTS commerce_fx_rate_history;
         DROP TABLE IF EXISTS commerce_fx_rates;
         DROP TABLE IF EXISTS commerce_supplier_offer_changes;
         DROP TABLE IF EXISTS commerce_supplier_offers;
         DROP TABLE IF EXISTS commerce_supplier_snapshots;
         DROP TABLE IF EXISTS commerce_supplier_accounts;",
    )
    .await?;

    let has_migrations_table = tx
        .query_one(Statement::from_string(
            DatabaseBackend::Postgres,
            "SELECT to_regclass(format('%I.schema_migrations', current_schema())) IS NOT NULL AS exists"
                .to_owned(),
        ))
        .await?
        .and_then(|row| row.try_get::<bool>("", "exists").ok())
        .unwrap_or(false);

    if has_migrations_table {
        tx.execute(Statement::from_string(
            DatabaseBackend::Postgres,
            format!(
                "DELETE FROM schema_migrations WHERE version IN ({COMMERCE_MIGRATION_VERSION}, {COMMERCE_OFFER_CHANGES_MIGRATION_VERSION}, {COMMERCE_UNIFIED_CATALOG_MIGRATION_VERSION}, {COMMERCE_PRICING_ENGINE_V2_MIGRATION_VERSION})"
            ),
        ))
        .await?;
    }

    tx.commit().await?;
    Ok(())
}
