use std::sync::Arc;

use chrono::Utc;
use serde::Deserialize;
use uuid::Uuid;

use crate::domain::audit::{AuditEvent, AuditRepository};
use crate::domain::commerce::{
    CommerceRepository, SupplierAccountRecord, SupplierAccountSummary, SupplierAuthMode,
    SupplierConnectionStatus, SupplierKind, SupplierOfferChangeRecord, SupplierOfferRecord,
    SupplierSecretPlaintext, SupplierSnapshotRecord,
};
use crate::error::{AppError, Result};
use crate::infrastructure::security::{SupplierSecretVault, validate_supplier_base_url};

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct CreateSupplierAccountInput {
    pub supplier_kind: SupplierKind,
    pub account_label: String,
    pub base_url: Option<String>,
    pub default_currency: Option<String>,
    pub sync_interval_secs: Option<i32>,
    pub timeout_ms: Option<i32>,
    pub enabled: Option<bool>,
    /// Optional API key provided at creation time; encrypted at rest and never returned.
    pub api_key: Option<String>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct RotateSupplierSecretInput {
    pub api_key: String,
    pub enable: Option<bool>,
}

#[derive(Debug, Deserialize, utoipa::ToSchema)]
pub struct UpdateSupplierAccountInput {
    pub account_label: Option<String>,
    pub base_url: Option<String>,
    pub default_currency: Option<String>,
    pub sync_interval_secs: Option<i32>,
    pub timeout_ms: Option<i32>,
    pub enabled: Option<bool>,
}

pub struct CommerceService {
    commerce_repo: Arc<dyn CommerceRepository>,
    audit_repo: Arc<dyn AuditRepository>,
    vault: Arc<SupplierSecretVault>,
}

impl CommerceService {
    pub fn new(
        commerce_repo: Arc<dyn CommerceRepository>,
        audit_repo: Arc<dyn AuditRepository>,
        vault: Arc<SupplierSecretVault>,
    ) -> Self {
        Self {
            commerce_repo,
            audit_repo,
            vault,
        }
    }

    pub fn vault_configured(&self) -> bool {
        self.vault.is_configured()
    }

    pub async fn create_supplier_account(
        &self,
        actor_id: Uuid,
        req: CreateSupplierAccountInput,
    ) -> Result<SupplierAccountSummary> {
        let label = validate_account_label(&req.account_label)?;
        let base_url = validate_supplier_base_url(
            req.base_url
                .as_deref()
                .unwrap_or_else(|| req.supplier_kind.default_base_url()),
        )?;
        let default_currency =
            normalize_currency(req.default_currency.as_deref().unwrap_or("USD"))?;
        let sync_interval_secs = validate_sync_interval(req.sync_interval_secs.unwrap_or(300))?;
        let timeout_ms = validate_timeout_ms(req.timeout_ms.unwrap_or(10_000))?;

        let account_id = Uuid::new_v4();
        let now = Utc::now();

        let (api_key_ciphertext, api_key_hint, encryption_key_version, has_key) =
            if let Some(raw_key) = req
                .api_key
                .as_deref()
                .map(str::trim)
                .filter(|k| !k.is_empty())
            {
                let encrypted =
                    self.vault
                        .encrypt_secret(account_id, req.supplier_kind, raw_key)?;
                (
                    Some(encrypted.ciphertext),
                    Some(encrypted.hint),
                    encrypted.key_version,
                    true,
                )
            } else {
                (None, None, self.vault.active_version(), false)
            };

        let enabled = req.enabled.unwrap_or(has_key) && has_key;
        let auth_mode: SupplierAuthMode = req.supplier_kind.default_auth_mode();

        let record = SupplierAccountRecord {
            id: account_id,
            supplier_kind: req.supplier_kind,
            account_label: label,
            base_url,
            auth_mode,
            api_key_ciphertext,
            api_key_hint,
            encryption_key_version,
            enabled,
            sync_interval_secs,
            default_currency,
            timeout_ms,
            etag: None,
            connection_status: SupplierConnectionStatus::Unconfigured,
            last_sync_at: None,
            last_success_at: None,
            last_latency_ms: None,
            last_error: None,
            rate_limit_until: None,
            wallet_balance: None,
            wallet_currency: None,
            metadata_json: None,
            created_at: now,
            updated_at: now,
        };

        self.commerce_repo.create_supplier_account(&record).await?;

        let audit = AuditEvent::new(
            "SUPPLIER_ACCOUNT_CREATED",
            "SupplierAccount",
            record.id.to_string(),
            "CREATE",
        )
        .with_actor(actor_id.to_string(), "user")
        .with_details(format!(
            "Created {} supplier account '{}' (has_key={})",
            record.supplier_kind.as_str(),
            record.account_label,
            has_key
        ));
        let _ = self.audit_repo.create(&audit).await;

        Ok(SupplierAccountSummary::from(&record))
    }

    pub async fn rotate_supplier_secret(
        &self,
        actor_id: Uuid,
        account_id: Uuid,
        req: RotateSupplierSecretInput,
    ) -> Result<SupplierAccountSummary> {
        let mut record = self
            .commerce_repo
            .find_supplier_account_by_id(account_id)
            .await?
            .ok_or_else(|| AppError::not_found("SupplierAccount", account_id.to_string()))?;

        let encrypted = self
            .vault
            .encrypt_secret(record.id, record.supplier_kind, &req.api_key)?;
        record.api_key_ciphertext = Some(encrypted.ciphertext);
        record.api_key_hint = Some(encrypted.hint);
        record.encryption_key_version = encrypted.key_version;
        if let Some(enable) = req.enable {
            record.enabled = enable;
        }
        record.last_error = None;
        record.updated_at = Utc::now();

        self.commerce_repo.update_supplier_account(&record).await?;

        let audit = AuditEvent::new(
            "SUPPLIER_KEY_ROTATED",
            "SupplierAccount",
            record.id.to_string(),
            "ROTATE_KEY",
        )
        .with_actor(actor_id.to_string(), "user")
        .with_details(format!(
            "Rotated encrypted API key for {} account '{}' (hint={}, key_version={})",
            record.supplier_kind.as_str(),
            record.account_label,
            record.api_key_hint.as_deref().unwrap_or("none"),
            record.encryption_key_version
        ));
        let _ = self.audit_repo.create(&audit).await;

        Ok(SupplierAccountSummary::from(&record))
    }

    pub async fn revoke_supplier_secret(
        &self,
        actor_id: Uuid,
        account_id: Uuid,
    ) -> Result<SupplierAccountSummary> {
        let mut record = self
            .commerce_repo
            .find_supplier_account_by_id(account_id)
            .await?
            .ok_or_else(|| AppError::not_found("SupplierAccount", account_id.to_string()))?;

        record.api_key_ciphertext = None;
        record.api_key_hint = None;
        record.enabled = false;
        record.connection_status = SupplierConnectionStatus::Unconfigured;
        record.updated_at = Utc::now();

        self.commerce_repo.update_supplier_account(&record).await?;

        let audit = AuditEvent::new(
            "SUPPLIER_KEY_REVOKED",
            "SupplierAccount",
            record.id.to_string(),
            "REVOKE_KEY",
        )
        .with_actor(actor_id.to_string(), "user")
        .with_details(format!(
            "Revoked API key and disabled {} account '{}'",
            record.supplier_kind.as_str(),
            record.account_label
        ));
        let _ = self.audit_repo.create(&audit).await;

        Ok(SupplierAccountSummary::from(&record))
    }

    pub async fn list_supplier_accounts(&self) -> Result<Vec<SupplierAccountSummary>> {
        let records = self.commerce_repo.list_supplier_accounts().await?;
        let offers = self.commerce_repo.list_offers(None, true, 50_000).await?;
        let mut by_account: std::collections::HashMap<Uuid, Vec<&SupplierOfferRecord>> =
            std::collections::HashMap::new();
        for offer in &offers {
            by_account
                .entry(offer.supplier_account_id)
                .or_default()
                .push(offer);
        }
        Ok(records
            .iter()
            .map(|record| {
                let summary = SupplierAccountSummary::from(record);
                match by_account.get(&record.id) {
                    Some(account_offers) => summary.with_offer_metrics(account_offers.iter().copied()),
                    None => summary,
                }
            })
            .collect())
    }

    pub async fn list_offers(
        &self,
        account_id: Option<Uuid>,
        include_excluded: bool,
        limit: u64,
    ) -> Result<Vec<SupplierOfferRecord>> {
        self.commerce_repo
            .list_offers(account_id, include_excluded, limit.clamp(1, 5000))
            .await
    }

    pub async fn list_snapshots_by_account(
        &self,
        account_id: Uuid,
        limit: u64,
    ) -> Result<Vec<SupplierSnapshotRecord>> {
        self.commerce_repo
            .list_snapshots_by_account(account_id, limit.clamp(1, 50))
            .await
    }

    pub async fn list_offer_changes(
        &self,
        account_id: Option<Uuid>,
        limit: u64,
    ) -> Result<Vec<SupplierOfferChangeRecord>> {
        self.commerce_repo
            .list_offer_changes(account_id, limit.clamp(1, 500))
            .await
    }

    pub async fn update_supplier_account(
        &self,
        actor_id: Uuid,
        account_id: Uuid,
        req: UpdateSupplierAccountInput,
    ) -> Result<SupplierAccountSummary> {
        let mut record = self
            .commerce_repo
            .find_supplier_account_by_id(account_id)
            .await?
            .ok_or_else(|| AppError::not_found("SupplierAccount", account_id.to_string()))?;

        if let Some(label) = req.account_label {
            record.account_label = validate_account_label(&label)?;
        }
        if let Some(url) = req.base_url {
            record.base_url = validate_supplier_base_url(&url)?;
        }
        if let Some(cur) = req.default_currency {
            record.default_currency = normalize_currency(&cur)?;
        }
        if let Some(interval) = req.sync_interval_secs {
            record.sync_interval_secs = validate_sync_interval(interval)?;
        }
        if let Some(timeout) = req.timeout_ms {
            record.timeout_ms = validate_timeout_ms(timeout)?;
        }
        if let Some(enable) = req.enabled {
            if enable && record.api_key_ciphertext.is_none() {
                return Err(AppError::validation(
                    "Cannot enable supplier account before storing an encrypted API key",
                ));
            }
            record.enabled = enable;
        }
        record.updated_at = Utc::now();

        self.commerce_repo.update_supplier_account(&record).await?;

        let audit = AuditEvent::new(
            "SUPPLIER_ACCOUNT_UPDATED",
            "SupplierAccount",
            record.id.to_string(),
            "UPDATE",
        )
        .with_actor(actor_id.to_string(), "user")
        .with_details(format!(
            "Updated {} account '{}' (enabled={}, interval={}s)",
            record.supplier_kind.as_str(),
            record.account_label,
            record.enabled,
            record.sync_interval_secs
        ));
        let _ = self.audit_repo.create(&audit).await;

        Ok(SupplierAccountSummary::from(&record))
    }

    pub async fn delete_supplier_account(&self, actor_id: Uuid, account_id: Uuid) -> Result<()> {
        let record = self
            .commerce_repo
            .find_supplier_account_by_id(account_id)
            .await?
            .ok_or_else(|| AppError::not_found("SupplierAccount", account_id.to_string()))?;

        self.commerce_repo
            .delete_supplier_account(account_id)
            .await?;

        let audit = AuditEvent::new(
            "SUPPLIER_ACCOUNT_DELETED",
            "SupplierAccount",
            account_id.to_string(),
            "DELETE",
        )
        .with_actor(actor_id.to_string(), "user")
        .with_details(format!(
            "Deleted {} account '{}'",
            record.supplier_kind.as_str(),
            record.account_label
        ));
        let _ = self.audit_repo.create(&audit).await;
        Ok(())
    }

    pub async fn reset_supplier_cooldown(
        &self,
        actor_id: Uuid,
        account_id: Uuid,
    ) -> Result<SupplierAccountSummary> {
        let mut record = self
            .commerce_repo
            .find_supplier_account_by_id(account_id)
            .await?
            .ok_or_else(|| AppError::not_found("SupplierAccount", account_id.to_string()))?;

        record.rate_limit_until = None;
        if record.connection_status == SupplierConnectionStatus::RateLimited {
            record.connection_status = if record.last_success_at.is_some() {
                SupplierConnectionStatus::Degraded
            } else {
                SupplierConnectionStatus::Unconfigured
            };
        }
        record.updated_at = Utc::now();
        self.commerce_repo.update_supplier_account(&record).await?;

        let audit = AuditEvent::new(
            "SUPPLIER_COOLDOWN_RESET",
            "SupplierAccount",
            record.id.to_string(),
            "RESET_COOLDOWN",
        )
        .with_actor(actor_id.to_string(), "user")
        .with_details(format!(
            "Reset rate-limit cooldown for {} account '{}'",
            record.supplier_kind.as_str(),
            record.account_label
        ));
        let _ = self.audit_repo.create(&audit).await;

        Ok(SupplierAccountSummary::from(&record))
    }

    pub async fn decrypt_secret_for_read_only_sync(
        &self,
        account: &SupplierAccountRecord,
    ) -> Result<SupplierSecretPlaintext> {
        let ciphertext = account.api_key_ciphertext.as_deref().ok_or_else(|| {
            AppError::validation("Supplier account has no encrypted API key configured")
        })?;
        self.vault
            .decrypt_secret(account.id, account.supplier_kind, ciphertext)
    }
}

fn validate_account_label(raw: &str) -> Result<String> {
    let trimmed = raw.trim();
    if trimmed.is_empty() || trimmed.chars().count() > 80 {
        return Err(AppError::validation(
            "Supplier account label must contain 1 to 80 characters",
        ));
    }
    Ok(trimmed.to_owned())
}

fn normalize_currency(raw: &str) -> Result<String> {
    let code = raw.trim().to_ascii_uppercase();
    if code.len() < 3 || code.len() > 6 || !code.chars().all(|c| c.is_ascii_alphabetic()) {
        return Err(AppError::validation("Invalid supplier currency code"));
    }
    Ok(code)
}

fn validate_sync_interval(secs: i32) -> Result<i32> {
    if !(15..=86_400).contains(&secs) {
        return Err(AppError::validation(
            "Sync interval must be between 15 and 86400 seconds",
        ));
    }
    Ok(secs)
}

fn validate_timeout_ms(ms: i32) -> Result<i32> {
    if !(500..=60_000).contains(&ms) {
        return Err(AppError::validation(
            "Timeout must be between 500 and 60000 milliseconds",
        ));
    }
    Ok(ms)
}

#[cfg(test)]
pub(crate) mod tests {
    use super::*;
    use crate::domain::commerce::{
        CanonicalPackageRecord, CanonicalProductRecord, CatalogSyncDiffSummary,
        FxRateHistoryRecord, FxRateRecord, NormalizedSupplierOffer, OfferChangeKind,
        PackageSupplierLinkRecord, PackageSupplierLinkRole, PricingRuleRecord,
        PublishedSnapshotRecord, StockKind, SupplierOfferChangeRecord, SupplierOfferRecord,
        SupplierSnapshotRecord,
    };
    use std::collections::{HashMap, HashSet};
    use std::sync::Mutex;

    pub(crate) struct InMemoryCommerceRepo {
        pub(crate) accounts: Mutex<Vec<SupplierAccountRecord>>,
        pub(crate) snapshots: Mutex<Vec<SupplierSnapshotRecord>>,
        pub(crate) offers: Mutex<Vec<SupplierOfferRecord>>,
        pub(crate) changes: Mutex<Vec<SupplierOfferChangeRecord>>,
        pub(crate) fx_rates: Mutex<Vec<FxRateRecord>>,
        pub(crate) fx_history: Mutex<Vec<FxRateHistoryRecord>>,
        pub(crate) pricing_rules: Mutex<Vec<PricingRuleRecord>>,
        pub(crate) products: Mutex<Vec<CanonicalProductRecord>>,
        pub(crate) packages: Mutex<Vec<CanonicalPackageRecord>>,
        pub(crate) links: Mutex<Vec<PackageSupplierLinkRecord>>,
        pub(crate) published: Mutex<Vec<PublishedSnapshotRecord>>,
    }

    impl InMemoryCommerceRepo {
        pub(crate) fn new() -> Self {
            Self {
                accounts: Mutex::new(Vec::new()),
                snapshots: Mutex::new(Vec::new()),
                offers: Mutex::new(Vec::new()),
                changes: Mutex::new(Vec::new()),
                fx_rates: Mutex::new(Vec::new()),
                fx_history: Mutex::new(Vec::new()),
                pricing_rules: Mutex::new(Vec::new()),
                products: Mutex::new(Vec::new()),
                packages: Mutex::new(Vec::new()),
                links: Mutex::new(Vec::new()),
                published: Mutex::new(Vec::new()),
            }
        }
    }

    #[async_trait::async_trait]
    impl CommerceRepository for InMemoryCommerceRepo {
        async fn create_supplier_account(&self, account: &SupplierAccountRecord) -> Result<()> {
            self.accounts.lock().unwrap().push(account.clone());
            Ok(())
        }

        async fn find_supplier_account_by_id(
            &self,
            id: Uuid,
        ) -> Result<Option<SupplierAccountRecord>> {
            Ok(self
                .accounts
                .lock()
                .unwrap()
                .iter()
                .find(|a| a.id == id)
                .cloned())
        }

        async fn list_supplier_accounts(&self) -> Result<Vec<SupplierAccountRecord>> {
            Ok(self.accounts.lock().unwrap().clone())
        }

        async fn update_supplier_account(&self, account: &SupplierAccountRecord) -> Result<()> {
            let mut guard = self.accounts.lock().unwrap();
            let slot = guard
                .iter_mut()
                .find(|a| a.id == account.id)
                .ok_or_else(|| AppError::not_found("SupplierAccount", account.id.to_string()))?;
            *slot = account.clone();
            Ok(())
        }

        async fn delete_supplier_account(&self, id: Uuid) -> Result<()> {
            self.accounts.lock().unwrap().retain(|a| a.id != id);
            Ok(())
        }

        async fn list_offers_by_account(
            &self,
            account_id: Uuid,
        ) -> Result<Vec<SupplierOfferRecord>> {
            Ok(self
                .offers
                .lock()
                .unwrap()
                .iter()
                .filter(|o| o.supplier_account_id == account_id)
                .cloned()
                .collect())
        }

        async fn list_offers(
            &self,
            account_id: Option<Uuid>,
            include_excluded: bool,
            limit: u64,
        ) -> Result<Vec<SupplierOfferRecord>> {
            Ok(self
                .offers
                .lock()
                .unwrap()
                .iter()
                .filter(|o| account_id.is_none_or(|id| o.supplier_account_id == id))
                .filter(|o| include_excluded || !o.is_excluded)
                .take(limit as usize)
                .cloned()
                .collect())
        }

        async fn find_last_good_snapshot(
            &self,
            account_id: Uuid,
        ) -> Result<Option<SupplierSnapshotRecord>> {
            Ok(self
                .snapshots
                .lock()
                .unwrap()
                .iter()
                .filter(|s| s.supplier_account_id == account_id && s.is_last_good)
                .max_by_key(|s| s.fetched_at)
                .cloned())
        }

        async fn list_snapshots_by_account(
            &self,
            account_id: Uuid,
            limit: u64,
        ) -> Result<Vec<SupplierSnapshotRecord>> {
            let mut items: Vec<_> = self
                .snapshots
                .lock()
                .unwrap()
                .iter()
                .filter(|s| s.supplier_account_id == account_id)
                .cloned()
                .collect();
            items.sort_by(|a, b| b.fetched_at.cmp(&a.fetched_at));
            items.truncate(limit as usize);
            Ok(items)
        }

        async fn list_offer_changes(
            &self,
            account_id: Option<Uuid>,
            limit: u64,
        ) -> Result<Vec<SupplierOfferChangeRecord>> {
            let mut items: Vec<_> = self
                .changes
                .lock()
                .unwrap()
                .iter()
                .filter(|c| account_id.is_none_or(|id| c.supplier_account_id == id))
                .cloned()
                .collect();
            items.sort_by(|a, b| b.detected_at.cmp(&a.detected_at));
            items.truncate(limit as usize);
            Ok(items)
        }

        async fn record_failed_sync(
            &self,
            account: &SupplierAccountRecord,
            snapshot: &SupplierSnapshotRecord,
        ) -> Result<()> {
            self.update_supplier_account(account).await?;
            let mut snap = snapshot.clone();
            snap.is_last_good = false;
            self.snapshots.lock().unwrap().push(snap);
            Ok(())
        }

        async fn record_not_modified_sync(
            &self,
            account: &SupplierAccountRecord,
            snapshot: &SupplierSnapshotRecord,
        ) -> Result<()> {
            self.update_supplier_account(account).await?;
            let mut snap = snapshot.clone();
            snap.is_last_good = false;
            self.snapshots.lock().unwrap().push(snap);
            Ok(())
        }

        async fn apply_healthy_catalog_sync(
            &self,
            account: &SupplierAccountRecord,
            snapshot: &SupplierSnapshotRecord,
            offers: &[NormalizedSupplierOffer],
            detected_at: chrono::DateTime<Utc>,
        ) -> Result<CatalogSyncDiffSummary> {
            self.update_supplier_account(account).await?;
            {
                let mut snaps = self.snapshots.lock().unwrap();
                for s in snaps.iter_mut() {
                    if s.supplier_account_id == account.id {
                        s.is_last_good = false;
                    }
                }
                let mut good = snapshot.clone();
                good.is_last_good = true;
                snaps.push(good);
            }

            let mut stored_offers = self.offers.lock().unwrap();
            let mut by_ext: HashMap<String, usize> = stored_offers
                .iter()
                .enumerate()
                .filter(|(_, o)| o.supplier_account_id == account.id)
                .map(|(idx, o)| (o.external_product_id.clone(), idx))
                .collect();
            let mut seen = HashSet::new();
            let mut summary = CatalogSyncDiffSummary::default();
            let mut changes = self.changes.lock().unwrap();

            for off in offers {
                if !seen.insert(off.external_product_id.clone()) {
                    continue;
                }
                summary.offers_total += 1;
                if off.is_available && !off.is_excluded {
                    summary.offers_available += 1;
                }
                if off.is_excluded {
                    summary.offers_excluded += 1;
                }

                if let Some(idx) = by_ext.remove(&off.external_product_id) {
                    let prev = &mut stored_offers[idx];
                    let cost_changed = prev.wholesale_cost != off.wholesale_cost;
                    let avail_changed = prev.is_available != off.is_available;
                    let kind = if prev.stock_kind == StockKind::Removed {
                        summary.restored_count += 1;
                        Some(OfferChangeKind::Restored)
                    } else if cost_changed && avail_changed {
                        summary.price_changed_count += 1;
                        summary.availability_changed_count += 1;
                        Some(OfferChangeKind::PriceAndAvailabilityChanged)
                    } else if cost_changed {
                        summary.price_changed_count += 1;
                        Some(OfferChangeKind::PriceChanged)
                    } else if avail_changed || prev.stock_quantity != off.stock_quantity {
                        summary.availability_changed_count += 1;
                        Some(OfferChangeKind::AvailabilityChanged)
                    } else {
                        None
                    };

                    if let Some(change_kind) = kind {
                        changes.push(SupplierOfferChangeRecord {
                            id: Uuid::new_v4(),
                            supplier_account_id: account.id,
                            supplier_offer_id: prev.id,
                            external_product_id: off.external_product_id.clone(),
                            snapshot_id: snapshot.id,
                            change_kind,
                            previous_cost: Some(prev.wholesale_cost.clone()),
                            new_cost: Some(off.wholesale_cost.clone()),
                            currency: off.wholesale_currency.clone(),
                            previous_available: Some(prev.is_available),
                            new_available: Some(off.is_available),
                            previous_stock_quantity: prev.stock_quantity,
                            new_stock_quantity: off.stock_quantity,
                            detected_at,
                        });
                    }

                    prev.name = off.name.clone();
                    prev.wholesale_cost = off.wholesale_cost.clone();
                    prev.wholesale_currency = off.wholesale_currency.clone();
                    prev.stock_kind = off.stock_kind;
                    prev.stock_quantity = off.stock_quantity;
                    prev.is_available = off.is_available;
                    prev.is_excluded = off.is_excluded;
                    prev.exclusion_reason = off.exclusion_reason.clone();
                    prev.last_seen_at = detected_at;
                } else {
                    let offer_id = Uuid::new_v4();
                    stored_offers.push(SupplierOfferRecord {
                        id: offer_id,
                        supplier_account_id: account.id,
                        external_product_id: off.external_product_id.clone(),
                        name: off.name.clone(),
                        description: off.description.clone(),
                        category_hint: off.category_hint.clone(),
                        product_classification: off.product_classification,
                        wholesale_cost: off.wholesale_cost.clone(),
                        wholesale_currency: off.wholesale_currency.clone(),
                        reference_retail_price: off.reference_retail_price.clone(),
                        stock_kind: off.stock_kind,
                        stock_quantity: off.stock_quantity,
                        duration_value: off.duration_value,
                        duration_unit: off.duration_unit,
                        warranty_kind: off.warranty_kind.clone(),
                        warranty_days: off.warranty_days,
                        warranty_summary: off.warranty_summary.clone(),
                        activation_mode: off.activation_mode,
                        delivery_mode: off.delivery_mode.clone(),
                        min_quantity: off.min_quantity,
                        max_quantity: off.max_quantity,
                        price_per: off.price_per,
                        promotions_json: off.promotions_json.clone(),
                        requirements_json: off.requirements_json.clone(),
                        raw_metadata_json: off.raw_metadata_json.clone(),
                        is_available: off.is_available,
                        is_excluded: off.is_excluded,
                        exclusion_reason: off.exclusion_reason.clone(),
                        first_seen_at: detected_at,
                        last_seen_at: detected_at,
                    });
                    summary.created_count += 1;
                    changes.push(SupplierOfferChangeRecord {
                        id: Uuid::new_v4(),
                        supplier_account_id: account.id,
                        supplier_offer_id: offer_id,
                        external_product_id: off.external_product_id.clone(),
                        snapshot_id: snapshot.id,
                        change_kind: OfferChangeKind::Created,
                        previous_cost: None,
                        new_cost: Some(off.wholesale_cost.clone()),
                        currency: off.wholesale_currency.clone(),
                        previous_available: None,
                        new_available: Some(off.is_available),
                        previous_stock_quantity: None,
                        new_stock_quantity: off.stock_quantity,
                        detected_at,
                    });
                }
            }

            for (_ext, idx) in by_ext {
                let vanished = &mut stored_offers[idx];
                if vanished.stock_kind == StockKind::Removed {
                    continue;
                }
                summary.removed_count += 1;
                changes.push(SupplierOfferChangeRecord {
                    id: Uuid::new_v4(),
                    supplier_account_id: account.id,
                    supplier_offer_id: vanished.id,
                    external_product_id: vanished.external_product_id.clone(),
                    snapshot_id: snapshot.id,
                    change_kind: OfferChangeKind::Removed,
                    previous_cost: Some(vanished.wholesale_cost.clone()),
                    new_cost: None,
                    currency: vanished.wholesale_currency.clone(),
                    previous_available: Some(vanished.is_available),
                    new_available: Some(false),
                    previous_stock_quantity: vanished.stock_quantity,
                    new_stock_quantity: Some(0),
                    detected_at,
                });
                vanished.stock_kind = StockKind::Removed;
                vanished.stock_quantity = Some(0);
                vanished.is_available = false;
                vanished.last_seen_at = detected_at;
            }

            Ok(summary)
        }

        async fn find_offer_by_id(&self, id: Uuid) -> Result<Option<SupplierOfferRecord>> {
            Ok(self
                .offers
                .lock()
                .unwrap()
                .iter()
                .find(|o| o.id == id)
                .cloned())
        }

        async fn list_fx_rates(&self) -> Result<Vec<FxRateRecord>> {
            Ok(self.fx_rates.lock().unwrap().clone())
        }

        async fn upsert_fx_rate(&self, rate: &FxRateRecord) -> Result<FxRateRecord> {
            let mut guard = self.fx_rates.lock().unwrap();
            let mut previous_rate: Option<String> = None;
            let saved = if let Some(existing) = guard.iter_mut().find(|r| {
                r.from_currency == rate.from_currency && r.to_currency == rate.to_currency
            }) {
                previous_rate = Some(existing.rate.clone());
                existing.rate = rate.rate.clone();
                existing.is_active = rate.is_active;
                existing.notes = rate.notes.clone();
                existing.updated_by = rate.updated_by.clone();
                existing.effective_at = rate.effective_at;
                existing.updated_at = rate.updated_at;
                existing.clone()
            } else {
                guard.push(rate.clone());
                rate.clone()
            };
            drop(guard);
            self.fx_history.lock().unwrap().push(FxRateHistoryRecord {
                id: Uuid::new_v4(),
                fx_rate_id: saved.id,
                from_currency: saved.from_currency.clone(),
                to_currency: saved.to_currency.clone(),
                previous_rate,
                new_rate: saved.rate.clone(),
                is_active: saved.is_active,
                notes: saved.notes.clone(),
                changed_by: saved.updated_by.clone(),
                effective_at: saved.effective_at,
                recorded_at: Utc::now(),
            });
            Ok(saved)
        }

        async fn delete_fx_rate(&self, id: Uuid) -> Result<()> {
            self.fx_rates.lock().unwrap().retain(|r| r.id != id);
            Ok(())
        }

        async fn list_fx_rate_history(&self, limit: u64) -> Result<Vec<FxRateHistoryRecord>> {
            let mut items = self.fx_history.lock().unwrap().clone();
            items.sort_by(|a, b| b.recorded_at.cmp(&a.recorded_at));
            items.truncate(limit as usize);
            Ok(items)
        }

        async fn list_pricing_rules(&self) -> Result<Vec<PricingRuleRecord>> {
            Ok(self.pricing_rules.lock().unwrap().clone())
        }

        async fn upsert_pricing_rule(&self, rule: &PricingRuleRecord) -> Result<PricingRuleRecord> {
            let mut guard = self.pricing_rules.lock().unwrap();
            if let Some(existing) = guard.iter_mut().find(|r| {
                r.scope_type == rule.scope_type
                    && r.scope_target_id == rule.scope_target_id
                    && r.display_currency == rule.display_currency
            }) {
                let preserved_id = existing.id;
                let created_at = existing.created_at;
                *existing = rule.clone();
                existing.id = preserved_id;
                existing.created_at = created_at;
                return Ok(existing.clone());
            }
            guard.push(rule.clone());
            Ok(rule.clone())
        }

        async fn delete_pricing_rule(&self, id: Uuid) -> Result<()> {
            self.pricing_rules.lock().unwrap().retain(|r| r.id != id);
            Ok(())
        }

        async fn list_canonical_products(&self) -> Result<Vec<CanonicalProductRecord>> {
            Ok(self.products.lock().unwrap().clone())
        }

        async fn find_canonical_product_by_id(
            &self,
            id: Uuid,
        ) -> Result<Option<CanonicalProductRecord>> {
            Ok(self
                .products
                .lock()
                .unwrap()
                .iter()
                .find(|p| p.id == id)
                .cloned())
        }

        async fn create_canonical_product(&self, product: &CanonicalProductRecord) -> Result<()> {
            self.products.lock().unwrap().push(product.clone());
            Ok(())
        }

        async fn update_canonical_product(&self, product: &CanonicalProductRecord) -> Result<()> {
            let mut guard = self.products.lock().unwrap();
            let slot = guard
                .iter_mut()
                .find(|p| p.id == product.id)
                .ok_or_else(|| AppError::not_found("CanonicalProduct", product.id.to_string()))?;
            *slot = product.clone();
            Ok(())
        }

        async fn delete_canonical_product(&self, id: Uuid) -> Result<()> {
            self.products.lock().unwrap().retain(|p| p.id != id);
            self.packages
                .lock()
                .unwrap()
                .retain(|pkg| pkg.canonical_product_id != id);
            Ok(())
        }

        async fn list_canonical_packages(&self) -> Result<Vec<CanonicalPackageRecord>> {
            Ok(self.packages.lock().unwrap().clone())
        }

        async fn find_canonical_package_by_id(
            &self,
            id: Uuid,
        ) -> Result<Option<CanonicalPackageRecord>> {
            Ok(self
                .packages
                .lock()
                .unwrap()
                .iter()
                .find(|p| p.id == id)
                .cloned())
        }

        async fn create_canonical_package(&self, package: &CanonicalPackageRecord) -> Result<()> {
            self.packages.lock().unwrap().push(package.clone());
            Ok(())
        }

        async fn update_canonical_package(&self, package: &CanonicalPackageRecord) -> Result<()> {
            let mut guard = self.packages.lock().unwrap();
            let slot = guard
                .iter_mut()
                .find(|p| p.id == package.id)
                .ok_or_else(|| AppError::not_found("CanonicalPackage", package.id.to_string()))?;
            *slot = package.clone();
            Ok(())
        }

        async fn delete_canonical_package(&self, id: Uuid) -> Result<()> {
            self.packages.lock().unwrap().retain(|p| p.id != id);
            self.links
                .lock()
                .unwrap()
                .retain(|l| l.canonical_package_id != id);
            Ok(())
        }

        async fn list_package_supplier_links(&self) -> Result<Vec<PackageSupplierLinkRecord>> {
            Ok(self.links.lock().unwrap().clone())
        }

        async fn find_package_supplier_link_by_id(
            &self,
            id: Uuid,
        ) -> Result<Option<PackageSupplierLinkRecord>> {
            Ok(self
                .links
                .lock()
                .unwrap()
                .iter()
                .find(|l| l.id == id)
                .cloned())
        }

        async fn upsert_package_supplier_link(
            &self,
            link: &PackageSupplierLinkRecord,
        ) -> Result<PackageSupplierLinkRecord> {
            let mut guard = self.links.lock().unwrap();
            if link.role == PackageSupplierLinkRole::Primary && link.is_active {
                for l in guard.iter_mut() {
                    if l.canonical_package_id == link.canonical_package_id
                        && l.role == PackageSupplierLinkRole::Primary
                    {
                        l.role = PackageSupplierLinkRole::Backup;
                    }
                }
            }
            if let Some(existing) = guard.iter_mut().find(|l| {
                l.canonical_package_id == link.canonical_package_id
                    && l.supplier_offer_id == link.supplier_offer_id
            }) {
                existing.role = link.role;
                existing.priority = link.priority;
                existing.is_active = link.is_active;
                existing.notes = link.notes.clone();
                existing.updated_at = link.updated_at;
                return Ok(existing.clone());
            }
            guard.push(link.clone());
            Ok(link.clone())
        }

        async fn update_package_supplier_link(
            &self,
            link: &PackageSupplierLinkRecord,
        ) -> Result<()> {
            let mut guard = self.links.lock().unwrap();
            if link.role == PackageSupplierLinkRole::Primary && link.is_active {
                for l in guard.iter_mut() {
                    if l.canonical_package_id == link.canonical_package_id
                        && l.id != link.id
                        && l.role == PackageSupplierLinkRole::Primary
                    {
                        l.role = PackageSupplierLinkRole::Backup;
                    }
                }
            }
            let slot = guard
                .iter_mut()
                .find(|l| l.id == link.id)
                .ok_or_else(|| AppError::not_found("PackageSupplierLink", link.id.to_string()))?;
            *slot = link.clone();
            Ok(())
        }

        async fn delete_package_supplier_link(&self, id: Uuid) -> Result<()> {
            self.links.lock().unwrap().retain(|l| l.id != id);
            Ok(())
        }

        async fn find_active_published_snapshot(&self) -> Result<Option<PublishedSnapshotRecord>> {
            Ok(self
                .published
                .lock()
                .unwrap()
                .iter()
                .find(|s| s.is_active)
                .cloned())
        }

        async fn list_published_snapshots(
            &self,
            limit: u64,
        ) -> Result<Vec<PublishedSnapshotRecord>> {
            let mut items = self.published.lock().unwrap().clone();
            items.sort_by(|a, b| b.version.cmp(&a.version));
            items.truncate(limit as usize);
            Ok(items)
        }

        async fn find_published_snapshot_by_version(
            &self,
            version: i64,
        ) -> Result<Option<PublishedSnapshotRecord>> {
            Ok(self
                .published
                .lock()
                .unwrap()
                .iter()
                .find(|s| s.version == version)
                .cloned())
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
            let mut guard = self.published.lock().unwrap();
            let next_ver = guard.iter().map(|s| s.version).max().unwrap_or(0) + 1;
            for item in guard.iter_mut() {
                if item.is_active {
                    item.is_active = false;
                    item.status = "archived".to_owned();
                }
            }
            let snap = PublishedSnapshotRecord {
                id: Uuid::new_v4(),
                version: next_ver,
                status: "published".to_owned(),
                is_active: true,
                catalog_payload_json,
                diff_summary_json,
                pricing_snapshot_json,
                notes,
                published_by,
                published_at: Utc::now(),
                rolled_back_from_version,
            };
            guard.push(snap.clone());
            Ok(snap)
        }
    }

    pub(crate) struct InMemoryAuditRepo {
        pub(crate) events: Mutex<Vec<AuditEvent>>,
    }

    impl InMemoryAuditRepo {
        pub(crate) fn new() -> Self {
            Self {
                events: Mutex::new(Vec::new()),
            }
        }
    }

    #[async_trait::async_trait]
    impl AuditRepository for InMemoryAuditRepo {
        async fn create(&self, event: &AuditEvent) -> Result<()> {
            self.events.lock().unwrap().push(event.clone());
            Ok(())
        }
        async fn list_by_application(&self, _: Uuid, _: i64, _: i64) -> Result<Vec<AuditEvent>> {
            Ok(vec![])
        }
        async fn list_by_customer(&self, _: Uuid, _: i64, _: i64) -> Result<Vec<AuditEvent>> {
            Ok(vec![])
        }
        async fn list_by_resource(
            &self,
            _: &str,
            _: &str,
            _: i64,
            _: i64,
        ) -> Result<Vec<AuditEvent>> {
            Ok(vec![])
        }
        async fn list_recent(&self, _: i64, _: i64) -> Result<Vec<AuditEvent>> {
            Ok(self.events.lock().unwrap().clone())
        }
    }

    const TEST_KEY: &str = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

    #[tokio::test]
    async fn supplier_account_lifecycle_encrypts_secrets_and_audits_without_leaking() {
        let repo = Arc::new(InMemoryCommerceRepo::new());
        let audit_repo = Arc::new(InMemoryAuditRepo::new());
        let vault =
            Arc::new(SupplierSecretVault::from_env_values(Some(TEST_KEY), 1, None).unwrap());
        let service = CommerceService::new(repo.clone(), audit_repo.clone(), vault);
        let admin_id = Uuid::new_v4();
        let raw_secret = "tgb_super_secret_test_value_1234";

        let summary = service
            .create_supplier_account(
                admin_id,
                CreateSupplierAccountInput {
                    supplier_kind: SupplierKind::Canboso,
                    account_label: "Canboso Main".to_owned(),
                    base_url: None,
                    default_currency: Some("USD".to_owned()),
                    sync_interval_secs: Some(120),
                    timeout_ms: Some(8000),
                    enabled: Some(true),
                    api_key: Some(raw_secret.to_owned()),
                },
            )
            .await
            .unwrap();

        assert!(summary.has_api_key);
        assert_eq!(summary.api_key_hint.as_deref(), Some("tgb_••••1234"));
        let summary_json = serde_json::to_string(&summary).unwrap();
        assert!(!summary_json.contains(raw_secret));

        let stored = repo
            .find_supplier_account_by_id(summary.id)
            .await
            .unwrap()
            .unwrap();
        assert!(stored.api_key_ciphertext.is_some());
        assert!(
            !stored
                .api_key_ciphertext
                .as_ref()
                .unwrap()
                .contains(raw_secret)
        );

        let decrypted = service
            .decrypt_secret_for_read_only_sync(&stored)
            .await
            .unwrap();
        assert_eq!(decrypted.expose(), raw_secret);

        let rotated = service
            .rotate_supplier_secret(
                admin_id,
                summary.id,
                RotateSupplierSecretInput {
                    api_key: "tgb_rotated_secret_value_5678".to_owned(),
                    enable: Some(true),
                },
            )
            .await
            .unwrap();
        assert_eq!(rotated.api_key_hint.as_deref(), Some("tgb_••••5678"));

        let revoked = service
            .revoke_supplier_secret(admin_id, summary.id)
            .await
            .unwrap();
        assert!(!revoked.has_api_key);
        assert!(!revoked.enabled);

        let events = audit_repo.list_recent(10, 0).await.unwrap();
        assert_eq!(events.len(), 3);
        for ev in &events {
            let details = ev.details.as_deref().unwrap_or("");
            assert!(!details.contains(raw_secret));
            assert!(!details.contains("tgb_rotated_secret_value_5678"));
        }
    }

    #[tokio::test]
    async fn rejects_unencrypted_storage_and_insecure_supplier_urls() {
        let repo = Arc::new(InMemoryCommerceRepo::new());
        let audit_repo = Arc::new(InMemoryAuditRepo::new());
        let vault = Arc::new(SupplierSecretVault::unconfigured());
        let service = CommerceService::new(repo, audit_repo, vault);

        let err_no_key = service
            .create_supplier_account(
                Uuid::new_v4(),
                CreateSupplierAccountInput {
                    supplier_kind: SupplierKind::Canboso,
                    account_label: "Canboso Blocked".to_owned(),
                    base_url: None,
                    default_currency: None,
                    sync_interval_secs: None,
                    timeout_ms: None,
                    enabled: None,
                    api_key: Some("tgb_test_secret_1234".to_owned()),
                },
            )
            .await;
        assert!(err_no_key.is_err());

        let err_bad_url = service
            .create_supplier_account(
                Uuid::new_v4(),
                CreateSupplierAccountInput {
                    supplier_kind: SupplierKind::Canboso,
                    account_label: "Canboso Bad URL".to_owned(),
                    base_url: Some("https://canboso.com?key=leaked".to_owned()),
                    default_currency: None,
                    sync_interval_secs: None,
                    timeout_ms: None,
                    enabled: Some(false),
                    api_key: None,
                },
            )
            .await;
        assert!(err_bad_url.is_err());
    }
}
