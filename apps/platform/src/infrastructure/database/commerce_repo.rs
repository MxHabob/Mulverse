use std::collections::{BTreeMap, HashMap, HashSet};
use std::str::FromStr;

use chrono::{DateTime, FixedOffset, Utc};
use rust_decimal::Decimal;
use sea_orm::{
    ActiveModelTrait, ColumnTrait, DatabaseConnection, EntityTrait, QueryFilter, QueryOrder,
    QuerySelect, Set, TransactionTrait,
};
use uuid::Uuid;

use crate::domain::commerce::{
    ActivationMode, CanonicalPackageRecord, CanonicalProductRecord, CatalogSyncDiffSummary,
    CommerceRepository, DurationUnit, FieldProvenance, FieldSourcePolicy, FxRateHistoryRecord,
    FxRateRecord, NormalizedSupplierOffer, OfferChangeKind, OfferClassification,
    OperationalExpenseItem, PackageAttributeDto, PackageSupplierLinkRecord,
    PackageSupplierLinkRole, PricingRoundingMode, PricingRuleRecord, PricingScopeType,
    ProductSourceModel, ProfitMode, PublishedSnapshotRecord, StockKind, SupplierAccountRecord,
    SupplierAuthMode, SupplierConnectionStatus, SupplierKind, SupplierOfferChangeRecord,
    SupplierOfferRecord, SupplierSnapshotRecord,
};
use crate::error::Result;
use crate::infrastructure::database::entities::{
    commerce_canonical_packages, commerce_canonical_products, commerce_fx_rate_history,
    commerce_fx_rates, commerce_package_supplier_links, commerce_pricing_rules,
    commerce_published_snapshots, commerce_supplier_accounts, commerce_supplier_offer_changes,
    commerce_supplier_offers, commerce_supplier_snapshots,
};

pub struct PgCommerceRepository {
    db: DatabaseConnection,
}

impl PgCommerceRepository {
    pub fn new(db: DatabaseConnection) -> Self {
        Self { db }
    }
}

fn to_fixed(dt: DateTime<Utc>) -> DateTime<FixedOffset> {
    dt.fixed_offset()
}

fn to_utc(dt: DateTime<FixedOffset>) -> DateTime<Utc> {
    dt.with_timezone(&Utc)
}

fn account_into_domain(row: commerce_supplier_accounts::Model) -> SupplierAccountRecord {
    let supplier_kind = SupplierKind::from_str(&row.supplier_kind).unwrap_or(SupplierKind::Canboso);
    let auth_mode = SupplierAuthMode::from_str(&row.auth_mode)
        .unwrap_or_else(|| supplier_kind.default_auth_mode());
    let connection_status = SupplierConnectionStatus::from_str(&row.connection_status)
        .unwrap_or(SupplierConnectionStatus::Unconfigured);

    SupplierAccountRecord {
        id: Uuid::parse_str(&row.id).unwrap_or_else(|_| Uuid::nil()),
        supplier_kind,
        account_label: row.account_label,
        base_url: row.base_url,
        auth_mode,
        api_key_ciphertext: row.api_key_ciphertext,
        api_key_hint: row.api_key_hint,
        encryption_key_version: row.encryption_key_version,
        enabled: row.enabled,
        sync_interval_secs: row.sync_interval_secs,
        default_currency: row.default_currency,
        timeout_ms: row.timeout_ms,
        etag: row.etag,
        connection_status,
        last_sync_at: row.last_sync_at.map(to_utc),
        last_success_at: row.last_success_at.map(to_utc),
        last_latency_ms: row.last_latency_ms,
        last_error: row.last_error,
        rate_limit_until: row.rate_limit_until.map(to_utc),
        wallet_balance: row.wallet_balance,
        wallet_currency: row.wallet_currency,
        metadata_json: row.metadata_json,
        created_at: to_utc(row.created_at),
        updated_at: to_utc(row.updated_at),
    }
}

#[async_trait::async_trait]
impl CommerceRepository for PgCommerceRepository {
    async fn create_supplier_account(&self, account: &SupplierAccountRecord) -> Result<()> {
        commerce_supplier_accounts::ActiveModel {
            id: Set(account.id.to_string()),
            supplier_kind: Set(account.supplier_kind.as_str().to_owned()),
            account_label: Set(account.account_label.clone()),
            base_url: Set(account.base_url.clone()),
            auth_mode: Set(account.auth_mode.as_str().to_owned()),
            api_key_ciphertext: Set(account.api_key_ciphertext.clone()),
            api_key_hint: Set(account.api_key_hint.clone()),
            encryption_key_version: Set(account.encryption_key_version),
            enabled: Set(account.enabled),
            sync_interval_secs: Set(account.sync_interval_secs),
            default_currency: Set(account.default_currency.clone()),
            timeout_ms: Set(account.timeout_ms),
            etag: Set(account.etag.clone()),
            connection_status: Set(account.connection_status.as_str().to_owned()),
            last_sync_at: Set(account.last_sync_at.map(to_fixed)),
            last_success_at: Set(account.last_success_at.map(to_fixed)),
            last_latency_ms: Set(account.last_latency_ms),
            last_error: Set(account.last_error.clone()),
            rate_limit_until: Set(account.rate_limit_until.map(to_fixed)),
            wallet_balance: Set(account.wallet_balance.clone()),
            wallet_currency: Set(account.wallet_currency.clone()),
            metadata_json: Set(account.metadata_json.clone()),
            created_at: Set(to_fixed(account.created_at)),
            updated_at: Set(to_fixed(account.updated_at)),
        }
        .insert(&self.db)
        .await?;
        Ok(())
    }

    async fn find_supplier_account_by_id(&self, id: Uuid) -> Result<Option<SupplierAccountRecord>> {
        Ok(
            commerce_supplier_accounts::Entity::find_by_id(id.to_string())
                .one(&self.db)
                .await?
                .map(account_into_domain),
        )
    }

    async fn list_supplier_accounts(&self) -> Result<Vec<SupplierAccountRecord>> {
        let rows = commerce_supplier_accounts::Entity::find()
            .order_by_asc(commerce_supplier_accounts::Column::SupplierKind)
            .order_by_asc(commerce_supplier_accounts::Column::AccountLabel)
            .all(&self.db)
            .await?;
        Ok(rows.into_iter().map(account_into_domain).collect())
    }

    async fn update_supplier_account(&self, account: &SupplierAccountRecord) -> Result<()> {
        commerce_supplier_accounts::ActiveModel {
            id: Set(account.id.to_string()),
            supplier_kind: Set(account.supplier_kind.as_str().to_owned()),
            account_label: Set(account.account_label.clone()),
            base_url: Set(account.base_url.clone()),
            auth_mode: Set(account.auth_mode.as_str().to_owned()),
            api_key_ciphertext: Set(account.api_key_ciphertext.clone()),
            api_key_hint: Set(account.api_key_hint.clone()),
            encryption_key_version: Set(account.encryption_key_version),
            enabled: Set(account.enabled),
            sync_interval_secs: Set(account.sync_interval_secs),
            default_currency: Set(account.default_currency.clone()),
            timeout_ms: Set(account.timeout_ms),
            etag: Set(account.etag.clone()),
            connection_status: Set(account.connection_status.as_str().to_owned()),
            last_sync_at: Set(account.last_sync_at.map(to_fixed)),
            last_success_at: Set(account.last_success_at.map(to_fixed)),
            last_latency_ms: Set(account.last_latency_ms),
            last_error: Set(account.last_error.clone()),
            rate_limit_until: Set(account.rate_limit_until.map(to_fixed)),
            wallet_balance: Set(account.wallet_balance.clone()),
            wallet_currency: Set(account.wallet_currency.clone()),
            metadata_json: Set(account.metadata_json.clone()),
            updated_at: Set(to_fixed(account.updated_at)),
            ..Default::default()
        }
        .update(&self.db)
        .await?;
        Ok(())
    }

    async fn delete_supplier_account(&self, id: Uuid) -> Result<()> {
        commerce_supplier_accounts::Entity::delete_by_id(id.to_string())
            .exec(&self.db)
            .await?;
        Ok(())
    }

    async fn list_offers_by_account(&self, account_id: Uuid) -> Result<Vec<SupplierOfferRecord>> {
        let rows = commerce_supplier_offers::Entity::find()
            .filter(commerce_supplier_offers::Column::SupplierAccountId.eq(account_id.to_string()))
            .order_by_asc(commerce_supplier_offers::Column::Name)
            .all(&self.db)
            .await?;
        Ok(rows.into_iter().map(offer_into_domain).collect())
    }

    async fn list_offers(
        &self,
        account_id: Option<Uuid>,
        include_excluded: bool,
        limit: u64,
    ) -> Result<Vec<SupplierOfferRecord>> {
        let mut query = commerce_supplier_offers::Entity::find();
        if let Some(id) = account_id {
            query = query
                .filter(commerce_supplier_offers::Column::SupplierAccountId.eq(id.to_string()));
        }
        if !include_excluded {
            query = query.filter(commerce_supplier_offers::Column::IsExcluded.eq(false));
        }
        let rows = query
            .order_by_asc(commerce_supplier_offers::Column::Name)
            .limit(limit.max(1))
            .all(&self.db)
            .await?;
        Ok(rows.into_iter().map(offer_into_domain).collect())
    }

    async fn find_last_good_snapshot(
        &self,
        account_id: Uuid,
    ) -> Result<Option<SupplierSnapshotRecord>> {
        let row = commerce_supplier_snapshots::Entity::find()
            .filter(
                commerce_supplier_snapshots::Column::SupplierAccountId.eq(account_id.to_string()),
            )
            .filter(commerce_supplier_snapshots::Column::IsLastGood.eq(true))
            .order_by_desc(commerce_supplier_snapshots::Column::FetchedAt)
            .one(&self.db)
            .await?;
        Ok(row.map(snapshot_into_domain))
    }

    async fn list_snapshots_by_account(
        &self,
        account_id: Uuid,
        limit: u64,
    ) -> Result<Vec<SupplierSnapshotRecord>> {
        let rows = commerce_supplier_snapshots::Entity::find()
            .filter(
                commerce_supplier_snapshots::Column::SupplierAccountId.eq(account_id.to_string()),
            )
            .order_by_desc(commerce_supplier_snapshots::Column::FetchedAt)
            .limit(limit.max(1))
            .all(&self.db)
            .await?;
        Ok(rows.into_iter().map(snapshot_into_domain).collect())
    }

    async fn list_offer_changes(
        &self,
        account_id: Option<Uuid>,
        limit: u64,
    ) -> Result<Vec<SupplierOfferChangeRecord>> {
        let mut query = commerce_supplier_offer_changes::Entity::find();
        if let Some(id) = account_id {
            query = query.filter(
                commerce_supplier_offer_changes::Column::SupplierAccountId.eq(id.to_string()),
            );
        }
        let rows = query
            .order_by_desc(commerce_supplier_offer_changes::Column::DetectedAt)
            .limit(limit.max(1))
            .all(&self.db)
            .await?;
        Ok(rows.into_iter().map(change_into_domain).collect())
    }

    async fn record_failed_sync(
        &self,
        account: &SupplierAccountRecord,
        snapshot: &SupplierSnapshotRecord,
    ) -> Result<()> {
        let tx = self.db.begin().await?;
        update_account_tx(&tx, account).await?;
        insert_snapshot_tx(&tx, snapshot, false).await?;
        tx.commit().await?;
        Ok(())
    }

    async fn record_not_modified_sync(
        &self,
        account: &SupplierAccountRecord,
        snapshot: &SupplierSnapshotRecord,
    ) -> Result<()> {
        let tx = self.db.begin().await?;
        update_account_tx(&tx, account).await?;
        // Preserve `is_last_good = true` on the snapshot holding the actual full payload JSON.
        insert_snapshot_tx(&tx, snapshot, false).await?;
        tx.commit().await?;
        Ok(())
    }

    async fn apply_healthy_catalog_sync(
        &self,
        account: &SupplierAccountRecord,
        snapshot: &SupplierSnapshotRecord,
        offers: &[NormalizedSupplierOffer],
        detected_at: DateTime<Utc>,
    ) -> Result<CatalogSyncDiffSummary> {
        let tx = self.db.begin().await?;

        commerce_supplier_snapshots::Entity::update_many()
            .col_expr(
                commerce_supplier_snapshots::Column::IsLastGood,
                sea_orm::sea_query::Expr::value(false),
            )
            .filter(
                commerce_supplier_snapshots::Column::SupplierAccountId.eq(account.id.to_string()),
            )
            .filter(commerce_supplier_snapshots::Column::IsLastGood.eq(true))
            .exec(&tx)
            .await?;

        insert_snapshot_tx(&tx, snapshot, true).await?;

        let existing_rows = commerce_supplier_offers::Entity::find()
            .filter(commerce_supplier_offers::Column::SupplierAccountId.eq(account.id.to_string()))
            .all(&tx)
            .await?;
        let mut existing_by_ext_id: HashMap<String, commerce_supplier_offers::Model> =
            existing_rows
                .into_iter()
                .map(|row| (row.external_product_id.clone(), row))
                .collect();

        let mut summary = CatalogSyncDiffSummary::default();
        let mut seen_ext_ids: HashSet<String> = HashSet::with_capacity(offers.len());
        let fixed_now = to_fixed(detected_at);

        for offer in offers {
            if !seen_ext_ids.insert(offer.external_product_id.clone()) {
                continue;
            }
            summary.offers_total += 1;
            if offer.is_available && !offer.is_excluded {
                summary.offers_available += 1;
            }
            if offer.is_excluded {
                summary.offers_excluded += 1;
            }

            if let Some(prev) = existing_by_ext_id.remove(&offer.external_product_id) {
                let was_removed = prev.stock_kind == StockKind::Removed.as_str();
                let cost_changed = !decimals_equal(&prev.wholesale_cost, &offer.wholesale_cost);
                let avail_changed = prev.is_available != offer.is_available;
                let qty_changed = prev.stock_quantity != offer.stock_quantity;

                let change_kind = if was_removed {
                    summary.restored_count += 1;
                    Some(OfferChangeKind::Restored)
                } else if cost_changed && avail_changed {
                    summary.price_changed_count += 1;
                    summary.availability_changed_count += 1;
                    Some(OfferChangeKind::PriceAndAvailabilityChanged)
                } else if cost_changed {
                    summary.price_changed_count += 1;
                    Some(OfferChangeKind::PriceChanged)
                } else if avail_changed || qty_changed {
                    summary.availability_changed_count += 1;
                    Some(OfferChangeKind::AvailabilityChanged)
                } else {
                    None
                };

                commerce_supplier_offers::ActiveModel {
                    id: Set(prev.id.clone()),
                    name: Set(offer.name.clone()),
                    description: Set(offer.description.clone()),
                    category_hint: Set(offer.category_hint.clone()),
                    product_classification: Set(offer.product_classification.as_str().to_owned()),
                    wholesale_cost: Set(offer.wholesale_cost.clone()),
                    wholesale_currency: Set(offer.wholesale_currency.clone()),
                    reference_retail_price: Set(offer.reference_retail_price.clone()),
                    stock_kind: Set(offer.stock_kind.as_str().to_owned()),
                    stock_quantity: Set(offer.stock_quantity),
                    duration_value: Set(offer.duration_value),
                    duration_unit: Set(offer.duration_unit.map(|u| u.as_str().to_owned())),
                    warranty_kind: Set(offer.warranty_kind.clone()),
                    warranty_days: Set(offer.warranty_days),
                    warranty_summary: Set(offer.warranty_summary.clone()),
                    activation_mode: Set(offer.activation_mode.as_str().to_owned()),
                    delivery_mode: Set(offer.delivery_mode.clone()),
                    min_quantity: Set(offer.min_quantity),
                    max_quantity: Set(offer.max_quantity),
                    price_per: Set(offer.price_per),
                    promotions_json: Set(offer.promotions_json.clone()),
                    requirements_json: Set(offer.requirements_json.clone()),
                    raw_metadata_json: Set(offer.raw_metadata_json.clone()),
                    is_available: Set(offer.is_available),
                    is_excluded: Set(offer.is_excluded),
                    exclusion_reason: Set(offer.exclusion_reason.clone()),
                    last_seen_at: Set(fixed_now),
                    ..Default::default()
                }
                .update(&tx)
                .await?;

                if let Some(kind) = change_kind {
                    insert_offer_change_tx(
                        &tx,
                        account.id,
                        &prev.id,
                        &offer.external_product_id,
                        snapshot.id,
                        kind,
                        Some(prev.wholesale_cost),
                        Some(offer.wholesale_cost.clone()),
                        &offer.wholesale_currency,
                        Some(prev.is_available),
                        Some(offer.is_available),
                        prev.stock_quantity,
                        offer.stock_quantity,
                        fixed_now,
                    )
                    .await?;
                }
            } else {
                let offer_id = Uuid::new_v4();
                commerce_supplier_offers::ActiveModel {
                    id: Set(offer_id.to_string()),
                    supplier_account_id: Set(account.id.to_string()),
                    external_product_id: Set(offer.external_product_id.clone()),
                    name: Set(offer.name.clone()),
                    description: Set(offer.description.clone()),
                    category_hint: Set(offer.category_hint.clone()),
                    product_classification: Set(offer.product_classification.as_str().to_owned()),
                    wholesale_cost: Set(offer.wholesale_cost.clone()),
                    wholesale_currency: Set(offer.wholesale_currency.clone()),
                    reference_retail_price: Set(offer.reference_retail_price.clone()),
                    stock_kind: Set(offer.stock_kind.as_str().to_owned()),
                    stock_quantity: Set(offer.stock_quantity),
                    duration_value: Set(offer.duration_value),
                    duration_unit: Set(offer.duration_unit.map(|u| u.as_str().to_owned())),
                    warranty_kind: Set(offer.warranty_kind.clone()),
                    warranty_days: Set(offer.warranty_days),
                    warranty_summary: Set(offer.warranty_summary.clone()),
                    activation_mode: Set(offer.activation_mode.as_str().to_owned()),
                    delivery_mode: Set(offer.delivery_mode.clone()),
                    min_quantity: Set(offer.min_quantity),
                    max_quantity: Set(offer.max_quantity),
                    price_per: Set(offer.price_per),
                    promotions_json: Set(offer.promotions_json.clone()),
                    requirements_json: Set(offer.requirements_json.clone()),
                    raw_metadata_json: Set(offer.raw_metadata_json.clone()),
                    is_available: Set(offer.is_available),
                    is_excluded: Set(offer.is_excluded),
                    exclusion_reason: Set(offer.exclusion_reason.clone()),
                    first_seen_at: Set(fixed_now),
                    last_seen_at: Set(fixed_now),
                }
                .insert(&tx)
                .await?;

                summary.created_count += 1;
                insert_offer_change_tx(
                    &tx,
                    account.id,
                    &offer_id.to_string(),
                    &offer.external_product_id,
                    snapshot.id,
                    OfferChangeKind::Created,
                    None,
                    Some(offer.wholesale_cost.clone()),
                    &offer.wholesale_currency,
                    None,
                    Some(offer.is_available),
                    None,
                    offer.stock_quantity,
                    fixed_now,
                )
                .await?;
            }
        }

        // Preserve historical rows for offers absent from the latest catalog (safe for package links).
        for (_ext_id, vanished) in existing_by_ext_id {
            if vanished.stock_kind == StockKind::Removed.as_str() {
                continue;
            }
            summary.removed_count += 1;
            commerce_supplier_offers::ActiveModel {
                id: Set(vanished.id.clone()),
                stock_kind: Set(StockKind::Removed.as_str().to_owned()),
                stock_quantity: Set(Some(0)),
                is_available: Set(false),
                last_seen_at: Set(fixed_now),
                ..Default::default()
            }
            .update(&tx)
            .await?;

            insert_offer_change_tx(
                &tx,
                account.id,
                &vanished.id,
                &vanished.external_product_id,
                snapshot.id,
                OfferChangeKind::Removed,
                Some(vanished.wholesale_cost.clone()),
                None,
                &vanished.wholesale_currency,
                Some(vanished.is_available),
                Some(false),
                vanished.stock_quantity,
                Some(0),
                fixed_now,
            )
            .await?;
        }

        update_account_tx(&tx, account).await?;
        tx.commit().await?;

        Ok(summary)
    }

    async fn find_offer_by_id(&self, id: Uuid) -> Result<Option<SupplierOfferRecord>> {
        Ok(commerce_supplier_offers::Entity::find_by_id(id.to_string())
            .one(&self.db)
            .await?
            .map(offer_into_domain))
    }

    async fn list_fx_rates(&self) -> Result<Vec<FxRateRecord>> {
        let rows = commerce_fx_rates::Entity::find()
            .order_by_asc(commerce_fx_rates::Column::FromCurrency)
            .order_by_asc(commerce_fx_rates::Column::ToCurrency)
            .all(&self.db)
            .await?;
        Ok(rows.into_iter().map(fx_into_domain).collect())
    }

    async fn upsert_fx_rate(&self, rate: &FxRateRecord) -> Result<FxRateRecord> {
        let tx = self.db.begin().await?;
        let existing = commerce_fx_rates::Entity::find()
            .filter(commerce_fx_rates::Column::FromCurrency.eq(&rate.from_currency))
            .filter(commerce_fx_rates::Column::ToCurrency.eq(&rate.to_currency))
            .one(&tx)
            .await?;

        let previous_rate = existing.as_ref().map(|e| e.rate.clone());
        let saved = if let Some(prev) = existing {
            commerce_fx_rates::ActiveModel {
                id: Set(prev.id),
                rate: Set(rate.rate.clone()),
                is_active: Set(rate.is_active),
                notes: Set(rate.notes.clone()),
                updated_by: Set(rate.updated_by.clone()),
                effective_at: Set(to_fixed(rate.effective_at)),
                updated_at: Set(to_fixed(rate.updated_at)),
                ..Default::default()
            }
            .update(&tx)
            .await?
        } else {
            commerce_fx_rates::ActiveModel {
                id: Set(rate.id.to_string()),
                from_currency: Set(rate.from_currency.clone()),
                to_currency: Set(rate.to_currency.clone()),
                rate: Set(rate.rate.clone()),
                is_active: Set(rate.is_active),
                notes: Set(rate.notes.clone()),
                updated_by: Set(rate.updated_by.clone()),
                effective_at: Set(to_fixed(rate.effective_at)),
                created_at: Set(to_fixed(rate.created_at)),
                updated_at: Set(to_fixed(rate.updated_at)),
            }
            .insert(&tx)
            .await?
        };

        commerce_fx_rate_history::ActiveModel {
            id: Set(Uuid::new_v4().to_string()),
            fx_rate_id: Set(saved.id.clone()),
            from_currency: Set(saved.from_currency.clone()),
            to_currency: Set(saved.to_currency.clone()),
            previous_rate: Set(previous_rate),
            new_rate: Set(saved.rate.clone()),
            is_active: Set(saved.is_active),
            notes: Set(saved.notes.clone()),
            changed_by: Set(saved.updated_by.clone()),
            effective_at: Set(saved.effective_at),
            recorded_at: Set(to_fixed(Utc::now())),
        }
        .insert(&tx)
        .await?;

        tx.commit().await?;
        Ok(fx_into_domain(saved))
    }

    async fn delete_fx_rate(&self, id: Uuid) -> Result<()> {
        commerce_fx_rates::Entity::delete_by_id(id.to_string())
            .exec(&self.db)
            .await?;
        Ok(())
    }

    async fn list_fx_rate_history(&self, limit: u64) -> Result<Vec<FxRateHistoryRecord>> {
        let rows = commerce_fx_rate_history::Entity::find()
            .order_by_desc(commerce_fx_rate_history::Column::RecordedAt)
            .limit(limit.clamp(1, 200))
            .all(&self.db)
            .await?;
        Ok(rows.into_iter().map(fx_history_into_domain).collect())
    }

    async fn list_pricing_rules(&self) -> Result<Vec<PricingRuleRecord>> {
        let rows = commerce_pricing_rules::Entity::find()
            .order_by_asc(commerce_pricing_rules::Column::ScopeType)
            .order_by_asc(commerce_pricing_rules::Column::Priority)
            .all(&self.db)
            .await?;
        Ok(rows.into_iter().map(pricing_rule_into_domain).collect())
    }

    async fn upsert_pricing_rule(&self, rule: &PricingRuleRecord) -> Result<PricingRuleRecord> {
        let existing = commerce_pricing_rules::Entity::find()
            .filter(commerce_pricing_rules::Column::ScopeType.eq(rule.scope_type.as_str()))
            .filter(commerce_pricing_rules::Column::ScopeTargetId.eq(&rule.scope_target_id))
            .filter(commerce_pricing_rules::Column::DisplayCurrency.eq(&rule.display_currency))
            .one(&self.db)
            .await?;

        let operational_expenses_json = if rule.operational_expenses.is_empty() {
            None
        } else {
            serde_json::to_string(&rule.operational_expenses).ok()
        };

        let saved = if let Some(prev) = existing {
            commerce_pricing_rules::ActiveModel {
                id: Set(prev.id),
                priority: Set(rule.priority),
                enabled: Set(rule.enabled),
                profit_mode: Set(rule.profit_mode.as_str().to_owned()),
                profit_value: Set(rule.profit_value.clone()),
                profit_fixed: Set(rule.profit_fixed.clone()),
                fixed_expense: Set(rule.fixed_expense.clone()),
                percent_expense: Set(rule.percent_expense.clone()),
                transfer_fee_percent: Set(rule.transfer_fee_percent.clone()),
                payment_fee_percent: Set(rule.payment_fee_percent.clone()),
                warranty_reserve_percent: Set(rule.warranty_reserve_percent.clone()),
                operational_expenses_json: Set(operational_expenses_json),
                min_profit: Set(rule.min_profit.clone()),
                rounding_step: Set(rule.rounding_step.clone()),
                rounding_mode: Set(rule.rounding_mode.map(|m| m.as_str().to_owned())),
                fixed_sell_price: Set(rule.fixed_sell_price.clone()),
                fixed_sell_currency: Set(rule.fixed_sell_currency.clone()),
                updated_by: Set(rule.updated_by.clone()),
                updated_at: Set(to_fixed(rule.updated_at)),
                ..Default::default()
            }
            .update(&self.db)
            .await?
        } else {
            commerce_pricing_rules::ActiveModel {
                id: Set(rule.id.to_string()),
                scope_type: Set(rule.scope_type.as_str().to_owned()),
                scope_target_id: Set(rule.scope_target_id.clone()),
                priority: Set(rule.priority),
                enabled: Set(rule.enabled),
                profit_mode: Set(rule.profit_mode.as_str().to_owned()),
                profit_value: Set(rule.profit_value.clone()),
                profit_fixed: Set(rule.profit_fixed.clone()),
                fixed_expense: Set(rule.fixed_expense.clone()),
                percent_expense: Set(rule.percent_expense.clone()),
                transfer_fee_percent: Set(rule.transfer_fee_percent.clone()),
                payment_fee_percent: Set(rule.payment_fee_percent.clone()),
                warranty_reserve_percent: Set(rule.warranty_reserve_percent.clone()),
                operational_expenses_json: Set(operational_expenses_json),
                min_profit: Set(rule.min_profit.clone()),
                rounding_step: Set(rule.rounding_step.clone()),
                rounding_mode: Set(rule.rounding_mode.map(|m| m.as_str().to_owned())),
                fixed_sell_price: Set(rule.fixed_sell_price.clone()),
                fixed_sell_currency: Set(rule.fixed_sell_currency.clone()),
                display_currency: Set(rule.display_currency.clone()),
                created_by: Set(rule.created_by.clone()),
                updated_by: Set(rule.updated_by.clone()),
                created_at: Set(to_fixed(rule.created_at)),
                updated_at: Set(to_fixed(rule.updated_at)),
            }
            .insert(&self.db)
            .await?
        };
        Ok(pricing_rule_into_domain(saved))
    }

    async fn delete_pricing_rule(&self, id: Uuid) -> Result<()> {
        commerce_pricing_rules::Entity::delete_by_id(id.to_string())
            .exec(&self.db)
            .await?;
        Ok(())
    }

    async fn list_canonical_products(&self) -> Result<Vec<CanonicalProductRecord>> {
        let rows = commerce_canonical_products::Entity::find()
            .order_by_asc(commerce_canonical_products::Column::DisplayOrder)
            .order_by_asc(commerce_canonical_products::Column::NameEn)
            .all(&self.db)
            .await?;
        Ok(rows
            .into_iter()
            .map(canonical_product_into_domain)
            .collect())
    }

    async fn find_canonical_product_by_id(
        &self,
        id: Uuid,
    ) -> Result<Option<CanonicalProductRecord>> {
        Ok(
            commerce_canonical_products::Entity::find_by_id(id.to_string())
                .one(&self.db)
                .await?
                .map(canonical_product_into_domain),
        )
    }

    async fn create_canonical_product(&self, product: &CanonicalProductRecord) -> Result<()> {
        commerce_canonical_products::ActiveModel {
            id: Set(product.id.to_string()),
            slug: Set(product.slug.clone()),
            brand_slug: Set(product.brand_slug.clone()),
            category_id: Set(product.category_id.clone()),
            product_classification: Set(product.product_classification.as_str().to_owned()),
            source_model: Set(product.source_model.as_str().to_owned()),
            aliases_json: Set((!product.aliases.is_empty())
                .then(|| serde_json::to_string(&product.aliases).ok())
                .flatten()),
            image_url: Set(product.image_url.clone()),
            name_ar: Set(product.name_ar.clone()),
            name_en: Set(product.name_en.clone()),
            description_ar: Set(product.description_ar.clone()),
            description_en: Set(product.description_en.clone()),
            status: Set(product.status.clone()),
            is_visible: Set(product.is_visible),
            featured: Set(product.featured),
            display_order: Set(product.display_order),
            field_policies_json: Set((!product.field_policies.is_empty())
                .then(|| serde_json::to_string(&product.field_policies).ok())
                .flatten()),
            field_provenance_json: Set((!product.field_provenance.is_empty())
                .then(|| serde_json::to_string(&product.field_provenance).ok())
                .flatten()),
            metadata_json: Set(product.metadata_json.clone()),
            created_at: Set(to_fixed(product.created_at)),
            updated_at: Set(to_fixed(product.updated_at)),
        }
        .insert(&self.db)
        .await?;
        Ok(())
    }

    async fn update_canonical_product(&self, product: &CanonicalProductRecord) -> Result<()> {
        commerce_canonical_products::ActiveModel {
            id: Set(product.id.to_string()),
            brand_slug: Set(product.brand_slug.clone()),
            category_id: Set(product.category_id.clone()),
            product_classification: Set(product.product_classification.as_str().to_owned()),
            source_model: Set(product.source_model.as_str().to_owned()),
            aliases_json: Set((!product.aliases.is_empty())
                .then(|| serde_json::to_string(&product.aliases).ok())
                .flatten()),
            image_url: Set(product.image_url.clone()),
            name_ar: Set(product.name_ar.clone()),
            name_en: Set(product.name_en.clone()),
            description_ar: Set(product.description_ar.clone()),
            description_en: Set(product.description_en.clone()),
            status: Set(product.status.clone()),
            is_visible: Set(product.is_visible),
            featured: Set(product.featured),
            display_order: Set(product.display_order),
            field_policies_json: Set((!product.field_policies.is_empty())
                .then(|| serde_json::to_string(&product.field_policies).ok())
                .flatten()),
            field_provenance_json: Set((!product.field_provenance.is_empty())
                .then(|| serde_json::to_string(&product.field_provenance).ok())
                .flatten()),
            metadata_json: Set(product.metadata_json.clone()),
            updated_at: Set(to_fixed(product.updated_at)),
            ..Default::default()
        }
        .update(&self.db)
        .await?;
        Ok(())
    }

    async fn delete_canonical_product(&self, id: Uuid) -> Result<()> {
        commerce_canonical_products::Entity::delete_by_id(id.to_string())
            .exec(&self.db)
            .await?;
        Ok(())
    }

    async fn list_canonical_packages(&self) -> Result<Vec<CanonicalPackageRecord>> {
        let rows = commerce_canonical_packages::Entity::find()
            .order_by_asc(commerce_canonical_packages::Column::DisplayOrder)
            .order_by_asc(commerce_canonical_packages::Column::NameEn)
            .all(&self.db)
            .await?;
        Ok(rows
            .into_iter()
            .map(canonical_package_into_domain)
            .collect())
    }

    async fn find_canonical_package_by_id(
        &self,
        id: Uuid,
    ) -> Result<Option<CanonicalPackageRecord>> {
        Ok(
            commerce_canonical_packages::Entity::find_by_id(id.to_string())
                .one(&self.db)
                .await?
                .map(canonical_package_into_domain),
        )
    }

    async fn create_canonical_package(&self, package: &CanonicalPackageRecord) -> Result<()> {
        commerce_canonical_packages::ActiveModel {
            id: Set(package.id.to_string()),
            canonical_product_id: Set(package.canonical_product_id.to_string()),
            slug: Set(package.slug.clone()),
            name_ar: Set(package.name_ar.clone()),
            name_en: Set(package.name_en.clone()),
            description_ar: Set(package.description_ar.clone()),
            description_en: Set(package.description_en.clone()),
            duration_value: Set(package.duration_value),
            duration_unit: Set(package.duration_unit.map(|u| u.as_str().to_owned())),
            warranty_kind: Set(package.warranty_kind.clone()),
            warranty_days: Set(package.warranty_days),
            warranty_label_ar: Set(package.warranty_label_ar.clone()),
            warranty_label_en: Set(package.warranty_label_en.clone()),
            activation_mode: Set(package.activation_mode.as_str().to_owned()),
            credit_amount: Set(package.credit_amount.clone()),
            credit_currency: Set(package.credit_currency.clone()),
            source_model: Set(package.source_model.map(|m| m.as_str().to_owned())),
            account_type: Set(package.account_type.clone()),
            delivery_mode: Set(package.delivery_mode.clone()),
            reliability_note_ar: Set(package.reliability_note_ar.clone()),
            reliability_note_en: Set(package.reliability_note_en.clone()),
            manual_stock_kind: Set(package.manual_stock_kind.map(|k| k.as_str().to_owned())),
            manual_stock_quantity: Set(package.manual_stock_quantity),
            min_quantity: Set(package.min_quantity.max(1)),
            max_quantity: Set(package.max_quantity),
            package_attributes_json: Set((!package.attributes.is_empty())
                .then(|| serde_json::to_string(&package.attributes).ok())
                .flatten()),
            field_policies_json: Set((!package.field_policies.is_empty())
                .then(|| serde_json::to_string(&package.field_policies).ok())
                .flatten()),
            field_provenance_json: Set((!package.field_provenance.is_empty())
                .then(|| serde_json::to_string(&package.field_provenance).ok())
                .flatten()),
            last_synced_from_offer_id: Set(package.last_synced_from_offer_id.map(|u| u.to_string())),
            last_synced_at: Set(package.last_synced_at.map(to_fixed)),
            sync_status: Set(if package.sync_status.trim().is_empty() {
                "manual".to_owned()
            } else {
                package.sync_status.clone()
            }),
            is_visible: Set(package.is_visible),
            status: Set(package.status.clone()),
            featured: Set(package.featured),
            display_order: Set(package.display_order),
            created_at: Set(to_fixed(package.created_at)),
            updated_at: Set(to_fixed(package.updated_at)),
        }
        .insert(&self.db)
        .await?;
        Ok(())
    }

    async fn update_canonical_package(&self, package: &CanonicalPackageRecord) -> Result<()> {
        commerce_canonical_packages::ActiveModel {
            id: Set(package.id.to_string()),
            name_ar: Set(package.name_ar.clone()),
            name_en: Set(package.name_en.clone()),
            description_ar: Set(package.description_ar.clone()),
            description_en: Set(package.description_en.clone()),
            duration_value: Set(package.duration_value),
            duration_unit: Set(package.duration_unit.map(|u| u.as_str().to_owned())),
            warranty_kind: Set(package.warranty_kind.clone()),
            warranty_days: Set(package.warranty_days),
            warranty_label_ar: Set(package.warranty_label_ar.clone()),
            warranty_label_en: Set(package.warranty_label_en.clone()),
            activation_mode: Set(package.activation_mode.as_str().to_owned()),
            credit_amount: Set(package.credit_amount.clone()),
            credit_currency: Set(package.credit_currency.clone()),
            source_model: Set(package.source_model.map(|m| m.as_str().to_owned())),
            account_type: Set(package.account_type.clone()),
            delivery_mode: Set(package.delivery_mode.clone()),
            reliability_note_ar: Set(package.reliability_note_ar.clone()),
            reliability_note_en: Set(package.reliability_note_en.clone()),
            manual_stock_kind: Set(package.manual_stock_kind.map(|k| k.as_str().to_owned())),
            manual_stock_quantity: Set(package.manual_stock_quantity),
            min_quantity: Set(package.min_quantity.max(1)),
            max_quantity: Set(package.max_quantity),
            package_attributes_json: Set((!package.attributes.is_empty())
                .then(|| serde_json::to_string(&package.attributes).ok())
                .flatten()),
            field_policies_json: Set((!package.field_policies.is_empty())
                .then(|| serde_json::to_string(&package.field_policies).ok())
                .flatten()),
            field_provenance_json: Set((!package.field_provenance.is_empty())
                .then(|| serde_json::to_string(&package.field_provenance).ok())
                .flatten()),
            last_synced_from_offer_id: Set(package.last_synced_from_offer_id.map(|u| u.to_string())),
            last_synced_at: Set(package.last_synced_at.map(to_fixed)),
            sync_status: Set(if package.sync_status.trim().is_empty() {
                "manual".to_owned()
            } else {
                package.sync_status.clone()
            }),
            is_visible: Set(package.is_visible),
            status: Set(package.status.clone()),
            featured: Set(package.featured),
            display_order: Set(package.display_order),
            updated_at: Set(to_fixed(package.updated_at)),
            ..Default::default()
        }
        .update(&self.db)
        .await?;
        Ok(())
    }

    async fn delete_canonical_package(&self, id: Uuid) -> Result<()> {
        commerce_canonical_packages::Entity::delete_by_id(id.to_string())
            .exec(&self.db)
            .await?;
        Ok(())
    }

    async fn list_package_supplier_links(&self) -> Result<Vec<PackageSupplierLinkRecord>> {
        let rows = commerce_package_supplier_links::Entity::find()
            .order_by_asc(commerce_package_supplier_links::Column::Role)
            .order_by_asc(commerce_package_supplier_links::Column::Priority)
            .all(&self.db)
            .await?;
        Ok(rows.into_iter().map(link_into_domain).collect())
    }

    async fn find_package_supplier_link_by_id(
        &self,
        id: Uuid,
    ) -> Result<Option<PackageSupplierLinkRecord>> {
        Ok(
            commerce_package_supplier_links::Entity::find_by_id(id.to_string())
                .one(&self.db)
                .await?
                .map(link_into_domain),
        )
    }

    async fn upsert_package_supplier_link(
        &self,
        link: &PackageSupplierLinkRecord,
    ) -> Result<PackageSupplierLinkRecord> {
        let tx = self.db.begin().await?;
        if link.role == PackageSupplierLinkRole::Primary && link.is_active {
            commerce_package_supplier_links::Entity::update_many()
                .col_expr(
                    commerce_package_supplier_links::Column::Role,
                    sea_orm::sea_query::Expr::value("backup"),
                )
                .filter(
                    commerce_package_supplier_links::Column::CanonicalPackageId
                        .eq(link.canonical_package_id.to_string()),
                )
                .filter(commerce_package_supplier_links::Column::Role.eq("primary"))
                .exec(&tx)
                .await?;
        }

        let existing = commerce_package_supplier_links::Entity::find()
            .filter(
                commerce_package_supplier_links::Column::CanonicalPackageId
                    .eq(link.canonical_package_id.to_string()),
            )
            .filter(
                commerce_package_supplier_links::Column::SupplierOfferId
                    .eq(link.supplier_offer_id.to_string()),
            )
            .one(&tx)
            .await?;

        let saved = if let Some(prev) = existing {
            commerce_package_supplier_links::ActiveModel {
                id: Set(prev.id),
                role: Set(link.role.as_str().to_owned()),
                priority: Set(link.priority),
                is_active: Set(link.is_active),
                notes: Set(link.notes.clone()),
                updated_at: Set(to_fixed(link.updated_at)),
                ..Default::default()
            }
            .update(&tx)
            .await?
        } else {
            commerce_package_supplier_links::ActiveModel {
                id: Set(link.id.to_string()),
                canonical_package_id: Set(link.canonical_package_id.to_string()),
                supplier_offer_id: Set(link.supplier_offer_id.to_string()),
                role: Set(link.role.as_str().to_owned()),
                priority: Set(link.priority),
                is_active: Set(link.is_active),
                notes: Set(link.notes.clone()),
                created_at: Set(to_fixed(link.created_at)),
                updated_at: Set(to_fixed(link.updated_at)),
            }
            .insert(&tx)
            .await?
        };
        tx.commit().await?;
        Ok(link_into_domain(saved))
    }

    async fn update_package_supplier_link(&self, link: &PackageSupplierLinkRecord) -> Result<()> {
        let tx = self.db.begin().await?;
        if link.role == PackageSupplierLinkRole::Primary && link.is_active {
            commerce_package_supplier_links::Entity::update_many()
                .col_expr(
                    commerce_package_supplier_links::Column::Role,
                    sea_orm::sea_query::Expr::value("backup"),
                )
                .filter(
                    commerce_package_supplier_links::Column::CanonicalPackageId
                        .eq(link.canonical_package_id.to_string()),
                )
                .filter(commerce_package_supplier_links::Column::Role.eq("primary"))
                .filter(commerce_package_supplier_links::Column::Id.ne(link.id.to_string()))
                .exec(&tx)
                .await?;
        }
        commerce_package_supplier_links::ActiveModel {
            id: Set(link.id.to_string()),
            role: Set(link.role.as_str().to_owned()),
            priority: Set(link.priority),
            is_active: Set(link.is_active),
            notes: Set(link.notes.clone()),
            updated_at: Set(to_fixed(link.updated_at)),
            ..Default::default()
        }
        .update(&tx)
        .await?;
        tx.commit().await?;
        Ok(())
    }

    async fn delete_package_supplier_link(&self, id: Uuid) -> Result<()> {
        commerce_package_supplier_links::Entity::delete_by_id(id.to_string())
            .exec(&self.db)
            .await?;
        Ok(())
    }

    async fn find_active_published_snapshot(&self) -> Result<Option<PublishedSnapshotRecord>> {
        let row = commerce_published_snapshots::Entity::find()
            .filter(commerce_published_snapshots::Column::IsActive.eq(true))
            .order_by_desc(commerce_published_snapshots::Column::Version)
            .one(&self.db)
            .await?;
        Ok(row.map(published_snapshot_into_domain))
    }

    async fn list_published_snapshots(&self, limit: u64) -> Result<Vec<PublishedSnapshotRecord>> {
        let rows = commerce_published_snapshots::Entity::find()
            .order_by_desc(commerce_published_snapshots::Column::Version)
            .limit(limit.max(1))
            .all(&self.db)
            .await?;
        Ok(rows
            .into_iter()
            .map(published_snapshot_into_domain)
            .collect())
    }

    async fn find_published_snapshot_by_version(
        &self,
        version: i64,
    ) -> Result<Option<PublishedSnapshotRecord>> {
        let row = commerce_published_snapshots::Entity::find()
            .filter(commerce_published_snapshots::Column::Version.eq(version))
            .one(&self.db)
            .await?;
        Ok(row.map(published_snapshot_into_domain))
    }

    async fn publish_snapshot_tx(
        &self,
        catalog_payload_json: String,
        diff_summary_json: Option<String>,
        pricing_snapshot_json: Option<String>,
        notes: Option<String>,
        published_by: String,
        rolled_back_from_version: Option<i64>,
    ) -> Result<PublishedSnapshotRecord> {
        let tx = self.db.begin().await?;
        let latest = commerce_published_snapshots::Entity::find()
            .order_by_desc(commerce_published_snapshots::Column::Version)
            .one(&tx)
            .await?;
        let next_version = latest.map(|m| m.version + 1).unwrap_or(1);

        commerce_published_snapshots::Entity::update_many()
            .col_expr(
                commerce_published_snapshots::Column::IsActive,
                sea_orm::sea_query::Expr::value(false),
            )
            .col_expr(
                commerce_published_snapshots::Column::Status,
                sea_orm::sea_query::Expr::value("archived"),
            )
            .filter(commerce_published_snapshots::Column::IsActive.eq(true))
            .exec(&tx)
            .await?;

        let now = Utc::now();
        let saved = commerce_published_snapshots::ActiveModel {
            id: Set(Uuid::new_v4().to_string()),
            version: Set(next_version),
            status: Set("published".to_owned()),
            is_active: Set(true),
            catalog_payload_json: Set(catalog_payload_json),
            diff_summary_json: Set(diff_summary_json),
            pricing_snapshot_json: Set(pricing_snapshot_json),
            notes: Set(notes),
            published_by: Set(published_by),
            published_at: Set(to_fixed(now)),
            rolled_back_from_version: Set(rolled_back_from_version),
        }
        .insert(&tx)
        .await?;

        tx.commit().await?;
        Ok(published_snapshot_into_domain(saved))
    }
}

fn fx_into_domain(row: commerce_fx_rates::Model) -> FxRateRecord {
    FxRateRecord {
        id: Uuid::parse_str(&row.id).unwrap_or_else(|_| Uuid::nil()),
        from_currency: row.from_currency,
        to_currency: row.to_currency,
        rate: row.rate,
        is_active: row.is_active,
        notes: row.notes,
        updated_by: row.updated_by,
        effective_at: to_utc(row.effective_at),
        created_at: to_utc(row.created_at),
        updated_at: to_utc(row.updated_at),
    }
}

fn fx_history_into_domain(row: commerce_fx_rate_history::Model) -> FxRateHistoryRecord {
    FxRateHistoryRecord {
        id: Uuid::parse_str(&row.id).unwrap_or_else(|_| Uuid::nil()),
        fx_rate_id: Uuid::parse_str(&row.fx_rate_id).unwrap_or_else(|_| Uuid::nil()),
        from_currency: row.from_currency,
        to_currency: row.to_currency,
        previous_rate: row.previous_rate,
        new_rate: row.new_rate,
        is_active: row.is_active,
        notes: row.notes,
        changed_by: row.changed_by,
        effective_at: to_utc(row.effective_at),
        recorded_at: to_utc(row.recorded_at),
    }
}

fn pricing_rule_into_domain(row: commerce_pricing_rules::Model) -> PricingRuleRecord {
    let operational_expenses: Vec<OperationalExpenseItem> = row
        .operational_expenses_json
        .as_deref()
        .and_then(|s| serde_json::from_str(s).ok())
        .unwrap_or_default();
    PricingRuleRecord {
        id: Uuid::parse_str(&row.id).unwrap_or_else(|_| Uuid::nil()),
        scope_type: PricingScopeType::from_str(&row.scope_type).unwrap_or(PricingScopeType::Global),
        scope_target_id: row.scope_target_id,
        priority: row.priority,
        enabled: row.enabled,
        profit_mode: ProfitMode::from_str(&row.profit_mode).unwrap_or(ProfitMode::Markup),
        profit_value: row.profit_value,
        profit_fixed: row.profit_fixed,
        fixed_expense: row.fixed_expense,
        percent_expense: row.percent_expense,
        transfer_fee_percent: row.transfer_fee_percent,
        payment_fee_percent: row.payment_fee_percent,
        warranty_reserve_percent: row.warranty_reserve_percent,
        operational_expenses,
        min_profit: row.min_profit,
        rounding_step: row.rounding_step,
        rounding_mode: row
            .rounding_mode
            .as_deref()
            .and_then(PricingRoundingMode::from_str),
        fixed_sell_price: row.fixed_sell_price,
        fixed_sell_currency: row.fixed_sell_currency,
        display_currency: row.display_currency,
        created_by: row.created_by,
        updated_by: row.updated_by,
        created_at: to_utc(row.created_at),
        updated_at: to_utc(row.updated_at),
    }
}

fn canonical_product_into_domain(
    row: commerce_canonical_products::Model,
) -> CanonicalProductRecord {
    let aliases: Vec<String> = row
        .aliases_json
        .as_deref()
        .and_then(|s| serde_json::from_str(s).ok())
        .unwrap_or_default();
    let field_policies: BTreeMap<String, FieldSourcePolicy> = row
        .field_policies_json
        .as_deref()
        .and_then(|s| serde_json::from_str(s).ok())
        .unwrap_or_default();
    let field_provenance: BTreeMap<String, FieldProvenance> = row
        .field_provenance_json
        .as_deref()
        .and_then(|s| serde_json::from_str(s).ok())
        .unwrap_or_default();
    CanonicalProductRecord {
        id: Uuid::parse_str(&row.id).unwrap_or_else(|_| Uuid::nil()),
        slug: row.slug,
        brand_slug: row.brand_slug,
        category_id: row.category_id,
        product_classification: OfferClassification::from_str(&row.product_classification),
        source_model: ProductSourceModel::from_str(&row.source_model),
        aliases,
        image_url: row.image_url,
        name_ar: row.name_ar,
        name_en: row.name_en,
        description_ar: row.description_ar,
        description_en: row.description_en,
        status: row.status,
        is_visible: row.is_visible,
        featured: row.featured,
        display_order: row.display_order,
        field_policies,
        field_provenance,
        metadata_json: row.metadata_json,
        created_at: to_utc(row.created_at),
        updated_at: to_utc(row.updated_at),
    }
}

fn canonical_package_into_domain(
    row: commerce_canonical_packages::Model,
) -> CanonicalPackageRecord {
    let attributes: Vec<PackageAttributeDto> = row
        .package_attributes_json
        .as_deref()
        .and_then(|s| serde_json::from_str(s).ok())
        .unwrap_or_default();
    let field_policies: BTreeMap<String, FieldSourcePolicy> = row
        .field_policies_json
        .as_deref()
        .and_then(|s| serde_json::from_str(s).ok())
        .unwrap_or_default();
    let field_provenance: BTreeMap<String, FieldProvenance> = row
        .field_provenance_json
        .as_deref()
        .and_then(|s| serde_json::from_str(s).ok())
        .unwrap_or_default();
    CanonicalPackageRecord {
        id: Uuid::parse_str(&row.id).unwrap_or_else(|_| Uuid::nil()),
        canonical_product_id: Uuid::parse_str(&row.canonical_product_id)
            .unwrap_or_else(|_| Uuid::nil()),
        slug: row.slug,
        name_ar: row.name_ar,
        name_en: row.name_en,
        description_ar: row.description_ar,
        description_en: row.description_en,
        duration_value: row.duration_value,
        duration_unit: row
            .duration_unit
            .as_deref()
            .and_then(DurationUnit::from_str),
        warranty_kind: row.warranty_kind,
        warranty_days: row.warranty_days,
        warranty_label_ar: row.warranty_label_ar,
        warranty_label_en: row.warranty_label_en,
        activation_mode: ActivationMode::from_str(&row.activation_mode),
        credit_amount: row.credit_amount,
        credit_currency: row.credit_currency,
        source_model: row
            .source_model
            .as_deref()
            .map(ProductSourceModel::from_str),
        account_type: row.account_type,
        delivery_mode: row.delivery_mode,
        reliability_note_ar: row.reliability_note_ar,
        reliability_note_en: row.reliability_note_en,
        manual_stock_kind: row.manual_stock_kind.as_deref().map(StockKind::from_str),
        manual_stock_quantity: row.manual_stock_quantity,
        min_quantity: row.min_quantity.max(1),
        max_quantity: row.max_quantity,
        attributes,
        field_policies,
        field_provenance,
        last_synced_from_offer_id: row
            .last_synced_from_offer_id
            .as_deref()
            .and_then(|s| Uuid::parse_str(s).ok()),
        last_synced_at: row.last_synced_at.map(to_utc),
        sync_status: row.sync_status,
        is_visible: row.is_visible,
        status: row.status,
        featured: row.featured,
        display_order: row.display_order,
        created_at: to_utc(row.created_at),
        updated_at: to_utc(row.updated_at),
    }
}

fn link_into_domain(row: commerce_package_supplier_links::Model) -> PackageSupplierLinkRecord {
    PackageSupplierLinkRecord {
        id: Uuid::parse_str(&row.id).unwrap_or_else(|_| Uuid::nil()),
        canonical_package_id: Uuid::parse_str(&row.canonical_package_id)
            .unwrap_or_else(|_| Uuid::nil()),
        supplier_offer_id: Uuid::parse_str(&row.supplier_offer_id).unwrap_or_else(|_| Uuid::nil()),
        role: PackageSupplierLinkRole::from_str(&row.role),
        priority: row.priority,
        is_active: row.is_active,
        notes: row.notes,
        created_at: to_utc(row.created_at),
        updated_at: to_utc(row.updated_at),
    }
}

fn published_snapshot_into_domain(
    row: commerce_published_snapshots::Model,
) -> PublishedSnapshotRecord {
    PublishedSnapshotRecord {
        id: Uuid::parse_str(&row.id).unwrap_or_else(|_| Uuid::nil()),
        version: row.version,
        status: row.status,
        is_active: row.is_active,
        catalog_payload_json: row.catalog_payload_json,
        diff_summary_json: row.diff_summary_json,
        pricing_snapshot_json: row.pricing_snapshot_json,
        notes: row.notes,
        published_by: row.published_by,
        published_at: to_utc(row.published_at),
        rolled_back_from_version: row.rolled_back_from_version,
    }
}

async fn update_account_tx<C: sea_orm::ConnectionTrait>(
    conn: &C,
    account: &SupplierAccountRecord,
) -> Result<()> {
    commerce_supplier_accounts::ActiveModel {
        id: Set(account.id.to_string()),
        supplier_kind: Set(account.supplier_kind.as_str().to_owned()),
        account_label: Set(account.account_label.clone()),
        base_url: Set(account.base_url.clone()),
        auth_mode: Set(account.auth_mode.as_str().to_owned()),
        api_key_ciphertext: Set(account.api_key_ciphertext.clone()),
        api_key_hint: Set(account.api_key_hint.clone()),
        encryption_key_version: Set(account.encryption_key_version),
        enabled: Set(account.enabled),
        sync_interval_secs: Set(account.sync_interval_secs),
        default_currency: Set(account.default_currency.clone()),
        timeout_ms: Set(account.timeout_ms),
        etag: Set(account.etag.clone()),
        connection_status: Set(account.connection_status.as_str().to_owned()),
        last_sync_at: Set(account.last_sync_at.map(to_fixed)),
        last_success_at: Set(account.last_success_at.map(to_fixed)),
        last_latency_ms: Set(account.last_latency_ms),
        last_error: Set(account.last_error.clone()),
        rate_limit_until: Set(account.rate_limit_until.map(to_fixed)),
        wallet_balance: Set(account.wallet_balance.clone()),
        wallet_currency: Set(account.wallet_currency.clone()),
        metadata_json: Set(account.metadata_json.clone()),
        updated_at: Set(to_fixed(account.updated_at)),
        ..Default::default()
    }
    .update(conn)
    .await?;
    Ok(())
}

async fn insert_snapshot_tx<C: sea_orm::ConnectionTrait>(
    conn: &C,
    snapshot: &SupplierSnapshotRecord,
    is_last_good: bool,
) -> Result<()> {
    commerce_supplier_snapshots::ActiveModel {
        id: Set(snapshot.id.to_string()),
        supplier_account_id: Set(snapshot.supplier_account_id.to_string()),
        is_last_good: Set(is_last_good),
        product_count: Set(snapshot.product_count),
        raw_payload_json: Set(snapshot.raw_payload_json.clone()),
        prices_updated_at: Set(snapshot.prices_updated_at.map(to_fixed)),
        fetched_at: Set(to_fixed(snapshot.fetched_at)),
        latency_ms: Set(snapshot.latency_ms),
        status: Set(snapshot.status.clone()),
        error_message: Set(snapshot.error_message.clone()),
    }
    .insert(conn)
    .await?;
    Ok(())
}

#[allow(clippy::too_many_arguments)]
async fn insert_offer_change_tx<C: sea_orm::ConnectionTrait>(
    conn: &C,
    account_id: Uuid,
    offer_id: &str,
    external_product_id: &str,
    snapshot_id: Uuid,
    kind: OfferChangeKind,
    previous_cost: Option<String>,
    new_cost: Option<String>,
    currency: &str,
    previous_available: Option<bool>,
    new_available: Option<bool>,
    previous_stock_quantity: Option<i32>,
    new_stock_quantity: Option<i32>,
    detected_at: DateTime<FixedOffset>,
) -> Result<()> {
    commerce_supplier_offer_changes::ActiveModel {
        id: Set(Uuid::new_v4().to_string()),
        supplier_account_id: Set(account_id.to_string()),
        supplier_offer_id: Set(offer_id.to_owned()),
        external_product_id: Set(external_product_id.to_owned()),
        snapshot_id: Set(snapshot_id.to_string()),
        change_kind: Set(kind.as_str().to_owned()),
        previous_cost: Set(previous_cost),
        new_cost: Set(new_cost),
        currency: Set(currency.to_owned()),
        previous_available: Set(previous_available),
        new_available: Set(new_available),
        previous_stock_quantity: Set(previous_stock_quantity),
        new_stock_quantity: Set(new_stock_quantity),
        detected_at: Set(detected_at),
    }
    .insert(conn)
    .await?;
    Ok(())
}

fn decimals_equal(a: &str, b: &str) -> bool {
    match (Decimal::from_str(a.trim()), Decimal::from_str(b.trim())) {
        (Ok(da), Ok(db)) => da == db,
        _ => a.trim() == b.trim(),
    }
}

fn snapshot_into_domain(row: commerce_supplier_snapshots::Model) -> SupplierSnapshotRecord {
    SupplierSnapshotRecord {
        id: Uuid::parse_str(&row.id).unwrap_or_else(|_| Uuid::nil()),
        supplier_account_id: Uuid::parse_str(&row.supplier_account_id)
            .unwrap_or_else(|_| Uuid::nil()),
        is_last_good: row.is_last_good,
        product_count: row.product_count,
        raw_payload_json: row.raw_payload_json,
        prices_updated_at: row.prices_updated_at.map(to_utc),
        fetched_at: to_utc(row.fetched_at),
        latency_ms: row.latency_ms,
        status: row.status,
        error_message: row.error_message,
    }
}

fn offer_into_domain(row: commerce_supplier_offers::Model) -> SupplierOfferRecord {
    SupplierOfferRecord {
        id: Uuid::parse_str(&row.id).unwrap_or_else(|_| Uuid::nil()),
        supplier_account_id: Uuid::parse_str(&row.supplier_account_id)
            .unwrap_or_else(|_| Uuid::nil()),
        external_product_id: row.external_product_id,
        name: row.name,
        description: row.description,
        category_hint: row.category_hint,
        product_classification: OfferClassification::from_str(&row.product_classification),
        wholesale_cost: row.wholesale_cost,
        wholesale_currency: row.wholesale_currency,
        reference_retail_price: row.reference_retail_price,
        stock_kind: StockKind::from_str(&row.stock_kind),
        stock_quantity: row.stock_quantity,
        duration_value: row.duration_value,
        duration_unit: row
            .duration_unit
            .as_deref()
            .and_then(DurationUnit::from_str),
        warranty_kind: row.warranty_kind,
        warranty_days: row.warranty_days,
        warranty_summary: row.warranty_summary,
        activation_mode: ActivationMode::from_str(&row.activation_mode),
        delivery_mode: row.delivery_mode,
        min_quantity: row.min_quantity,
        max_quantity: row.max_quantity,
        price_per: row.price_per,
        promotions_json: row.promotions_json,
        requirements_json: row.requirements_json,
        raw_metadata_json: row.raw_metadata_json,
        is_available: row.is_available,
        is_excluded: row.is_excluded,
        exclusion_reason: row.exclusion_reason,
        first_seen_at: to_utc(row.first_seen_at),
        last_seen_at: to_utc(row.last_seen_at),
    }
}

fn change_into_domain(row: commerce_supplier_offer_changes::Model) -> SupplierOfferChangeRecord {
    SupplierOfferChangeRecord {
        id: Uuid::parse_str(&row.id).unwrap_or_else(|_| Uuid::nil()),
        supplier_account_id: Uuid::parse_str(&row.supplier_account_id)
            .unwrap_or_else(|_| Uuid::nil()),
        supplier_offer_id: Uuid::parse_str(&row.supplier_offer_id).unwrap_or_else(|_| Uuid::nil()),
        external_product_id: row.external_product_id,
        snapshot_id: Uuid::parse_str(&row.snapshot_id).unwrap_or_else(|_| Uuid::nil()),
        change_kind: OfferChangeKind::from_str(&row.change_kind),
        previous_cost: row.previous_cost,
        new_cost: row.new_cost,
        currency: row.currency,
        previous_available: row.previous_available,
        new_available: row.new_available,
        previous_stock_quantity: row.previous_stock_quantity,
        new_stock_quantity: row.new_stock_quantity,
        detected_at: to_utc(row.detected_at),
    }
}
