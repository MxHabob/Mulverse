use std::collections::{HashMap, HashSet};
use std::str::FromStr;
use std::sync::Arc;
use std::time::{Duration, Instant};

use chrono::{DateTime, Duration as ChronoDuration, Utc};
use futures_util::stream::{self, StreamExt};
use rust_decimal::Decimal;
use tokio::sync::{Mutex, RwLock};
use uuid::Uuid;

use crate::domain::audit::{AuditEvent, AuditRepository};
use crate::domain::commerce::{
    CommerceRepository, NormalizedSupplierOffer, StockKind, SupplierAccountRecord,
    SupplierAccountSummary, SupplierConnectionStatus, SupplierOfferRecord, SupplierSecretPlaintext,
    SupplierSnapshotRecord, SyncAccountResult, SyncOutcomeStatus, TestSupplierConnectionInput,
    TestSupplierConnectionResult,
};
use crate::error::{AppError, Result};
use crate::infrastructure::security::{
    SupplierSecretVault, redact_secrets, validate_supplier_base_url,
};
use crate::infrastructure::suppliers::transport::{SupplierHttpTransport, SupplierRequestContext};
use crate::infrastructure::suppliers::{SupplierAdapterRegistry, SupplierFetchOutcome};

const MAX_CONCURRENT_SUPPLIER_SYNCS: usize = 4;

/// In-memory SWR cached view of a supplier's healthy catalog & connection telemetry.
#[derive(Debug, Clone)]
pub struct CachedSupplierCatalog {
    pub account: SupplierAccountSummary,
    pub offers: Vec<SupplierOfferRecord>,
    pub fetched_at: DateTime<Utc>,
    pub prices_updated_at: Option<DateTime<Utc>>,
    pub etag: Option<String>,
    pub is_stale: bool,
}

pub struct SupplierSyncService {
    commerce_repo: Arc<dyn CommerceRepository>,
    audit_repo: Arc<dyn AuditRepository>,
    vault: Arc<SupplierSecretVault>,
    adapters: SupplierAdapterRegistry,
    transport: SupplierHttpTransport,
    inflight_locks: Mutex<HashMap<Uuid, Arc<Mutex<()>>>>,
    cache: RwLock<HashMap<Uuid, CachedSupplierCatalog>>,
}

impl SupplierSyncService {
    pub fn new(
        commerce_repo: Arc<dyn CommerceRepository>,
        audit_repo: Arc<dyn AuditRepository>,
        vault: Arc<SupplierSecretVault>,
        allow_loopback_hosts: bool,
    ) -> Self {
        Self {
            commerce_repo,
            audit_repo,
            vault,
            adapters: SupplierAdapterRegistry::new(),
            transport: SupplierHttpTransport::new(allow_loopback_hosts),
            inflight_locks: Mutex::new(HashMap::new()),
            cache: RwLock::new(HashMap::new()),
        }
    }

    async fn account_lock(&self, account_id: Uuid) -> Arc<Mutex<()>> {
        let mut guard = self.inflight_locks.lock().await;
        guard
            .entry(account_id)
            .or_insert_with(|| Arc::new(Mutex::new(())))
            .clone()
    }

    /// Reads the latest healthy offers from the in-memory SWR cache (or hydrates from PostgreSQL).
    pub async fn get_cached_catalog(
        &self,
        account_id: Uuid,
    ) -> Result<Option<CachedSupplierCatalog>> {
        let now = Utc::now();
        {
            let guard = self.cache.read().await;
            if let Some(entry) = guard.get(&account_id) {
                let mut cloned = entry.clone();
                let ttl = ChronoDuration::seconds(cloned.account.sync_interval_secs.max(15) as i64);
                cloned.is_stale = now.signed_duration_since(cloned.fetched_at) >= ttl;
                return Ok(Some(cloned));
            }
        }

        let Some(account) = self
            .commerce_repo
            .find_supplier_account_by_id(account_id)
            .await?
        else {
            return Ok(None);
        };
        let Some(last_good) = self
            .commerce_repo
            .find_last_good_snapshot(account_id)
            .await?
        else {
            return Ok(None);
        };
        let offers = self
            .commerce_repo
            .list_offers_by_account(account_id)
            .await?;
        let ttl = ChronoDuration::seconds(account.sync_interval_secs.max(15) as i64);
        let entry = CachedSupplierCatalog {
            etag: account.etag.clone(),
            account: SupplierAccountSummary::from(&account),
            offers,
            fetched_at: last_good.fetched_at,
            prices_updated_at: last_good.prices_updated_at,
            is_stale: now.signed_duration_since(last_good.fetched_at) >= ttl,
        };

        self.cache.write().await.insert(account_id, entry.clone());
        Ok(Some(entry))
    }

    /// Non-persistent GET-only connectivity check that validates credentials, base URL,
    /// balance, and product parsing before saving or rotating an account.
    pub async fn test_connection(
        &self,
        actor_id: Uuid,
        input: TestSupplierConnectionInput,
    ) -> Result<TestSupplierConnectionResult> {
        let existing_account = if let Some(account_id) = input.account_id {
            Some(
                self.commerce_repo
                    .find_supplier_account_by_id(account_id)
                    .await?
                    .ok_or_else(|| {
                        AppError::not_found("SupplierAccount", account_id.to_string())
                    })?,
            )
        } else {
            None
        };

        let supplier_kind = existing_account
            .as_ref()
            .map(|a| a.supplier_kind)
            .unwrap_or(input.supplier_kind);
        let auth_mode = existing_account
            .as_ref()
            .map(|a| a.auth_mode)
            .unwrap_or_else(|| supplier_kind.default_auth_mode());

        let base_url_raw = input
            .base_url
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .or_else(|| existing_account.as_ref().map(|a| a.base_url.as_str()))
            .unwrap_or_else(|| supplier_kind.default_base_url());
        let base_url = validate_supplier_base_url(base_url_raw)?;

        let timeout_ms = input
            .timeout_ms
            .or_else(|| existing_account.as_ref().map(|a| a.timeout_ms))
            .unwrap_or(10_000);
        if !(500..=60_000).contains(&timeout_ms) {
            return Err(AppError::validation(
                "Timeout must be between 500 and 60000 milliseconds",
            ));
        }

        let secret = if let Some(raw_key) = input
            .api_key
            .as_deref()
            .map(str::trim)
            .filter(|k| !k.is_empty())
        {
            if raw_key.chars().any(char::is_control) {
                return Err(AppError::validation(
                    "Supplier API key must not contain control characters",
                ));
            }
            SupplierSecretPlaintext::new(raw_key.to_owned())
        } else if let Some(ref account) = existing_account {
            let ciphertext = account.api_key_ciphertext.as_deref().ok_or_else(|| {
                AppError::validation("Supplier account has no stored API key; enter one to test")
            })?;
            self.vault
                .decrypt_secret(account.id, account.supplier_kind, ciphertext)?
        } else {
            return Err(AppError::validation(
                "Enter a supplier API key before testing connection",
            ));
        };

        let adapter = self.adapters.get(supplier_kind).ok_or_else(|| {
            AppError::internal(format!(
                "No adapter registered for {}",
                supplier_kind.as_str()
            ))
        })?;

        let ctx = SupplierRequestContext {
            supplier_kind,
            base_url: &base_url,
            auth_mode,
            secret: &secret,
            timeout_ms,
        };

        let started = Instant::now();
        let fetch_result = adapter.fetch_catalog(&self.transport, &ctx, None).await;
        let elapsed_ms = started.elapsed().as_millis().min(i32::MAX as u128) as i32;
        let checked_at = Utc::now();

        let result = match fetch_result {
            Err(err) => {
                let redacted = redact_secrets(&err.to_string(), &[secret.expose()]);
                TestSupplierConnectionResult {
                    ok: false,
                    supplier_kind,
                    base_url,
                    connection_status: SupplierConnectionStatus::Error,
                    latency_ms: elapsed_ms,
                    product_count: 0,
                    available_product_count: 0,
                    excluded_product_count: 0,
                    finite_stock_total: 0,
                    non_finite_available_count: 0,
                    pages_fetched: 0,
                    wallet_balance: None,
                    wallet_currency: None,
                    offer_currencies: Vec::new(),
                    rate_limit_until: None,
                    error: Some(redacted),
                    checked_at,
                }
            }
            Ok(SupplierFetchOutcome::RateLimited {
                retry_at,
                message,
                latency_ms,
                ..
            }) => {
                let redacted = redact_secrets(&message, &[secret.expose()]);
                TestSupplierConnectionResult {
                    ok: false,
                    supplier_kind,
                    base_url,
                    connection_status: SupplierConnectionStatus::RateLimited,
                    latency_ms: if latency_ms > 0 {
                        latency_ms
                    } else {
                        elapsed_ms
                    },
                    product_count: 0,
                    available_product_count: 0,
                    excluded_product_count: 0,
                    finite_stock_total: 0,
                    non_finite_available_count: 0,
                    pages_fetched: 0,
                    wallet_balance: None,
                    wallet_currency: None,
                    offer_currencies: Vec::new(),
                    rate_limit_until: Some(retry_at),
                    error: Some(redacted),
                    checked_at,
                }
            }
            Ok(SupplierFetchOutcome::Catalog(mut fetch)) => {
                if let Err(validation_err) = validate_and_normalize_offers(&mut fetch.offers) {
                    let clean_err = redact_secrets(&validation_err.to_string(), &[secret.expose()]);
                    TestSupplierConnectionResult {
                        ok: false,
                        supplier_kind,
                        base_url,
                        connection_status: SupplierConnectionStatus::Error,
                        latency_ms: elapsed_ms,
                        product_count: 0,
                        available_product_count: 0,
                        excluded_product_count: 0,
                        finite_stock_total: 0,
                        non_finite_available_count: 0,
                        pages_fetched: fetch.pages_fetched,
                        wallet_balance: fetch.balance.as_ref().map(|b| b.amount.clone()),
                        wallet_currency: fetch.balance.as_ref().map(|b| b.currency.clone()),
                        offer_currencies: Vec::new(),
                        rate_limit_until: None,
                        error: Some(clean_err),
                        checked_at,
                    }
                } else {
                    let balance_err_clean = fetch
                        .balance_error
                        .as_deref()
                        .map(|e| redact_secrets(e, &[secret.expose()]));
                    let mut available = 0usize;
                    let mut excluded = 0usize;
                    let mut finite_stock = 0i64;
                    let mut non_finite_avail = 0usize;
                    let mut currencies = std::collections::BTreeSet::new();

                    for off in &fetch.offers {
                        if off.is_excluded {
                            excluded += 1;
                        } else if off.is_available {
                            available += 1;
                            match off.stock_kind {
                                StockKind::Finite => {
                                    finite_stock +=
                                        i64::from(off.stock_quantity.unwrap_or(0).max(0));
                                }
                                StockKind::Unlimited | StockKind::OnDemand => {
                                    non_finite_avail += 1;
                                }
                                StockKind::Removed => {}
                            }
                        }
                        if !off.wholesale_currency.trim().is_empty() {
                            currencies.insert(off.wholesale_currency.trim().to_ascii_uppercase());
                        }
                    }

                    TestSupplierConnectionResult {
                        ok: true,
                        supplier_kind,
                        base_url,
                        connection_status: if balance_err_clean.is_some() {
                            SupplierConnectionStatus::Degraded
                        } else {
                            SupplierConnectionStatus::Healthy
                        },
                        latency_ms: elapsed_ms,
                        product_count: fetch.offers.len(),
                        available_product_count: available,
                        excluded_product_count: excluded,
                        finite_stock_total: finite_stock,
                        non_finite_available_count: non_finite_avail,
                        pages_fetched: fetch.pages_fetched,
                        wallet_balance: fetch.balance.as_ref().map(|b| b.amount.clone()),
                        wallet_currency: fetch.balance.as_ref().map(|b| b.currency.clone()),
                        offer_currencies: currencies.into_iter().collect(),
                        rate_limit_until: proactive_cooldown(&fetch.rate_limit),
                        error: balance_err_clean,
                        checked_at,
                    }
                }
            }
        };

        let audit = AuditEvent::new(
            "SUPPLIER_CONNECTION_TESTED",
            "SupplierKind",
            supplier_kind.as_str().to_owned(),
            "TEST_CONNECTION",
        )
        .with_actor(actor_id.to_string(), "user")
        .with_details(format!(
            "{} pre-save GET check ok={} status={} offers={} latency={}ms",
            supplier_kind.as_str(),
            result.ok,
            result.connection_status.as_str(),
            result.product_count,
            result.latency_ms
        ));
        let _ = self.audit_repo.create(&audit).await;

        Ok(result)
    }

    /// Manually or periodically synchronizes a single supplier account (strictly read-only),
    /// deduplicating concurrent flights for the same account and preserving last-good snapshots on any failure.
    pub async fn sync_account(
        &self,
        actor_id: Option<Uuid>,
        account_id: Uuid,
        force: bool,
    ) -> Result<SyncAccountResult> {
        let lock = self.account_lock(account_id).await;
        let _single_flight = lock.lock().await;

        let mut account = self
            .commerce_repo
            .find_supplier_account_by_id(account_id)
            .await?
            .ok_or_else(|| AppError::not_found("SupplierAccount", account_id.to_string()))?;

        let now = Utc::now();
        if !account.enabled || account.api_key_ciphertext.is_none() {
            return Ok(SyncAccountResult {
                account_id: account.id,
                supplier_kind: account.supplier_kind,
                account_label: account.account_label,
                status: SyncOutcomeStatus::SkippedDisabled,
                connection_status: account.connection_status,
                latency_ms: account.last_latency_ms,
                product_count: None,
                pages_fetched: 0,
                diff: None,
                wallet_balance: account.wallet_balance,
                wallet_currency: account.wallet_currency,
                rate_limit_until: account.rate_limit_until,
                error: Some(
                    "Supplier account is disabled or has no encrypted API key configured"
                        .to_owned(),
                ),
                synced_at: now,
            });
        }

        if let Some(until) = account.rate_limit_until
            && until > now
        {
            return Ok(SyncAccountResult {
                account_id: account.id,
                supplier_kind: account.supplier_kind,
                account_label: account.account_label,
                status: SyncOutcomeStatus::RateLimited,
                connection_status: SupplierConnectionStatus::RateLimited,
                latency_ms: account.last_latency_ms,
                product_count: None,
                pages_fetched: 0,
                diff: None,
                wallet_balance: account.wallet_balance,
                wallet_currency: account.wallet_currency,
                rate_limit_until: Some(until),
                error: Some(format!(
                    "Cooling down until {} due to upstream rate limit",
                    until
                )),
                synced_at: now,
            });
        }

        // Single-flight deduplication guard: if non-forced sync sees another thread just succeeded
        // within the configured interval, return SkippedNotDue instead of doubling upstream traffic.
        if !force
            && let Some(last_sync) = account.last_sync_at
            && now.signed_duration_since(last_sync)
                < ChronoDuration::seconds(account.sync_interval_secs.max(15) as i64)
        {
            return Ok(SyncAccountResult {
                account_id: account.id,
                supplier_kind: account.supplier_kind,
                account_label: account.account_label,
                status: SyncOutcomeStatus::SkippedNotDue,
                connection_status: account.connection_status,
                latency_ms: account.last_latency_ms,
                product_count: None,
                pages_fetched: 0,
                diff: None,
                wallet_balance: account.wallet_balance,
                wallet_currency: account.wallet_currency,
                rate_limit_until: None,
                error: None,
                synced_at: last_sync,
            });
        }

        let adapter = self.adapters.get(account.supplier_kind).ok_or_else(|| {
            AppError::internal(format!(
                "No adapter registered for {}",
                account.supplier_kind.as_str()
            ))
        })?;

        let ciphertext = account
            .api_key_ciphertext
            .as_deref()
            .expect("checked Some above");
        let secret = match self
            .vault
            .decrypt_secret(account.id, account.supplier_kind, ciphertext)
        {
            Ok(s) => s,
            Err(err) => {
                let err_msg = format!("Vault decryption failed: {err}");
                self.persist_failure(
                    &mut account,
                    now,
                    None,
                    Some(err_msg.clone()),
                    None,
                    SupplierConnectionStatus::Error,
                )
                .await?;
                return Ok(SyncAccountResult {
                    account_id: account.id,
                    supplier_kind: account.supplier_kind,
                    account_label: account.account_label,
                    status: SyncOutcomeStatus::Error,
                    connection_status: SupplierConnectionStatus::Error,
                    latency_ms: None,
                    product_count: None,
                    pages_fetched: 0,
                    diff: None,
                    wallet_balance: account.wallet_balance,
                    wallet_currency: account.wallet_currency,
                    rate_limit_until: None,
                    error: Some(err_msg),
                    synced_at: now,
                });
            }
        };

        let ctx = SupplierRequestContext {
            supplier_kind: account.supplier_kind,
            base_url: &account.base_url,
            auth_mode: account.auth_mode,
            secret: &secret,
            timeout_ms: account.timeout_ms,
        };

        let previous_etag = if force { None } else { account.etag.as_deref() };
        let started = Instant::now();
        let fetch_result = adapter
            .fetch_catalog(&self.transport, &ctx, previous_etag)
            .await;
        let elapsed_ms = started.elapsed().as_millis().min(i32::MAX as u128) as i32;
        let finished_at = Utc::now();

        match fetch_result {
            Err(err) => {
                let redacted = redact_secrets(&err.to_string(), &[secret.expose()]);
                self.persist_failure(
                    &mut account,
                    finished_at,
                    Some(elapsed_ms),
                    Some(redacted.clone()),
                    None,
                    SupplierConnectionStatus::Error,
                )
                .await?;
                self.emit_sync_audit(actor_id, &account, "SYNC_FAILED", &redacted)
                    .await;

                Ok(SyncAccountResult {
                    account_id: account.id,
                    supplier_kind: account.supplier_kind,
                    account_label: account.account_label,
                    status: SyncOutcomeStatus::Error,
                    connection_status: SupplierConnectionStatus::Error,
                    latency_ms: Some(elapsed_ms),
                    product_count: None,
                    pages_fetched: 0,
                    diff: None,
                    wallet_balance: account.wallet_balance,
                    wallet_currency: account.wallet_currency,
                    rate_limit_until: account.rate_limit_until,
                    error: Some(redacted),
                    synced_at: finished_at,
                })
            }
            Ok(SupplierFetchOutcome::RateLimited {
                retry_at,
                message,
                latency_ms,
                ..
            }) => {
                let redacted = redact_secrets(&message, &[secret.expose()]);
                let eff_latency = if latency_ms > 0 {
                    latency_ms
                } else {
                    elapsed_ms
                };
                self.persist_failure(
                    &mut account,
                    finished_at,
                    Some(eff_latency),
                    Some(redacted.clone()),
                    Some(retry_at),
                    SupplierConnectionStatus::RateLimited,
                )
                .await?;
                self.emit_sync_audit(actor_id, &account, "SYNC_RATE_LIMITED", &redacted)
                    .await;

                Ok(SyncAccountResult {
                    account_id: account.id,
                    supplier_kind: account.supplier_kind,
                    account_label: account.account_label,
                    status: SyncOutcomeStatus::RateLimited,
                    connection_status: SupplierConnectionStatus::RateLimited,
                    latency_ms: Some(eff_latency),
                    product_count: None,
                    pages_fetched: 0,
                    diff: None,
                    wallet_balance: account.wallet_balance,
                    wallet_currency: account.wallet_currency,
                    rate_limit_until: Some(retry_at),
                    error: Some(redacted),
                    synced_at: finished_at,
                })
            }
            Ok(SupplierFetchOutcome::Catalog(mut fetch)) => {
                if let Some(bal) = &fetch.balance {
                    account.wallet_balance = Some(bal.amount.clone());
                    account.wallet_currency = Some(bal.currency.clone());
                }

                let balance_err_clean = fetch
                    .balance_error
                    .as_deref()
                    .map(|e| redact_secrets(e, &[secret.expose()]));
                let next_status = if balance_err_clean.is_some() {
                    SupplierConnectionStatus::Degraded
                } else {
                    SupplierConnectionStatus::Healthy
                };

                if fetch.not_modified {
                    account.connection_status = next_status;
                    account.last_sync_at = Some(finished_at);
                    account.last_success_at = Some(finished_at);
                    account.last_latency_ms = Some(elapsed_ms);
                    account.last_error = balance_err_clean.clone();
                    account.rate_limit_until = proactive_cooldown(&fetch.rate_limit);
                    if fetch.etag.is_some() {
                        account.etag = fetch.etag.clone();
                    }
                    account.updated_at = finished_at;

                    let snapshot = SupplierSnapshotRecord {
                        id: Uuid::new_v4(),
                        supplier_account_id: account.id,
                        is_last_good: false,
                        product_count: 0,
                        raw_payload_json: "{\"not_modified\":true}".to_owned(),
                        prices_updated_at: fetch.prices_updated_at,
                        fetched_at: finished_at,
                        latency_ms: Some(elapsed_ms),
                        status: "not_modified".to_owned(),
                        error_message: balance_err_clean.clone(),
                    };

                    self.commerce_repo
                        .record_not_modified_sync(&account, &snapshot)
                        .await?;
                    self.refresh_memory_cache_timestamp(&account, finished_at)
                        .await;

                    return Ok(SyncAccountResult {
                        account_id: account.id,
                        supplier_kind: account.supplier_kind,
                        account_label: account.account_label,
                        status: SyncOutcomeStatus::NotModified,
                        connection_status: account.connection_status,
                        latency_ms: Some(elapsed_ms),
                        product_count: None,
                        pages_fetched: fetch.pages_fetched,
                        diff: None,
                        wallet_balance: account.wallet_balance,
                        wallet_currency: account.wallet_currency,
                        rate_limit_until: account.rate_limit_until,
                        error: balance_err_clean,
                        synced_at: finished_at,
                    });
                }

                if let Err(validation_err) = validate_and_normalize_offers(&mut fetch.offers) {
                    let clean_err = redact_secrets(&validation_err.to_string(), &[secret.expose()]);
                    self.persist_failure(
                        &mut account,
                        finished_at,
                        Some(elapsed_ms),
                        Some(clean_err.clone()),
                        None,
                        SupplierConnectionStatus::Error,
                    )
                    .await?;

                    return Ok(SyncAccountResult {
                        account_id: account.id,
                        supplier_kind: account.supplier_kind,
                        account_label: account.account_label,
                        status: SyncOutcomeStatus::Error,
                        connection_status: SupplierConnectionStatus::Error,
                        latency_ms: Some(elapsed_ms),
                        product_count: None,
                        pages_fetched: fetch.pages_fetched,
                        diff: None,
                        wallet_balance: account.wallet_balance,
                        wallet_currency: account.wallet_currency,
                        rate_limit_until: account.rate_limit_until,
                        error: Some(clean_err),
                        synced_at: finished_at,
                    });
                }

                account.connection_status = next_status;
                account.last_sync_at = Some(finished_at);
                account.last_success_at = Some(finished_at);
                account.last_latency_ms = Some(elapsed_ms);
                account.last_error = balance_err_clean.clone();
                account.rate_limit_until = proactive_cooldown(&fetch.rate_limit);
                if fetch.etag.is_some() {
                    account.etag = fetch.etag.clone();
                }
                if fetch.metadata_json.is_some() {
                    account.metadata_json = fetch.metadata_json.clone();
                }
                account.updated_at = finished_at;

                let product_count = i32::try_from(fetch.offers.len()).unwrap_or(i32::MAX);
                let snapshot = SupplierSnapshotRecord {
                    id: Uuid::new_v4(),
                    supplier_account_id: account.id,
                    is_last_good: true,
                    product_count,
                    raw_payload_json: fetch.raw_payload_json,
                    prices_updated_at: fetch.prices_updated_at,
                    fetched_at: finished_at,
                    latency_ms: Some(elapsed_ms),
                    status: if balance_err_clean.is_some() {
                        "degraded".to_owned()
                    } else {
                        "healthy".to_owned()
                    },
                    error_message: balance_err_clean.clone(),
                };

                let diff = self
                    .commerce_repo
                    .apply_healthy_catalog_sync(&account, &snapshot, &fetch.offers, finished_at)
                    .await?;

                // Isolated post-sync reconciliation: only updates SupplierManaged fields on
                // packages linked to this specific supplier account; never overwrites manual locks
                // and never blocks or degrades the sync if reconciliation encounters an error.
                let catalog_reconciler = crate::application::commerce_catalog::CommerceCatalogService::new(
                    self.commerce_repo.clone(),
                    self.audit_repo.clone(),
                );
                if let Err(reconcile_err) = catalog_reconciler
                    .reconcile_packages_for_supplier_account(account.id)
                    .await
                {
                    tracing::warn!(
                        account_id = %account.id,
                        error = %reconcile_err,
                        "Non-fatal canonical package field reconciliation warning after supplier sync"
                    );
                }

                let persisted_offers = self
                    .commerce_repo
                    .list_offers_by_account(account.id)
                    .await?;
                self.cache.write().await.insert(
                    account.id,
                    CachedSupplierCatalog {
                        account: SupplierAccountSummary::from(&account),
                        offers: persisted_offers,
                        fetched_at: finished_at,
                        prices_updated_at: fetch.prices_updated_at,
                        etag: account.etag.clone(),
                        is_stale: false,
                    },
                );

                let outcome_status = if balance_err_clean.is_some() {
                    SyncOutcomeStatus::SyncedDegradedBalance
                } else {
                    SyncOutcomeStatus::SyncedUpdated
                };
                self.emit_sync_audit(
                    actor_id,
                    &account,
                    "SYNC_OK",
                    &format!(
                        "Synced {} offers (created={}, price_changed={}, avail_changed={}, removed={})",
                        diff.offers_total,
                        diff.created_count,
                        diff.price_changed_count,
                        diff.availability_changed_count,
                        diff.removed_count
                    ),
                )
                .await;

                Ok(SyncAccountResult {
                    account_id: account.id,
                    supplier_kind: account.supplier_kind,
                    account_label: account.account_label,
                    status: outcome_status,
                    connection_status: account.connection_status,
                    latency_ms: Some(elapsed_ms),
                    product_count: Some(product_count),
                    pages_fetched: fetch.pages_fetched,
                    diff: Some(diff),
                    wallet_balance: account.wallet_balance,
                    wallet_currency: account.wallet_currency,
                    rate_limit_until: account.rate_limit_until,
                    error: balance_err_clean,
                    synced_at: finished_at,
                })
            }
        }
    }

    /// Synchronizes all enabled accounts concurrently with full per-supplier error isolation.
    pub async fn sync_all_enabled(
        &self,
        actor_id: Option<Uuid>,
        force: bool,
    ) -> Result<Vec<SyncAccountResult>> {
        let accounts = self.commerce_repo.list_supplier_accounts().await?;
        let enabled_ids: Vec<Uuid> = accounts
            .into_iter()
            .filter(|a| a.enabled && a.api_key_ciphertext.is_some())
            .map(|a| a.id)
            .collect();

        let results = stream::iter(enabled_ids)
            .map(|id| async move { self.sync_account(actor_id, id, force).await })
            .buffer_unordered(MAX_CONCURRENT_SUPPLIER_SYNCS)
            .collect::<Vec<_>>()
            .await;

        let mut out = Vec::with_capacity(results.len());
        for res in results {
            if let Ok(item) = res {
                out.push(item);
            }
        }
        Ok(out)
    }

    /// Synchronizes only enabled accounts whose configured interval and rate-limit cooldown are due.
    pub async fn sync_due_accounts(&self) -> Result<Vec<SyncAccountResult>> {
        let now = Utc::now();
        let accounts = self.commerce_repo.list_supplier_accounts().await?;
        let due_ids: Vec<Uuid> = accounts
            .into_iter()
            .filter(|acc| is_account_due(acc, now))
            .map(|acc| acc.id)
            .collect();

        let results = stream::iter(due_ids)
            .map(|id| async move { self.sync_account(None, id, false).await })
            .buffer_unordered(MAX_CONCURRENT_SUPPLIER_SYNCS)
            .collect::<Vec<_>>()
            .await;

        let mut out = Vec::with_capacity(results.len());
        for res in results {
            if let Ok(item) = res {
                out.push(item);
            }
        }
        Ok(out)
    }

    async fn persist_failure(
        &self,
        account: &mut SupplierAccountRecord,
        now: DateTime<Utc>,
        latency_ms: Option<i32>,
        error_msg: Option<String>,
        rate_limit_until: Option<DateTime<Utc>>,
        status: SupplierConnectionStatus,
    ) -> Result<()> {
        account.connection_status = status;
        account.last_sync_at = Some(now);
        if latency_ms.is_some() {
            account.last_latency_ms = latency_ms;
        }
        account.last_error = error_msg.clone();
        if rate_limit_until.is_some() {
            account.rate_limit_until = rate_limit_until;
        }
        account.updated_at = now;

        let snapshot = SupplierSnapshotRecord {
            id: Uuid::new_v4(),
            supplier_account_id: account.id,
            is_last_good: false,
            product_count: 0,
            raw_payload_json: "{}".to_owned(),
            prices_updated_at: None,
            fetched_at: now,
            latency_ms,
            status: status.as_str().to_owned(),
            error_message: error_msg,
        };

        self.commerce_repo
            .record_failed_sync(account, &snapshot)
            .await
    }

    async fn refresh_memory_cache_timestamp(
        &self,
        account: &SupplierAccountRecord,
        fetched_at: DateTime<Utc>,
    ) {
        let mut guard = self.cache.write().await;
        if let Some(entry) = guard.get_mut(&account.id) {
            entry.account = SupplierAccountSummary::from(account);
            entry.fetched_at = fetched_at;
            entry.etag = account.etag.clone();
            entry.is_stale = false;
        }
    }

    async fn emit_sync_audit(
        &self,
        actor_id: Option<Uuid>,
        account: &SupplierAccountRecord,
        action: &str,
        details: &str,
    ) {
        let event = AuditEvent::new(
            match action {
                "SYNC_OK" => "SUPPLIER_SYNC_COMPLETED",
                "SYNC_RATE_LIMITED" => "SUPPLIER_SYNC_RATE_LIMITED",
                _ => "SUPPLIER_SYNC_FAILED",
            },
            "SupplierAccount",
            account.id.to_string(),
            action,
        )
        .with_actor(
            actor_id
                .map(|id| id.to_string())
                .unwrap_or_else(|| "scheduler".to_owned()),
            if actor_id.is_some() { "user" } else { "system" },
        )
        .with_details(format!(
            "{} '{}': {}",
            account.supplier_kind.as_str(),
            account.account_label,
            details
        ));

        let _ = self.audit_repo.create(&event).await;
    }
}

/// Spawns the configurable periodic synchronization scheduler in the background.
pub fn spawn_periodic_sync_scheduler(
    sync_service: Arc<SupplierSyncService>,
    tick_secs: u64,
) -> tokio::task::JoinHandle<()> {
    let interval_secs = tick_secs.clamp(5, 3600);
    tokio::spawn(async move {
        let mut ticker = tokio::time::interval(Duration::from_secs(interval_secs));
        loop {
            ticker.tick().await;
            match sync_service.sync_due_accounts().await {
                Ok(outcomes) => {
                    for res in outcomes {
                        tracing::info!(
                            account_id = %res.account_id,
                            supplier = res.supplier_kind.as_str(),
                            status = ?res.status,
                            latency_ms = ?res.latency_ms,
                            product_count = ?res.product_count,
                            "Scheduled supplier sync tick result"
                        );
                    }
                }
                Err(err) => {
                    tracing::warn!("Scheduled supplier sync tick failed: {err}");
                }
            }
        }
    })
}

fn is_account_due(account: &SupplierAccountRecord, now: DateTime<Utc>) -> bool {
    if !account.enabled || account.api_key_ciphertext.is_none() {
        return false;
    }
    if let Some(until) = account.rate_limit_until
        && until > now
    {
        return false;
    }
    match account.last_sync_at {
        None => true,
        Some(last) => {
            now.signed_duration_since(last)
                >= ChronoDuration::seconds(account.sync_interval_secs.max(15) as i64)
        }
    }
}

fn proactive_cooldown(
    rl: &crate::domain::commerce::SupplierRateLimitInfo,
) -> Option<DateTime<Utc>> {
    if rl.remaining == Some(0) {
        rl.reset_at
    } else {
        None
    }
}

fn validate_and_normalize_offers(offers: &mut [NormalizedSupplierOffer]) -> Result<()> {
    let mut seen_ids = HashSet::with_capacity(offers.len());
    for offer in offers.iter_mut() {
        let id = offer.external_product_id.trim();
        if id.is_empty() || id.len() > 256 {
            return Err(AppError::validation(
                "Supplier offer external_product_id is missing or too long",
            ));
        }
        if !seen_ids.insert(id.to_owned()) {
            return Err(AppError::validation(format!(
                "Duplicate supplier external_product_id '{id}' in catalog payload"
            )));
        }
        if offer.name.trim().is_empty() {
            return Err(AppError::validation(format!(
                "Supplier offer '{id}' is missing a product name"
            )));
        }
        let cost = Decimal::from_str(offer.wholesale_cost.trim()).map_err(|_| {
            AppError::validation(format!(
                "Supplier offer '{id}' has unparseable wholesale_cost"
            ))
        })?;
        if cost.is_sign_negative() {
            return Err(AppError::validation(format!(
                "Supplier offer '{id}' has negative wholesale_cost"
            )));
        }
        if !(3..=6).contains(&offer.wholesale_currency.trim().len()) {
            return Err(AppError::validation(format!(
                "Supplier offer '{id}' has invalid currency code"
            )));
        }

        offer.min_quantity = offer.min_quantity.max(1);
        offer.price_per = offer.price_per.max(1);
        if offer
            .max_quantity
            .is_some_and(|max| max < offer.min_quantity)
        {
            offer.max_quantity = None;
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::application::commerce::tests::{InMemoryAuditRepo, InMemoryCommerceRepo};
    use crate::application::commerce::{CommerceService, CreateSupplierAccountInput};
    use crate::domain::commerce::{OfferChangeKind, OfferClassification, StockKind, SupplierKind};
    use axum::extract::{Path, Query};
    use axum::http::{HeaderMap, StatusCode};
    use axum::response::IntoResponse;
    use axum::{Json, Router, routing::get};
    use serde_json::json;
    use std::sync::atomic::{AtomicUsize, Ordering};

    const TEST_VAULT_KEY: &str = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

    fn setup_sync_harness() -> (
        Arc<InMemoryCommerceRepo>,
        Arc<InMemoryAuditRepo>,
        CommerceService,
        SupplierSyncService,
    ) {
        let commerce_repo = Arc::new(InMemoryCommerceRepo::new());
        let audit_repo = Arc::new(InMemoryAuditRepo::new());
        let vault =
            Arc::new(SupplierSecretVault::from_env_values(Some(TEST_VAULT_KEY), 1, None).unwrap());
        let commerce_svc =
            CommerceService::new(commerce_repo.clone(), audit_repo.clone(), vault.clone());
        let sync_svc =
            SupplierSyncService::new(commerce_repo.clone(), audit_repo.clone(), vault, true);
        (commerce_repo, audit_repo, commerce_svc, sync_svc)
    }

    async fn spawn_router(router: Router) -> String {
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let addr = listener.local_addr().unwrap();
        tokio::spawn(async move {
            axum::serve(listener, router).await.unwrap();
        });
        format!("http://{addr}")
    }

    #[tokio::test]
    async fn syncs_all_ten_documented_suppliers_and_multi_account_canboso() {
        let canboso_router = Router::new()
            .route(
                "/api/v2/telegram-buyer/balance",
                get(|headers: HeaderMap, Query(q): Query<HashMap<String, String>>| async move {
                    assert!(!q.contains_key("key"), "Canboso secret must never travel in query");
                    let key = headers.get("x-buyer-key").and_then(|v| v.to_str().ok());
                    match key {
                        Some("tgb_vnd_key_0001") => (
                            StatusCode::OK,
                            Json(json!({ "success": true, "lang": "vi", "currency": "VND", "balance": 250000 })),
                        ),
                        Some("tgb_usd_key_0002") => (
                            StatusCode::OK,
                            Json(json!({ "success": true, "lang": "en", "currency": "USD", "balance": 18.5 })),
                        ),
                        _ => (StatusCode::UNAUTHORIZED, Json(json!({ "success": false }))),
                    }
                }),
            )
            .route(
                "/api/v2/telegram-buyer/products",
                get(|headers: HeaderMap, Query(q): Query<HashMap<String, String>>| async move {
                    assert!(!q.contains_key("key"));
                    match headers.get("x-buyer-key").and_then(|v| v.to_str().ok()) {
                        Some("tgb_vnd_key_0001") => (
                            StatusCode::OK,
                            Json(json!({
                                "success": true,
                                "lang": "vi",
                                "walletCurrency": "VND",
                                "products": [{
                                    "productId": "canboso_vnd_1",
                                    "name": "ChatGPT Plus VND",
                                    "description": "Shared slot",
                                    "productType": "slot",
                                    "price": { "amount": 50000, "currency": "VND" },
                                    "availability": { "available": 12, "sold": 5 },
                                    "promotions": [{ "type": "bulk_discount", "minQty": 3, "percent": 10 }],
                                    "purchaseRequirements": { "customerEmail": true }
                                }]
                            })),
                        ),
                        Some("tgb_usd_key_0002") => (
                            StatusCode::OK,
                            Json(json!({
                                "success": true,
                                "lang": "en",
                                "walletCurrency": "USD",
                                "products": [{
                                    "productId": "canboso_usd_1",
                                    "name": "Cursor Pro USD",
                                    "description": "Upgrade existing account",
                                    "productType": "upgrade_account",
                                    "price": { "amount": 12.25, "currency": "USD" },
                                    "availability": { "available": null, "sold": 1 },
                                    "promotions": [],
                                    "purchaseRequirements": { "customerAccounts": true }
                                }]
                            })),
                        ),
                        _ => (StatusCode::UNAUTHORIZED, Json(json!({ "success": false }))),
                    }
                }),
            );

        let storebat_router = Router::new()
            .route(
                "/api/reseller/me",
                get(|headers: HeaderMap| async move {
                    assert_eq!(headers.get("x-reseller-key").unwrap(), "sb_key_1");
                    Json(json!({ "success": true, "wallet_balance": 42.5, "username": "mulverse" }))
                }),
            )
            .route(
                "/api/reseller/products",
                get(|| async {
                    (
                        StatusCode::OK,
                        [("etag", "\"sb-v1\"")],
                        Json(json!({
                            "success": true,
                            "products": [
                                {
                                    "id": 10,
                                    "name": "Grok 1 Month",
                                    "description": "Direct activation",
                                    "price_usd": 5.0,
                                    "standard_price_usd": 6.0,
                                    "warranty_days": 30,
                                    "delivery_type": "activation",
                                    "stock": null,
                                    "api_test": false
                                },
                                {
                                    "id": 99,
                                    "name": "API Test Product",
                                    "description": "Synthetic test",
                                    "price_usd": 0.01,
                                    "delivery_type": "api_test",
                                    "stock": 1,
                                    "api_test": true
                                }
                            ]
                        })),
                    )
                }),
            )
            .route(
                "/api/reseller/muse-buff",
                get(|| async {
                    Json(json!({
                        "success": true,
                        "available": true,
                        "service": {
                            "service": "muse_buff",
                            "product_id": 999,
                            "name": "Buff Token Muse AI",
                            "unit": "billion_tokens",
                            "price_per_billion": "0.20",
                            "min_quantity": 1,
                            "max_quantity": 30,
                            "requires_invite_code": true
                        }
                    }))
                }),
            );

        let nexa_router = Router::new()
            .route(
                "/api/v1/me",
                get(|headers: HeaderMap| async move {
                    assert!(headers.get("x-api-key").is_some());
                    Json(json!({ "name": "nexa_acct", "balance": 77.25, "currency": "USD", "mode": "live" }))
                }),
            )
            .route(
                "/api/v1/products",
                get(|| async {
                    (
                        StatusCode::OK,
                        [("x-ratelimit-limit", "60"), ("x-ratelimit-remaining", "58")],
                        Json(json!({
                            "currency": "USD",
                            "rate": "1 USD = 293 PKR",
                            "products": [
                                {
                                    "service_id": "gemini_pro_1m",
                                    "name": "Gemini Pro 1 Month",
                                    "description": "",
                                    "input_type": "quantity",
                                    "stock": 50,
                                    "unit_price": 0.5,
                                    "price_per": 1,
                                    "min_quantity": 1,
                                    "max_quantity": 100
                                },
                                {
                                    "service_id": "boost_1",
                                    "name": "Instagram Followers",
                                    "description": "Social boost",
                                    "input_type": "link",
                                    "stock": 10000,
                                    "unit_price": 1.08,
                                    "price_per": 1000,
                                    "min_quantity": 50,
                                    "max_quantity": 10000
                                }
                            ]
                        })),
                    )
                }),
            );

        let scoopy_router = Router::new()
            .route(
                "/me",
                get(|headers: HeaderMap| async move {
                    assert_eq!(headers.get("authorization").unwrap(), "Bearer scd_live_1");
                    Json(json!({ "success": true, "data": { "telegram_id": "123", "tier": "dealer", "balance_vnd": 900000, "currency": "VND" }, "request_id": "r1" }))
                }),
            )
            .route(
                "/catalog/stock",
                get(|headers: HeaderMap| async move {
                    if headers.get("if-none-match").and_then(|v| v.to_str().ok()) == Some("\"sc-etag-1\"") {
                        return (StatusCode::NOT_MODIFIED, [("etag", "\"sc-etag-1\"")]).into_response();
                    }
                    (StatusCode::OK, [("etag", "\"sc-etag-1\"")], Json(json!({ "success": true, "data": { "items": [], "checked_at": "2026-12-03T00:00:00Z", "poll_after_seconds": 5 }, "request_id": "r-stock" }))).into_response()
                }),
            )
            .route(
                "/products",
                get(|Query(q): Query<HashMap<String, String>>| async move {
                    if q.get("before").map(String::as_str) == Some("sc_p2") {
                        Json(json!({
                            "success": true,
                            "data": {
                                "items": [{
                                    "id": "sc_2",
                                    "name": "Muse Code Service",
                                    "description": "Code topup",
                                    "group": "AI",
                                    "price_vnd": 15000,
                                    "retail_price_vnd": 25000,
                                    "currency": "VND",
                                    "stock": 8,
                                    "delivery_mode": "code_service",
                                    "stock_status": "available"
                                }],
                                "next_cursor": null
                            },
                            "request_id": "r3"
                        }))
                    } else {
                        Json(json!({
                            "success": true,
                            "data": {
                                "items": [{
                                    "id": "sc_1",
                                    "name": "Claude Pro Email",
                                    "description": "Official invite",
                                    "group": "AI",
                                    "price_vnd": 220000,
                                    "retail_price_vnd": 260000,
                                    "currency": "VND",
                                    "stock": 5,
                                    "delivery_mode": "email_service",
                                    "stock_status": "available",
                                    "warranty": { "mode": "term", "term_minutes": 43200, "summary": "30 days full warranty" }
                                }],
                                "next_cursor": "sc_p2"
                            },
                            "request_id": "r2"
                        }))
                    }
                }),
            );

        let noblok_router = Router::new()
            .route(
                "/balance",
                get(|| async {
                    Json(json!({ "client_id": "nb_1", "available_balance": "1304.00", "reserved_balance": "0.00", "currency": "RUB" }))
                }),
            )
            .route(
                "/products",
                get(|Query(q): Query<HashMap<String, String>>| async move {
                    if q.get("cursor").map(String::as_str) == Some("nb_p2") {
                        Json(json!({
                            "items": [{
                                "id": "nb_2",
                                "name": "Cursor RUB #2",
                                "description": null,
                                "unit_price": "990.50",
                                "retail_price": "1200.00",
                                "currency": "RUB",
                                "available_stock": 3,
                                "in_stock": true,
                                "minimum_quantity": 1,
                                "maximum_quantity": 5,
                                "delivery": "manual"
                            }],
                            "next_cursor": null,
                            "prices_updated_at": "2026-12-03T12:00:00Z"
                        }))
                    } else {
                        Json(json!({
                            "items": [{
                                "id": "nb_1",
                                "name": "Perplexity RUB #1",
                                "description": "Instant voucher",
                                "unit_price": "500.00",
                                "retail_price": "650.00",
                                "currency": "RUB",
                                "available_stock": 10,
                                "in_stock": true,
                                "minimum_quantity": 1,
                                "maximum_quantity": 10,
                                "delivery": "instant"
                            }],
                            "next_cursor": "nb_p2",
                            "prices_updated_at": "2026-12-03T12:00:00Z"
                        }))
                    }
                }),
            );

        let prodseller_router = Router::new()
            .route(
                "/balance",
                get(|| async {
                    Json(json!({ "username": "ps_user", "balance": 25.5, "membership": "gold" }))
                }),
            )
            .route(
                "/products",
                get(|| async {
                    Json(json!({
                        "products": [{
                            "id": "ps_64abc",
                            "name": "Netflix 1 Month",
                            "description": "Premium key",
                            "price": 4.99,
                            "publicPrice": 5.99,
                            "delivery": { "type": "instant" },
                            "inStock": true,
                            "requiresEmailActivation": false
                        }]
                    }))
                }),
            )
            .route(
                "/products/{id}",
                get(|Path(id): Path<String>| async move { Json(json!({ "id": id, "stock": 47 })) }),
            );

        let aitoolify_router = Router::new()
            .route(
                "/balance",
                get(|| async {
                    Json(json!({ "success": true, "balance": 125.5, "currency": "USDT" }))
                }),
            )
            .route(
                "/products",
                get(|| async {
                    Json(json!({
                        "success": true,
                        "count": 1,
                        "products": [{
                            "id": 58,
                            "name": "Canva Pro Edu 1 Year",
                            "description": "Slot invite",
                            "price_usdt": 10.0,
                            "your_cost": 7.5,
                            "stock": null,
                            "stock_quantity": null,
                            "is_unlimited": true,
                            "duration": { "value": 1, "unit": "year" },
                            "requires_email": true,
                            "type": "slot"
                        }]
                    }))
                }),
            );

        let digikey_router = Router::new()
            .route(
                "/me",
                get(|| async { Json(json!({ "user": { "id": "dk_u1", "walletBalance": "50" } })) }),
            )
            .route(
                "/products",
                get(|| async {
                    Json(json!({
                        "products": [{
                            "id": "dk_1",
                            "name": "JetBrains Key",
                            "description": "Annual key",
                            "currency": "USDT",
                            "unitPrice": "5",
                            "minQuantity": 1,
                            "maxQuantity": 10,
                            "fulfillmentMode": "AUTOMATIC",
                            "inputPrompt": ""
                        }]
                    }))
                }),
            );

        let rwm_router = Router::new()
            .route("/me", get(|| async { Json(json!({ "account_id": "RWM1", "balance": "3.12", "tier": "reseller", "can_purchase": true })) }))
            .route(
                "/categories",
                get(|| async {
                    Json(json!({ "data": [{ "slug": "ai_tools", "name": "AI Tools" }], "next_cursor": null }))
                }),
            )
            .route(
                "/products",
                get(|Query(q): Query<HashMap<String, String>>| async move {
                    if q.get("cursor").map(String::as_str) == Some("c2") {
                        Json(json!({
                            "data": [{
                                "id": 2,
                                "name": "ChatGPT Unlimited",
                                "category": "ai_tools",
                                "type": "subscription",
                                "price": "4.20",
                                "stock": null,
                                "max_qty": 10,
                                "delivery": { "type": "standard", "estimated_minutes": 15 },
                                "fields": []
                            }],
                            "next_cursor": null
                        }))
                    } else {
                        Json(json!({
                            "data": [{
                                "id": 1,
                                "name": "Voucher USD",
                                "category": "ai_tools",
                                "type": "voucher",
                                "price": "1.37",
                                "stock": 2,
                                "max_qty": 2,
                                "delivery": { "type": "instant", "estimated_minutes": null },
                                "fields": []
                            }],
                            "next_cursor": "c2"
                        }))
                    }
                }),
            );

        let canboso_url = spawn_router(canboso_router).await;
        let sb_url = spawn_router(storebat_router).await;
        let sj_url = spawn_router(nexa_router.clone()).await;
        let pai_url = spawn_router(nexa_router).await;
        let sc_url = spawn_router(scoopy_router).await;
        let nb_url = spawn_router(noblok_router).await;
        let ps_url = spawn_router(prodseller_router).await;
        let at_url = spawn_router(aitoolify_router).await;
        let dk_url = spawn_router(digikey_router).await;
        let rwm_url = spawn_router(rwm_router).await;

        let (repo, _audit, commerce_svc, sync_svc) = setup_sync_harness();
        let actor = Uuid::new_v4();

        let specs = vec![
            (
                SupplierKind::Canboso,
                "Canboso VND",
                canboso_url.clone(),
                "VND",
                "tgb_vnd_key_0001",
            ),
            (
                SupplierKind::Canboso,
                "Canboso USD",
                canboso_url,
                "USD",
                "tgb_usd_key_0002",
            ),
            (
                SupplierKind::StoreBat,
                "StoreBat Main",
                sb_url,
                "USD",
                "sb_key_1",
            ),
            (
                SupplierKind::SajidOfficial,
                "Sajid Main",
                sj_url,
                "USD",
                "sj_key_1",
            ),
            (
                SupplierKind::PaiWorld,
                "P-AI Main",
                pai_url,
                "USD",
                "pai_key_1",
            ),
            (
                SupplierKind::Scoopy,
                "Scoopy Dealer",
                sc_url,
                "VND",
                "scd_live_1",
            ),
            (
                SupplierKind::NoBlok,
                "NoBlok Main",
                nb_url,
                "RUB",
                "nb_live_1",
            ),
            (
                SupplierKind::ProdSeller,
                "ProdSeller Main",
                ps_url,
                "USD",
                "psk_key_1",
            ),
            (
                SupplierKind::AiToolifyStudio,
                "AIToolify Main",
                at_url,
                "USD",
                "at_key_1",
            ),
            (
                SupplierKind::DigiKeyHub,
                "DigiKeyHub Main",
                dk_url,
                "USD",
                "kps_key_1",
            ),
            (
                SupplierKind::ResellWithMe,
                "ResellWithMe Main",
                rwm_url,
                "USD",
                "rwm_key_1",
            ),
        ];

        let mut account_ids = HashMap::new();
        for (kind, label, base, cur, key) in specs {
            let acc = commerce_svc
                .create_supplier_account(
                    actor,
                    CreateSupplierAccountInput {
                        supplier_kind: kind,
                        account_label: label.to_owned(),
                        base_url: Some(base),
                        default_currency: Some(cur.to_owned()),
                        sync_interval_secs: Some(300),
                        timeout_ms: Some(10_000),
                        enabled: Some(true),
                        api_key: Some(key.to_owned()),
                    },
                )
                .await
                .unwrap();
            account_ids.insert(label.to_owned(), acc.id);
        }

        let results = sync_svc.sync_all_enabled(Some(actor), true).await.unwrap();
        assert_eq!(results.len(), 11);
        for res in &results {
            assert_eq!(
                res.status,
                SyncOutcomeStatus::SyncedUpdated,
                "Failed sync for {}: {:?}",
                res.account_label,
                res.error
            );
        }

        // Verify multi-account Canboso currencies isolated
        let cb1_offers = repo
            .list_offers_by_account(account_ids["Canboso VND"])
            .await
            .unwrap();
        assert_eq!(cb1_offers[0].wholesale_currency, "VND");
        assert_eq!(cb1_offers[0].wholesale_cost, "50000");
        let cb2_offers = repo
            .list_offers_by_account(account_ids["Canboso USD"])
            .await
            .unwrap();
        assert_eq!(cb2_offers[0].wholesale_currency, "USD");
        assert_eq!(cb2_offers[0].wholesale_cost, "12.25");

        // StoreBat exclusions + Muse AI token classification + warranty_days
        let sb_offers = repo
            .list_offers_by_account(account_ids["StoreBat Main"])
            .await
            .unwrap();
        let sb_api_test = sb_offers
            .iter()
            .find(|o| o.external_product_id == "99")
            .unwrap();
        assert!(sb_api_test.is_excluded);
        assert_eq!(
            sb_api_test.product_classification,
            OfferClassification::ExcludedTestItem
        );
        let sb_muse = sb_offers
            .iter()
            .find(|o| o.external_product_id.contains("muse_buff"))
            .unwrap();
        assert_eq!(
            sb_muse.product_classification,
            OfferClassification::ApiProxyService
        );
        let sb_grok = sb_offers
            .iter()
            .find(|o| o.external_product_id == "10")
            .unwrap();
        assert_eq!(sb_grok.warranty_days, Some(30));

        // Sajid & P-AI social boost exclusion & price_per
        for key in ["Sajid Main", "P-AI Main"] {
            let offers = repo.list_offers_by_account(account_ids[key]).await.unwrap();
            let boost = offers
                .iter()
                .find(|o| o.external_product_id == "boost_1")
                .unwrap();
            assert!(boost.is_excluded);
            assert_eq!(
                boost.product_classification,
                OfferClassification::ExcludedSocialBoost
            );
            assert_eq!(boost.price_per, 1000);
        }

        // Scoopy paginated items + ETag 304 on conditional re-sync
        let sc_id = account_ids["Scoopy Dealer"];
        let sc_offers = repo.list_offers_by_account(sc_id).await.unwrap();
        assert_eq!(sc_offers.len(), 2);
        let claude = sc_offers
            .iter()
            .find(|o| o.external_product_id == "sc_1")
            .unwrap();
        assert_eq!(claude.warranty_days, Some(30));
        let muse_sc = sc_offers
            .iter()
            .find(|o| o.external_product_id == "sc_2")
            .unwrap();
        assert_eq!(
            muse_sc.product_classification,
            OfferClassification::ApiProxyService
        );

        // Conditional non-forced sync after interval expiry returns 304 NotModified without dropping offers
        {
            let mut acc = repo
                .find_supplier_account_by_id(sc_id)
                .await
                .unwrap()
                .unwrap();
            acc.last_sync_at = Some(Utc::now() - ChronoDuration::seconds(600));
            repo.update_supplier_account(&acc).await.unwrap();
        }
        let sc_304 = sync_svc
            .sync_account(Some(actor), sc_id, false)
            .await
            .unwrap();
        assert_eq!(sc_304.status, SyncOutcomeStatus::NotModified);
        assert_eq!(repo.list_offers_by_account(sc_id).await.unwrap().len(), 2);

        // NoBlok RUB & prices_updated_at
        let nb_snap = repo
            .find_last_good_snapshot(account_ids["NoBlok Main"])
            .await
            .unwrap()
            .unwrap();
        assert!(nb_snap.prices_updated_at.is_some());
        let nb_offers = repo
            .list_offers_by_account(account_ids["NoBlok Main"])
            .await
            .unwrap();
        assert_eq!(nb_offers.len(), 2);
        assert_eq!(nb_offers[0].wholesale_currency, "RUB");

        // ProdSeller enriched stock count from GET /products/:id
        let ps_offers = repo
            .list_offers_by_account(account_ids["ProdSeller Main"])
            .await
            .unwrap();
        assert_eq!(ps_offers[0].stock_quantity, Some(47));
        assert_eq!(ps_offers[0].wholesale_currency, "USDT");

        // AIToolify `your_cost` & Unlimited stock & duration
        let at_offers = repo
            .list_offers_by_account(account_ids["AIToolify Main"])
            .await
            .unwrap();
        assert_eq!(at_offers[0].wholesale_cost, "7.5");
        assert_eq!(at_offers[0].stock_kind, StockKind::Unlimited);
        assert_eq!(at_offers[0].duration_value, Some(1));

        // DigiKeyHub
        let dk_offers = repo
            .list_offers_by_account(account_ids["DigiKeyHub Main"])
            .await
            .unwrap();
        assert_eq!(dk_offers[0].wholesale_cost, "5");

        // ResellWithMe category resolution & 2-page cursor
        let rwm_offers = repo
            .list_offers_by_account(account_ids["ResellWithMe Main"])
            .await
            .unwrap();
        assert_eq!(rwm_offers.len(), 2);
        assert_eq!(rwm_offers[0].category_hint.as_deref(), Some("AI Tools"));
    }

    #[tokio::test]
    async fn preserves_last_good_snapshot_and_isolates_failures_on_bad_and_partial_pagination() {
        let mode = Arc::new(AtomicUsize::new(0));
        let m_nb = mode.clone();

        let noblok_router = Router::new()
            .route(
                "/balance",
                get(|| async {
                    Json(json!({ "client_id": "nb", "available_balance": "100.00", "currency": "RUB" }))
                }),
            )
            .route(
                "/products",
                get(move |Query(q): Query<HashMap<String, String>>| {
                    let cur_mode = m_nb.load(Ordering::SeqCst);
                    async move {
                        if cur_mode == 0 {
                            (
                                StatusCode::OK,
                                Json(json!({
                                    "items": [{
                                        "id": "nb_good_1",
                                        "name": "Valid Offer",
                                        "unit_price": "250.00",
                                        "currency": "RUB",
                                        "available_stock": 4,
                                        "in_stock": true
                                    }],
                                    "next_cursor": null
                                })),
                            )
                        } else if q.get("cursor").map(String::as_str) == Some("page2_boom") {
                            // Mid-pagination failure on page 2 must NEVER replace existing healthy offers!
                            (
                                StatusCode::BAD_GATEWAY,
                                Json(json!({ "error": { "code": "UPSTREAM_502" } })),
                            )
                        } else {
                            (
                                StatusCode::OK,
                                Json(json!({
                                    "items": [{
                                        "id": "nb_partial_new",
                                        "name": "Partial Page 1",
                                        "unit_price": "300.00",
                                        "currency": "RUB",
                                        "in_stock": true
                                    }],
                                    "next_cursor": "page2_boom"
                                })),
                            )
                        }
                    }
                }),
            );

        let failing_canboso = Router::new()
            .route(
                "/api/v2/telegram-buyer/balance",
                get(|| async { (StatusCode::UNAUTHORIZED, Json(json!({ "success": false }))) }),
            )
            .route(
                "/api/v2/telegram-buyer/products",
                get(|| async { (StatusCode::UNAUTHORIZED, Json(json!({ "success": false }))) }),
            );

        let nb_url = spawn_router(noblok_router).await;
        let fail_url = spawn_router(failing_canboso).await;

        let (repo, audit, commerce_svc, sync_svc) = setup_sync_harness();
        let actor = Uuid::new_v4();

        let nb_acc = commerce_svc
            .create_supplier_account(
                actor,
                CreateSupplierAccountInput {
                    supplier_kind: SupplierKind::NoBlok,
                    account_label: "NoBlok Resilient".to_owned(),
                    base_url: Some(nb_url),
                    default_currency: Some("RUB".to_owned()),
                    sync_interval_secs: Some(60),
                    timeout_ms: Some(5000),
                    enabled: Some(true),
                    api_key: Some("nb_secret_keep_private_99".to_owned()),
                },
            )
            .await
            .unwrap();

        let cb_acc = commerce_svc
            .create_supplier_account(
                actor,
                CreateSupplierAccountInput {
                    supplier_kind: SupplierKind::Canboso,
                    account_label: "Canboso Failing".to_owned(),
                    base_url: Some(fail_url),
                    default_currency: Some("USD".to_owned()),
                    sync_interval_secs: Some(60),
                    timeout_ms: Some(5000),
                    enabled: Some(true),
                    api_key: Some("tgb_bad_key_never_leak".to_owned()),
                },
            )
            .await
            .unwrap();

        // Sync #1: NoBlok succeeds, Canboso fails (error isolated!)
        let batch1 = sync_svc.sync_all_enabled(Some(actor), true).await.unwrap();
        assert_eq!(batch1.len(), 2);
        let nb_res1 = batch1.iter().find(|r| r.account_id == nb_acc.id).unwrap();
        assert_eq!(nb_res1.status, SyncOutcomeStatus::SyncedUpdated);
        let cb_res1 = batch1.iter().find(|r| r.account_id == cb_acc.id).unwrap();
        assert_eq!(cb_res1.status, SyncOutcomeStatus::Error);
        assert!(
            !cb_res1
                .error
                .as_deref()
                .unwrap_or_default()
                .contains("tgb_bad_key_never_leak")
        );

        // Sync #2: Break NoBlok on pagination page 2 -> must preserve `nb_good_1` and previous last-good snapshot!
        mode.store(1, Ordering::SeqCst);
        let nb_res2 = sync_svc
            .sync_account(Some(actor), nb_acc.id, true)
            .await
            .unwrap();
        assert_eq!(nb_res2.status, SyncOutcomeStatus::Error);

        let preserved_offers = repo.list_offers_by_account(nb_acc.id).await.unwrap();
        assert_eq!(preserved_offers.len(), 1);
        assert_eq!(preserved_offers[0].external_product_id, "nb_good_1");

        let last_good = repo
            .find_last_good_snapshot(nb_acc.id)
            .await
            .unwrap()
            .unwrap();
        assert_eq!(last_good.status, "healthy");
        assert!(last_good.raw_payload_json.contains("nb_good_1"));

        // Verify no raw keys appear in any audit log entries
        for ev in audit.events.lock().unwrap().iter() {
            let text = ev.details.as_deref().unwrap_or_default();
            assert!(!text.contains("tgb_bad_key_never_leak"));
            assert!(!text.contains("nb_secret_keep_private_99"));
        }
    }

    #[tokio::test]
    async fn enforces_rate_limit_cooldown_single_flight_and_swr_cache() {
        let hit_counter = Arc::new(AtomicUsize::new(0));
        let hc1 = hit_counter.clone();

        let rl_router = Router::new()
            .route(
                "/api/v2/telegram-buyer/balance",
                get(|| async {
                    Json(json!({ "success": true, "currency": "USD", "balance": 10.0 }))
                }),
            )
            .route(
                "/api/v2/telegram-buyer/products",
                get(move || {
                    let c = hc1.clone();
                    async move {
                        c.fetch_add(1, Ordering::SeqCst);
                        (
                            StatusCode::TOO_MANY_REQUESTS,
                            [
                                ("retry-after", "120"),
                                ("x-ratelimit-penalty-level", "1"),
                                ("x-ratelimit-scope", "buyer_key"),
                            ],
                            Json(json!({ "success": false, "message": "Rate limited" })),
                        )
                    }
                }),
            );

        let healthy_counter = Arc::new(AtomicUsize::new(0));
        let hc2 = healthy_counter.clone();
        let digi_router = Router::new()
            .route(
                "/me",
                get(|| async { Json(json!({ "user": { "id": "u1", "walletBalance": "20" } })) }),
            )
            .route(
                "/products",
                get(move || {
                    let c = hc2.clone();
                    async move {
                        tokio::time::sleep(Duration::from_millis(50)).await;
                        c.fetch_add(1, Ordering::SeqCst);
                        Json(json!({
                            "products": [{
                                "id": "dk_swr_1",
                                "name": "Cached License",
                                "description": "Valid",
                                "currency": "USDT",
                                "unitPrice": "8.5",
                                "minQuantity": 1,
                                "maxQuantity": 5,
                                "fulfillmentMode": "AUTOMATIC",
                                "inputPrompt": ""
                            }]
                        }))
                    }
                }),
            );

        let rl_url = spawn_router(rl_router).await;
        let dk_url = spawn_router(digi_router).await;
        let (_repo, _audit, commerce_svc, sync_svc) = setup_sync_harness();
        let actor = Uuid::new_v4();

        let rl_acc = commerce_svc
            .create_supplier_account(
                actor,
                CreateSupplierAccountInput {
                    supplier_kind: SupplierKind::Canboso,
                    account_label: "RateLimited Canboso".to_owned(),
                    base_url: Some(rl_url),
                    default_currency: Some("USD".to_owned()),
                    sync_interval_secs: Some(60),
                    timeout_ms: Some(5000),
                    enabled: Some(true),
                    api_key: Some("tgb_rl_test_key".to_owned()),
                },
            )
            .await
            .unwrap();

        let first = sync_svc
            .sync_account(Some(actor), rl_acc.id, true)
            .await
            .unwrap();
        assert_eq!(first.status, SyncOutcomeStatus::RateLimited);
        assert!(first.rate_limit_until.is_some());
        assert_eq!(hit_counter.load(Ordering::SeqCst), 1);

        // Immediate retry must be blocked locally during cooldown (prevents Canboso escalation)
        let second = sync_svc
            .sync_account(Some(actor), rl_acc.id, true)
            .await
            .unwrap();
        assert_eq!(second.status, SyncOutcomeStatus::RateLimited);
        assert_eq!(hit_counter.load(Ordering::SeqCst), 1);

        // Single-flight deduplication + SWR cache test on healthy account
        let dk_acc = commerce_svc
            .create_supplier_account(
                actor,
                CreateSupplierAccountInput {
                    supplier_kind: SupplierKind::DigiKeyHub,
                    account_label: "SingleFlight DigiKey".to_owned(),
                    base_url: Some(dk_url),
                    default_currency: Some("USD".to_owned()),
                    sync_interval_secs: Some(120),
                    timeout_ms: Some(5000),
                    enabled: Some(true),
                    api_key: Some("kps_sf_test_key".to_owned()),
                },
            )
            .await
            .unwrap();

        let (r1, r2) = tokio::join!(
            sync_svc.sync_account(Some(actor), dk_acc.id, false),
            sync_svc.sync_account(Some(actor), dk_acc.id, false),
        );
        let statuses = [r1.unwrap().status, r2.unwrap().status];
        assert!(statuses.contains(&SyncOutcomeStatus::SyncedUpdated));
        assert!(statuses.contains(&SyncOutcomeStatus::SkippedNotDue));
        assert_eq!(healthy_counter.load(Ordering::SeqCst), 1);

        let cached = sync_svc
            .get_cached_catalog(dk_acc.id)
            .await
            .unwrap()
            .unwrap();
        assert!(!cached.is_stale);
        assert_eq!(cached.offers.len(), 1);
        assert_eq!(cached.offers[0].external_product_id, "dk_swr_1");
    }

    #[tokio::test]
    async fn tracks_price_availability_removal_and_restoration_changes_preserving_offer_ids() {
        let phase = Arc::new(AtomicUsize::new(1));
        let ph = phase.clone();

        let dynamic_router = Router::new()
            .route("/balance", get(|| async { Json(json!({ "success": true, "balance": 50.0, "currency": "USDT" })) }))
            .route(
                "/products",
                get(move || {
                    let p = ph.load(Ordering::SeqCst);
                    async move {
                        let products = match p {
                            1 => json!([
                                { "id": 1, "name": "Offer A", "your_cost": 10.0, "stock": 5, "is_unlimited": false },
                                { "id": 2, "name": "Offer B", "your_cost": 20.0, "stock": 3, "is_unlimited": false },
                                { "id": 3, "name": "Offer C", "your_cost": 30.0, "stock": 2, "is_unlimited": false }
                            ]),
                            2 => json!([
                                { "id": 1, "name": "Offer A", "your_cost": 11.25, "stock": 5, "is_unlimited": false },
                                { "id": 2, "name": "Offer B", "your_cost": 20.0, "stock": 0, "is_unlimited": false }
                            ]),
                            _ => json!([
                                { "id": 1, "name": "Offer A", "your_cost": 11.25, "stock": 5, "is_unlimited": false },
                                { "id": 2, "name": "Offer B", "your_cost": 20.0, "stock": 0, "is_unlimited": false },
                                { "id": 3, "name": "Offer C", "your_cost": 28.0, "stock": 4, "is_unlimited": false }
                            ]),
                        };
                        Json(json!({ "success": true, "products": products }))
                    }
                }),
            );

        let url = spawn_router(dynamic_router).await;
        let (repo, _audit, commerce_svc, sync_svc) = setup_sync_harness();
        let actor = Uuid::new_v4();
        let acc = commerce_svc
            .create_supplier_account(
                actor,
                CreateSupplierAccountInput {
                    supplier_kind: SupplierKind::AiToolifyStudio,
                    account_label: "Diff Tracker".to_owned(),
                    base_url: Some(url),
                    default_currency: Some("USD".to_owned()),
                    sync_interval_secs: Some(60),
                    timeout_ms: Some(5000),
                    enabled: Some(true),
                    api_key: Some("at_diff_key".to_owned()),
                },
            )
            .await
            .unwrap();

        let res1 = sync_svc
            .sync_account(Some(actor), acc.id, true)
            .await
            .unwrap();
        assert_eq!(res1.diff.as_ref().unwrap().created_count, 3);
        let offer3_id_initial = repo
            .list_offers_by_account(acc.id)
            .await
            .unwrap()
            .into_iter()
            .find(|o| o.external_product_id == "3")
            .unwrap()
            .id;

        phase.store(2, Ordering::SeqCst);
        let res2 = sync_svc
            .sync_account(Some(actor), acc.id, true)
            .await
            .unwrap();
        let diff2 = res2.diff.as_ref().unwrap();
        assert_eq!(diff2.price_changed_count, 1);
        assert_eq!(diff2.availability_changed_count, 1);
        assert_eq!(diff2.removed_count, 1);

        let after2 = repo.list_offers_by_account(acc.id).await.unwrap();
        let removed_c = after2
            .iter()
            .find(|o| o.external_product_id == "3")
            .unwrap();
        assert_eq!(removed_c.id, offer3_id_initial);
        assert_eq!(removed_c.stock_kind, StockKind::Removed);
        assert!(!removed_c.is_available);

        phase.store(3, Ordering::SeqCst);
        let res3 = sync_svc
            .sync_account(Some(actor), acc.id, true)
            .await
            .unwrap();
        assert_eq!(res3.diff.as_ref().unwrap().restored_count, 1);

        let restored_c = repo
            .list_offers_by_account(acc.id)
            .await
            .unwrap()
            .into_iter()
            .find(|o| o.external_product_id == "3")
            .unwrap();
        assert_eq!(restored_c.id, offer3_id_initial);
        assert!(restored_c.is_available);
        assert_eq!(restored_c.wholesale_cost, "28");

        let changes = repo.list_offer_changes(Some(acc.id), 20).await.unwrap();
        assert!(
            changes
                .iter()
                .any(|c| c.change_kind == OfferChangeKind::PriceChanged)
        );
        assert!(
            changes
                .iter()
                .any(|c| c.change_kind == OfferChangeKind::Removed)
        );
        assert!(
            changes
                .iter()
                .any(|c| c.change_kind == OfferChangeKind::Restored)
        );
    }

    #[tokio::test]
    async fn pre_save_test_connection_validates_get_only_without_persisting_and_redacts_secrets() {
        let router = Router::new()
            .route(
                "/balance",
                get(|| async {
                    Json(json!({ "success": true, "balance": 19.75, "currency": "USDT" }))
                }),
            )
            .route(
                "/products",
                get(|headers: HeaderMap| async move {
                    let auth = headers
                        .get("authorization")
                        .and_then(|v| v.to_str().ok())
                        .unwrap_or_default();
                    if auth == "Bearer sk_good_presave" {
                        (
                            StatusCode::OK,
                            Json(json!({
                                "success": true,
                                "products": [{
                                    "id": 10,
                                    "name": "Claude Pro 1 Month",
                                    "your_cost": 15.0,
                                    "stock": 8,
                                    "is_unlimited": false
                                }]
                            })),
                        )
                    } else {
                        (
                            StatusCode::UNAUTHORIZED,
                            Json(json!({ "success": false, "error": format!("bad {auth}") })),
                        )
                    }
                }),
            );

        let url = spawn_router(router).await;
        let (repo, audit, _commerce_svc, sync_svc) = setup_sync_harness();
        let actor = Uuid::new_v4();

        let ok_res = sync_svc
            .test_connection(
                actor,
                TestSupplierConnectionInput {
                    account_id: None,
                    supplier_kind: SupplierKind::AiToolifyStudio,
                    base_url: Some(url.clone()),
                    timeout_ms: Some(5000),
                    api_key: Some("sk_good_presave".to_owned()),
                },
            )
            .await
            .unwrap();
        assert!(ok_res.ok);
        assert_eq!(ok_res.connection_status, SupplierConnectionStatus::Healthy);
        assert_eq!(ok_res.product_count, 1);
        assert_eq!(ok_res.available_product_count, 1);
        assert_eq!(ok_res.finite_stock_total, 8);
        assert_eq!(ok_res.wallet_balance.as_deref(), Some("19.75"));
        assert_eq!(ok_res.wallet_currency.as_deref(), Some("USDT"));
        assert!(repo.list_supplier_accounts().await.unwrap().is_empty());
        assert!(repo.list_offers(None, true, 100).await.unwrap().is_empty());

        let bad_res = sync_svc
            .test_connection(
                actor,
                TestSupplierConnectionInput {
                    account_id: None,
                    supplier_kind: SupplierKind::AiToolifyStudio,
                    base_url: Some(url),
                    timeout_ms: Some(5000),
                    api_key: Some("sk_bad_secret_xyz".to_owned()),
                },
            )
            .await
            .unwrap();
        assert!(!bad_res.ok);
        assert_eq!(bad_res.connection_status, SupplierConnectionStatus::Error);
        assert!(!bad_res.error.as_deref().unwrap_or_default().contains("sk_bad_secret_xyz"));

        for ev in audit.events.lock().unwrap().iter() {
            let details = ev.details.as_deref().unwrap_or_default();
            assert!(!details.contains("sk_good_presave"));
            assert!(!details.contains("sk_bad_secret_xyz"));
        }
    }
}
