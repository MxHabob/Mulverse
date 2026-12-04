use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::fmt;
use uuid::Uuid;
use zeroize::Zeroize;

/// Supported digital-product supplier adapters / families.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum SupplierKind {
    Canboso,
    StoreBat,
    SajidOfficial,
    PaiWorld,
    Scoopy,
    NoBlok,
    ProdSeller,
    AiToolifyStudio,
    DigiKeyHub,
    ResellWithMe,
}

impl SupplierKind {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Canboso => "canboso",
            Self::StoreBat => "storebat",
            Self::SajidOfficial => "sajid_official",
            Self::PaiWorld => "pai_world",
            Self::Scoopy => "scoopy",
            Self::NoBlok => "noblok",
            Self::ProdSeller => "prodseller",
            Self::AiToolifyStudio => "aitoolify_studio",
            Self::DigiKeyHub => "digikeyhub",
            Self::ResellWithMe => "resellwithme",
        }
    }

    pub fn from_str(raw: &str) -> Option<Self> {
        match raw.trim().to_ascii_lowercase().as_str() {
            "canboso" => Some(Self::Canboso),
            "storebat" => Some(Self::StoreBat),
            "sajid_official" | "sajid" => Some(Self::SajidOfficial),
            "pai_world" | "p_ai_world" => Some(Self::PaiWorld),
            "scoopy" => Some(Self::Scoopy),
            "noblok" => Some(Self::NoBlok),
            "prodseller" => Some(Self::ProdSeller),
            "aitoolify_studio" | "aitoolify" => Some(Self::AiToolifyStudio),
            "digikeyhub" => Some(Self::DigiKeyHub),
            "resellwithme" => Some(Self::ResellWithMe),
            _ => None,
        }
    }

    pub fn all() -> &'static [SupplierKind] {
        &[
            Self::Canboso,
            Self::StoreBat,
            Self::SajidOfficial,
            Self::PaiWorld,
            Self::Scoopy,
            Self::NoBlok,
            Self::ProdSeller,
            Self::AiToolifyStudio,
            Self::DigiKeyHub,
            Self::ResellWithMe,
        ]
    }

    pub fn display_name(&self) -> &'static str {
        match self {
            Self::Canboso => "Canboso",
            Self::StoreBat => "StoreBat (VenteBot)",
            Self::SajidOfficial => "Sajid Official",
            Self::PaiWorld => "P-AI World",
            Self::Scoopy => "Scoopy",
            Self::NoBlok => "NoBlok",
            Self::ProdSeller => "ProdSeller",
            Self::AiToolifyStudio => "AIToolify Studio",
            Self::DigiKeyHub => "DigiKeyHub",
            Self::ResellWithMe => "ResellWithMe",
        }
    }

    /// Verifies that an outbound GET relative path belongs strictly to this supplier's documented read-only endpoints.
    /// Financial / mutation routes (purchase, orders, topups, key rotation) are unconditionally rejected.
    pub fn is_allowed_read_only_path(&self, rel_path: &str) -> bool {
        if !rel_path.starts_with('/')
            || rel_path.contains("..")
            || rel_path.contains("//")
            || rel_path.contains('\\')
            || rel_path.contains('?')
            || rel_path.contains('#')
            || rel_path.contains('@')
        {
            return false;
        }

        let clean = rel_path.trim_end_matches('/');
        let is_single_id_suffix = |prefix: &str| -> bool {
            if let Some(rest) = clean.strip_prefix(prefix) {
                !rest.is_empty()
                    && !rest.contains('/')
                    && rest
                        .chars()
                        .all(|c| c.is_ascii_alphanumeric() || matches!(c, '_' | '-'))
            } else {
                false
            }
        };

        match self {
            Self::Canboso => matches!(
                clean,
                "/api/v2/telegram-buyer/products" | "/api/v2/telegram-buyer/balance"
            ),
            Self::StoreBat => matches!(
                clean,
                "/api/reseller/me" | "/api/reseller/products" | "/api/reseller/muse-buff"
            ),
            Self::SajidOfficial | Self::PaiWorld => {
                matches!(clean, "/api/v1/me" | "/api/v1/products" | "/api/v1/quote")
            }
            Self::Scoopy => {
                matches!(clean, "/me" | "/products" | "/catalog/stock")
                    || is_single_id_suffix("/products/")
            }
            Self::NoBlok => {
                matches!(clean, "/balance" | "/products") || is_single_id_suffix("/products/")
            }
            Self::ProdSeller => {
                matches!(clean, "/balance" | "/products") || is_single_id_suffix("/products/")
            }
            Self::AiToolifyStudio => matches!(clean, "/balance" | "/me" | "/products"),
            Self::DigiKeyHub => matches!(clean, "/me" | "/products"),
            Self::ResellWithMe => {
                matches!(clean, "/me" | "/categories" | "/products")
                    || is_single_id_suffix("/products/")
            }
        }
    }

    pub fn default_base_url(&self) -> &'static str {
        match self {
            Self::Canboso => "https://canboso.com",
            Self::StoreBat => "https://batman.sarl",
            Self::SajidOfficial => "https://sajidofficial.com",
            Self::PaiWorld => "https://p-ai.world",
            Self::Scoopy => "https://scoopyvn.shop/api/shop/v1",
            Self::NoBlok => "https://noblok.mytunnel.org/api/v1",
            Self::ProdSeller => "https://prodseller.com/v1",
            Self::AiToolifyStudio => "https://bot.aitoolifystudio.io/api/reseller/v1",
            Self::DigiKeyHub => "https://digikeyhub.com/api/customer",
            Self::ResellWithMe => "https://resellwithme.com/api/v2",
        }
    }

    pub fn default_auth_mode(&self) -> SupplierAuthMode {
        match self {
            Self::Canboso => SupplierAuthMode::HeaderXBuyerKey,
            Self::StoreBat => SupplierAuthMode::HeaderXResellerKey,
            Self::SajidOfficial | Self::PaiWorld | Self::ProdSeller => {
                SupplierAuthMode::HeaderXApiKey
            }
            Self::Scoopy | Self::AiToolifyStudio | Self::ResellWithMe => {
                SupplierAuthMode::HeaderBearerOrXApiKey
            }
            Self::NoBlok | Self::DigiKeyHub => SupplierAuthMode::HeaderBearer,
        }
    }
}

/// Strictly header-based credential transport (query-string key transport is prohibited).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum SupplierAuthMode {
    HeaderXBuyerKey,
    HeaderXResellerKey,
    HeaderXApiKey,
    HeaderBearer,
    HeaderBearerOrXApiKey,
}

impl SupplierAuthMode {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::HeaderXBuyerKey => "header_x_buyer_key",
            Self::HeaderXResellerKey => "header_x_reseller_key",
            Self::HeaderXApiKey => "header_x_api_key",
            Self::HeaderBearer => "header_bearer",
            Self::HeaderBearerOrXApiKey => "header_bearer_or_x_api_key",
        }
    }

    pub fn from_str(raw: &str) -> Option<Self> {
        match raw.trim().to_ascii_lowercase().as_str() {
            "header_x_buyer_key" => Some(Self::HeaderXBuyerKey),
            "header_x_reseller_key" => Some(Self::HeaderXResellerKey),
            "header_x_api_key" => Some(Self::HeaderXApiKey),
            "header_bearer" => Some(Self::HeaderBearer),
            "header_bearer_or_x_api_key" => Some(Self::HeaderBearerOrXApiKey),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum SupplierConnectionStatus {
    Unconfigured,
    Healthy,
    Degraded,
    RateLimited,
    Error,
}

impl SupplierConnectionStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Unconfigured => "unconfigured",
            Self::Healthy => "healthy",
            Self::Degraded => "degraded",
            Self::RateLimited => "rate_limited",
            Self::Error => "error",
        }
    }

    pub fn from_str(raw: &str) -> Option<Self> {
        match raw.trim().to_ascii_lowercase().as_str() {
            "unconfigured" => Some(Self::Unconfigured),
            "healthy" => Some(Self::Healthy),
            "degraded" => Some(Self::Degraded),
            "rate_limited" => Some(Self::RateLimited),
            "error" => Some(Self::Error),
            _ => None,
        }
    }
}

/// Commerce Console RBAC permissions (default-deny for all unauthorized users).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum CommercePermission {
    Read,
    Write,
    Publish,
}

impl CommercePermission {
    pub fn resource(&self) -> &'static str {
        "commerce"
    }

    pub fn action(&self) -> &'static str {
        match self {
            Self::Read => "read",
            Self::Write => "write",
            Self::Publish => "publish",
        }
    }
}

/// In-memory plaintext supplier credential that redacts Debug output and zeroizes on drop.
#[derive(Clone)]
pub struct SupplierSecretPlaintext(String);

impl Drop for SupplierSecretPlaintext {
    fn drop(&mut self) {
        self.0.zeroize();
    }
}

impl SupplierSecretPlaintext {
    pub fn new(secret: impl Into<String>) -> Self {
        Self(secret.into())
    }

    pub fn expose(&self) -> &str {
        &self.0
    }
}

impl fmt::Debug for SupplierSecretPlaintext {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str("SupplierSecretPlaintext([REDACTED])")
    }
}

/// Internal persisted supplier account record (ciphertext never crosses public/DTO boundaries).
#[derive(Clone)]
pub struct SupplierAccountRecord {
    pub id: Uuid,
    pub supplier_kind: SupplierKind,
    pub account_label: String,
    pub base_url: String,
    pub auth_mode: SupplierAuthMode,
    pub api_key_ciphertext: Option<String>,
    pub api_key_hint: Option<String>,
    pub encryption_key_version: i32,
    pub enabled: bool,
    pub sync_interval_secs: i32,
    pub default_currency: String,
    pub timeout_ms: i32,
    pub etag: Option<String>,
    pub connection_status: SupplierConnectionStatus,
    pub last_sync_at: Option<DateTime<Utc>>,
    pub last_success_at: Option<DateTime<Utc>>,
    pub last_latency_ms: Option<i32>,
    pub last_error: Option<String>,
    pub rate_limit_until: Option<DateTime<Utc>>,
    pub wallet_balance: Option<String>,
    pub wallet_currency: Option<String>,
    pub metadata_json: Option<String>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

impl fmt::Debug for SupplierAccountRecord {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.debug_struct("SupplierAccountRecord")
            .field("id", &self.id)
            .field("supplier_kind", &self.supplier_kind)
            .field("account_label", &self.account_label)
            .field("base_url", &self.base_url)
            .field("has_api_key", &self.api_key_ciphertext.is_some())
            .field("api_key_hint", &self.api_key_hint)
            .field("enabled", &self.enabled)
            .field("connection_status", &self.connection_status)
            .finish()
    }
}

/// Safe admin-facing representation of a supplier account (never contains secrets or ciphertext).
#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct SupplierAccountSummary {
    pub id: Uuid,
    pub supplier_kind: SupplierKind,
    pub account_label: String,
    pub base_url: String,
    pub auth_mode: SupplierAuthMode,
    pub has_api_key: bool,
    pub api_key_hint: Option<String>,
    pub encryption_key_version: i32,
    pub enabled: bool,
    pub sync_interval_secs: i32,
    pub default_currency: String,
    pub timeout_ms: i32,
    pub connection_status: SupplierConnectionStatus,
    pub last_sync_at: Option<DateTime<Utc>>,
    pub last_success_at: Option<DateTime<Utc>>,
    pub last_latency_ms: Option<i32>,
    pub last_error: Option<String>,
    pub rate_limit_until: Option<DateTime<Utc>>,
    pub wallet_balance: Option<String>,
    pub wallet_currency: Option<String>,
    pub product_count: usize,
    pub available_product_count: usize,
    pub excluded_product_count: usize,
    pub finite_stock_total: i64,
    pub non_finite_available_count: usize,
    pub offer_currencies: Vec<String>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

impl SupplierAccountSummary {
    pub fn with_offer_metrics<'a>(
        mut self,
        offers: impl IntoIterator<Item = &'a SupplierOfferRecord>,
    ) -> Self {
        let mut total = 0usize;
        let mut available = 0usize;
        let mut excluded = 0usize;
        let mut finite_stock = 0i64;
        let mut non_finite_avail = 0usize;
        let mut currencies = std::collections::BTreeSet::new();

        for offer in offers {
            if offer.stock_kind == StockKind::Removed {
                continue;
            }
            total += 1;
            if offer.is_excluded {
                excluded += 1;
            } else if offer.is_available {
                available += 1;
                match offer.stock_kind {
                    StockKind::Finite => {
                        finite_stock += i64::from(offer.stock_quantity.unwrap_or(0).max(0));
                    }
                    StockKind::Unlimited | StockKind::OnDemand => {
                        non_finite_avail += 1;
                    }
                    StockKind::Removed => {}
                }
            }
            if !offer.wholesale_currency.trim().is_empty() {
                currencies.insert(offer.wholesale_currency.trim().to_ascii_uppercase());
            }
        }

        self.product_count = total;
        self.available_product_count = available;
        self.excluded_product_count = excluded;
        self.finite_stock_total = finite_stock;
        self.non_finite_available_count = non_finite_avail;
        self.offer_currencies = currencies.into_iter().collect();
        self
    }
}

impl From<&SupplierAccountRecord> for SupplierAccountSummary {
    fn from(record: &SupplierAccountRecord) -> Self {
        Self {
            id: record.id,
            supplier_kind: record.supplier_kind,
            account_label: record.account_label.clone(),
            base_url: record.base_url.clone(),
            auth_mode: record.auth_mode,
            has_api_key: record.api_key_ciphertext.is_some(),
            api_key_hint: record.api_key_hint.clone(),
            encryption_key_version: record.encryption_key_version,
            enabled: record.enabled,
            sync_interval_secs: record.sync_interval_secs,
            default_currency: record.default_currency.clone(),
            timeout_ms: record.timeout_ms,
            connection_status: record.connection_status,
            last_sync_at: record.last_sync_at,
            last_success_at: record.last_success_at,
            last_latency_ms: record.last_latency_ms,
            last_error: record.last_error.clone(),
            rate_limit_until: record.rate_limit_until,
            wallet_balance: record.wallet_balance.clone(),
            wallet_currency: record.wallet_currency.clone(),
            product_count: 0,
            available_product_count: 0,
            excluded_product_count: 0,
            finite_stock_total: 0,
            non_finite_available_count: 0,
            offer_currencies: Vec::new(),
            created_at: record.created_at,
            updated_at: record.updated_at,
        }
    }
}

/// Product distribution classification separating regular digital goods, official credits,
/// intermediate API proxy/token services, and automatically excluded items.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum OfferClassification {
    StandardDigital,
    OfficialCredit,
    ApiProxyService,
    ExcludedSocialBoost,
    ExcludedTestItem,
}

impl OfferClassification {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::StandardDigital => "standard_digital",
            Self::OfficialCredit => "official_credit",
            Self::ApiProxyService => "api_proxy_service",
            Self::ExcludedSocialBoost => "excluded_social_boost",
            Self::ExcludedTestItem => "excluded_test_item",
        }
    }

    pub fn from_str(raw: &str) -> Self {
        match raw.trim().to_ascii_lowercase().as_str() {
            "official_credit" => Self::OfficialCredit,
            "api_proxy_service" => Self::ApiProxyService,
            "excluded_social_boost" => Self::ExcludedSocialBoost,
            "excluded_test_item" => Self::ExcludedTestItem,
            _ => Self::StandardDigital,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum StockKind {
    Finite,
    Unlimited,
    OnDemand,
    Removed,
}

impl StockKind {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Finite => "finite",
            Self::Unlimited => "unlimited",
            Self::OnDemand => "on_demand",
            Self::Removed => "removed",
        }
    }

    pub fn from_str(raw: &str) -> Self {
        match raw.trim().to_ascii_lowercase().as_str() {
            "finite" => Self::Finite,
            "unlimited" => Self::Unlimited,
            "removed" => Self::Removed,
            _ => Self::OnDemand,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum DurationUnit {
    Day,
    Month,
    Year,
}

impl DurationUnit {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Day => "day",
            Self::Month => "month",
            Self::Year => "year",
        }
    }

    pub fn from_str(raw: &str) -> Option<Self> {
        match raw.trim().to_ascii_lowercase().as_str() {
            "day" | "days" => Some(Self::Day),
            "month" | "months" => Some(Self::Month),
            "year" | "years" => Some(Self::Year),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum ActivationMode {
    Account,
    Slot,
    AccountUpgrade,
    LicenseKey,
    EmailService,
    TokenTopup,
    Manual,
    InstantCode,
    Unspecified,
}

impl ActivationMode {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Account => "account",
            Self::Slot => "slot",
            Self::AccountUpgrade => "account_upgrade",
            Self::LicenseKey => "license_key",
            Self::EmailService => "email_service",
            Self::TokenTopup => "token_topup",
            Self::Manual => "manual",
            Self::InstantCode => "instant_code",
            Self::Unspecified => "unspecified",
        }
    }

    pub fn from_str(raw: &str) -> Self {
        match raw.trim().to_ascii_lowercase().as_str() {
            "account" => Self::Account,
            "slot" => Self::Slot,
            "account_upgrade" => Self::AccountUpgrade,
            "license_key" => Self::LicenseKey,
            "email_service" => Self::EmailService,
            "token_topup" => Self::TokenTopup,
            "manual" => Self::Manual,
            "instant_code" => Self::InstantCode,
            _ => Self::Unspecified,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum OfferChangeKind {
    Created,
    PriceChanged,
    AvailabilityChanged,
    PriceAndAvailabilityChanged,
    Removed,
    Restored,
}

impl OfferChangeKind {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Created => "created",
            Self::PriceChanged => "price_changed",
            Self::AvailabilityChanged => "availability_changed",
            Self::PriceAndAvailabilityChanged => "price_and_availability_changed",
            Self::Removed => "removed",
            Self::Restored => "restored",
        }
    }

    pub fn from_str(raw: &str) -> Self {
        match raw.trim().to_ascii_lowercase().as_str() {
            "created" => Self::Created,
            "price_changed" => Self::PriceChanged,
            "availability_changed" => Self::AvailabilityChanged,
            "price_and_availability_changed" => Self::PriceAndAvailabilityChanged,
            "removed" => Self::Removed,
            "restored" => Self::Restored,
            _ => Self::Created,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq, utoipa::ToSchema)]
pub struct SupplierBalanceSnapshot {
    pub amount: String,
    pub currency: String,
    pub reserved_amount: Option<String>,
    pub account_identifier: Option<String>,
    pub tier: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default, utoipa::ToSchema)]
pub struct SupplierRateLimitInfo {
    pub limit: Option<i32>,
    pub remaining: Option<i32>,
    pub reset_at: Option<DateTime<Utc>>,
    pub retry_after_secs: Option<u64>,
    pub penalty_level: Option<String>,
    pub scope: Option<String>,
}

/// Normalized read-only offer produced by any supplier adapter without fabricating missing fields.
#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct NormalizedSupplierOffer {
    pub external_product_id: String,
    pub name: String,
    pub description: Option<String>,
    pub category_hint: Option<String>,
    pub product_classification: OfferClassification,
    pub wholesale_cost: String,
    pub wholesale_currency: String,
    pub reference_retail_price: Option<String>,
    pub stock_kind: StockKind,
    pub stock_quantity: Option<i32>,
    pub duration_value: Option<i32>,
    pub duration_unit: Option<DurationUnit>,
    pub warranty_kind: Option<String>,
    pub warranty_days: Option<i32>,
    pub warranty_summary: Option<String>,
    pub activation_mode: ActivationMode,
    pub delivery_mode: Option<String>,
    pub min_quantity: i32,
    pub max_quantity: Option<i32>,
    pub price_per: i32,
    pub promotions_json: Option<String>,
    pub requirements_json: Option<String>,
    pub raw_metadata_json: Option<String>,
    pub is_available: bool,
    pub is_excluded: bool,
    pub exclusion_reason: Option<String>,
}

/// Output of a read-only supplier adapter fetch before persistence.
#[derive(Debug, Clone)]
pub struct SupplierCatalogFetch {
    pub balance: Option<SupplierBalanceSnapshot>,
    pub balance_error: Option<String>,
    pub offers: Vec<NormalizedSupplierOffer>,
    pub etag: Option<String>,
    pub not_modified: bool,
    pub prices_updated_at: Option<DateTime<Utc>>,
    pub rate_limit: SupplierRateLimitInfo,
    pub raw_payload_json: String,
    pub pages_fetched: usize,
    pub metadata_json: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct SupplierSnapshotRecord {
    pub id: Uuid,
    pub supplier_account_id: Uuid,
    pub is_last_good: bool,
    pub product_count: i32,
    pub raw_payload_json: String,
    pub prices_updated_at: Option<DateTime<Utc>>,
    pub fetched_at: DateTime<Utc>,
    pub latency_ms: Option<i32>,
    pub status: String,
    pub error_message: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct SupplierOfferRecord {
    pub id: Uuid,
    pub supplier_account_id: Uuid,
    pub external_product_id: String,
    pub name: String,
    pub description: Option<String>,
    pub category_hint: Option<String>,
    pub product_classification: OfferClassification,
    pub wholesale_cost: String,
    pub wholesale_currency: String,
    pub reference_retail_price: Option<String>,
    pub stock_kind: StockKind,
    pub stock_quantity: Option<i32>,
    pub duration_value: Option<i32>,
    pub duration_unit: Option<DurationUnit>,
    pub warranty_kind: Option<String>,
    pub warranty_days: Option<i32>,
    pub warranty_summary: Option<String>,
    pub activation_mode: ActivationMode,
    pub delivery_mode: Option<String>,
    pub min_quantity: i32,
    pub max_quantity: Option<i32>,
    pub price_per: i32,
    pub promotions_json: Option<String>,
    pub requirements_json: Option<String>,
    pub raw_metadata_json: Option<String>,
    pub is_available: bool,
    pub is_excluded: bool,
    pub exclusion_reason: Option<String>,
    pub first_seen_at: DateTime<Utc>,
    pub last_seen_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct SupplierOfferChangeRecord {
    pub id: Uuid,
    pub supplier_account_id: Uuid,
    pub supplier_offer_id: Uuid,
    pub external_product_id: String,
    pub snapshot_id: Uuid,
    pub change_kind: OfferChangeKind,
    pub previous_cost: Option<String>,
    pub new_cost: Option<String>,
    pub currency: String,
    pub previous_available: Option<bool>,
    pub new_available: Option<bool>,
    pub previous_stock_quantity: Option<i32>,
    pub new_stock_quantity: Option<i32>,
    pub detected_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize, utoipa::ToSchema)]
pub struct CatalogSyncDiffSummary {
    pub offers_total: usize,
    pub offers_available: usize,
    pub offers_excluded: usize,
    pub created_count: usize,
    pub price_changed_count: usize,
    pub availability_changed_count: usize,
    pub removed_count: usize,
    pub restored_count: usize,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum SyncOutcomeStatus {
    SyncedUpdated,
    NotModified,
    SyncedDegradedBalance,
    RateLimited,
    Error,
    SkippedDisabled,
    SkippedNotDue,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct SyncAccountResult {
    pub account_id: Uuid,
    pub supplier_kind: SupplierKind,
    pub account_label: String,
    pub status: SyncOutcomeStatus,
    pub connection_status: SupplierConnectionStatus,
    pub latency_ms: Option<i32>,
    pub product_count: Option<i32>,
    pub pages_fetched: usize,
    pub diff: Option<CatalogSyncDiffSummary>,
    pub wallet_balance: Option<String>,
    pub wallet_currency: Option<String>,
    pub rate_limit_until: Option<DateTime<Utc>>,
    pub error: Option<String>,
    pub synced_at: DateTime<Utc>,
}

/// Non-persistent GET-only connectivity & contract check request (before saving or rotating an account).
#[derive(Deserialize, utoipa::ToSchema)]
pub struct TestSupplierConnectionInput {
    pub account_id: Option<Uuid>,
    pub supplier_kind: SupplierKind,
    pub base_url: Option<String>,
    pub timeout_ms: Option<i32>,
    /// Optional raw key for testing before saving; never persisted, echoed, or logged.
    pub api_key: Option<String>,
}

impl fmt::Debug for TestSupplierConnectionInput {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.debug_struct("TestSupplierConnectionInput")
            .field("account_id", &self.account_id)
            .field("supplier_kind", &self.supplier_kind)
            .field("base_url", &self.base_url)
            .field("timeout_ms", &self.timeout_ms)
            .field(
                "has_api_key",
                &self.api_key.as_ref().is_some_and(|s| !s.trim().is_empty()),
            )
            .finish()
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct TestSupplierConnectionResult {
    pub ok: bool,
    pub supplier_kind: SupplierKind,
    pub base_url: String,
    pub connection_status: SupplierConnectionStatus,
    pub latency_ms: i32,
    pub product_count: usize,
    pub available_product_count: usize,
    pub excluded_product_count: usize,
    pub finite_stock_total: i64,
    pub non_finite_available_count: usize,
    pub pages_fetched: usize,
    pub wallet_balance: Option<String>,
    pub wallet_currency: Option<String>,
    pub offer_currencies: Vec<String>,
    pub rate_limit_until: Option<DateTime<Utc>>,
    pub error: Option<String>,
    pub checked_at: DateTime<Utc>,
}

// =============================================================================
// Task 3: Pricing Engine, FX Rates, Canonical Packaging & Publish Contracts
// =============================================================================

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct FxRateRecord {
    pub id: Uuid,
    pub from_currency: String,
    pub to_currency: String,
    pub rate: String,
    pub is_active: bool,
    pub notes: Option<String>,
    pub updated_by: Option<String>,
    pub effective_at: DateTime<Utc>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct FxRateHistoryRecord {
    pub id: Uuid,
    pub fx_rate_id: Uuid,
    pub from_currency: String,
    pub to_currency: String,
    pub previous_rate: Option<String>,
    pub new_rate: String,
    pub is_active: bool,
    pub notes: Option<String>,
    pub changed_by: Option<String>,
    pub effective_at: DateTime<Utc>,
    pub recorded_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct UpsertFxRateInput {
    pub from_currency: String,
    pub to_currency: String,
    pub rate: String,
    pub is_active: Option<bool>,
    pub notes: Option<String>,
    #[serde(default)]
    pub effective_at: Option<DateTime<Utc>>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum OperationalExpenseMode {
    Fixed,
    Percent,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq, utoipa::ToSchema)]
pub struct OperationalExpenseItem {
    pub name: String,
    pub mode: OperationalExpenseMode,
    pub value: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq, utoipa::ToSchema)]
pub struct OperationalExpenseLineItem {
    pub name: String,
    pub mode: OperationalExpenseMode,
    pub configured_value: String,
    pub amount: String,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum ProfitMode {
    Markup,
    Margin,
    Fixed,
    PercentPlusFixed,
}

impl ProfitMode {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Markup => "markup",
            Self::Margin => "margin",
            Self::Fixed => "fixed",
            Self::PercentPlusFixed => "percent_plus_fixed",
        }
    }

    pub fn from_str(raw: &str) -> Option<Self> {
        match raw.trim().to_ascii_lowercase().as_str() {
            "markup" | "percent" => Some(Self::Markup),
            "margin" | "profit_margin" => Some(Self::Margin),
            "fixed" => Some(Self::Fixed),
            "percent_plus_fixed" | "percent-plus-fixed" => Some(Self::PercentPlusFixed),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum PricingRoundingMode {
    Round,
    Ceil,
    Floor,
}

impl PricingRoundingMode {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Round => "round",
            Self::Ceil => "ceil",
            Self::Floor => "floor",
        }
    }

    pub fn from_str(raw: &str) -> Option<Self> {
        match raw.trim().to_ascii_lowercase().as_str() {
            "round" | "nearest" => Some(Self::Round),
            "ceil" | "up" => Some(Self::Ceil),
            "floor" | "down" => Some(Self::Floor),
            _ => None,
        }
    }
}

#[derive(
    Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize, utoipa::ToSchema,
)]
#[serde(rename_all = "snake_case")]
pub enum PricingScopeType {
    Manual,
    Package,
    Product,
    Offer,
    Category,
    Supplier,
    Tier,
    Global,
}

impl PricingScopeType {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Manual => "manual",
            Self::Package => "package",
            Self::Product => "product",
            Self::Offer => "offer",
            Self::Category => "category",
            Self::Supplier => "supplier",
            Self::Tier => "tier",
            Self::Global => "global",
        }
    }

    pub fn from_str(raw: &str) -> Option<Self> {
        match raw.trim().to_ascii_lowercase().as_str() {
            "manual" => Some(Self::Manual),
            "package" => Some(Self::Package),
            "product" => Some(Self::Product),
            "offer" => Some(Self::Offer),
            "category" => Some(Self::Category),
            "supplier" => Some(Self::Supplier),
            "tier" => Some(Self::Tier),
            "global" => Some(Self::Global),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct PricingRuleRecord {
    pub id: Uuid,
    pub scope_type: PricingScopeType,
    pub scope_target_id: String,
    pub priority: i32,
    pub enabled: bool,
    pub profit_mode: ProfitMode,
    pub profit_value: Option<String>,
    pub profit_fixed: Option<String>,
    pub fixed_expense: Option<String>,
    pub percent_expense: Option<String>,
    pub transfer_fee_percent: Option<String>,
    #[serde(default)]
    pub payment_fee_percent: Option<String>,
    pub warranty_reserve_percent: Option<String>,
    #[serde(default)]
    pub operational_expenses: Vec<OperationalExpenseItem>,
    pub min_profit: Option<String>,
    pub rounding_step: Option<String>,
    pub rounding_mode: Option<PricingRoundingMode>,
    pub fixed_sell_price: Option<String>,
    pub fixed_sell_currency: Option<String>,
    pub display_currency: String,
    pub created_by: Option<String>,
    pub updated_by: Option<String>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct UpsertPricingRuleInput {
    pub scope_type: PricingScopeType,
    pub scope_target_id: String,
    pub priority: Option<i32>,
    pub enabled: Option<bool>,
    pub profit_mode: ProfitMode,
    pub profit_value: Option<String>,
    pub profit_fixed: Option<String>,
    pub fixed_expense: Option<String>,
    pub percent_expense: Option<String>,
    pub transfer_fee_percent: Option<String>,
    #[serde(default)]
    pub payment_fee_percent: Option<String>,
    pub warranty_reserve_percent: Option<String>,
    #[serde(default)]
    pub operational_expenses: Option<Vec<OperationalExpenseItem>>,
    pub min_profit: Option<String>,
    pub rounding_step: Option<String>,
    pub rounding_mode: Option<PricingRoundingMode>,
    pub fixed_sell_price: Option<String>,
    pub fixed_sell_currency: Option<String>,
    pub display_currency: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct PriceSimulationInput {
    pub supplier_offer_id: Option<Uuid>,
    pub wholesale_cost: Option<String>,
    pub wholesale_currency: Option<String>,
    pub price_per: Option<i32>,
    pub quantity: Option<i32>,
    pub display_currency: String,
    pub canonical_package_id: Option<Uuid>,
    pub canonical_product_id: Option<Uuid>,
    pub category_id: Option<String>,
    pub supplier_kind: Option<SupplierKind>,
    pub rule_override: Option<UpsertPricingRuleInput>,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct PriceCalculationBreakdown {
    pub display_currency: String,
    pub wholesale_currency: String,
    pub wholesale_cost_original: String,
    pub price_per: i32,
    pub quantity: i32,
    pub unit_wholesale_cost: String,
    #[serde(default)]
    pub fx_rate_id: Option<Uuid>,
    pub fx_rate_used: String,
    pub fx_resolution_kind: String,
    #[serde(default)]
    pub fx_rate_effective_at: Option<DateTime<Utc>>,
    pub base_cost_display: String,
    pub fixed_expense: String,
    pub percent_expense_amount: String,
    pub transfer_fee_amount: String,
    #[serde(default)]
    pub payment_fee_amount: String,
    pub warranty_reserve_amount: String,
    #[serde(default)]
    pub other_expenses_amount: String,
    #[serde(default)]
    pub other_expenses_breakdown: Vec<OperationalExpenseLineItem>,
    #[serde(default)]
    pub total_expenses: String,
    pub landed_cost: String,
    pub applied_rule_id: Option<Uuid>,
    pub applied_scope_type: PricingScopeType,
    pub applied_scope_target_id: String,
    pub profit_mode: ProfitMode,
    pub raw_profit_before_guard: String,
    pub min_profit_guard_applied: bool,
    pub pre_rounding_price: String,
    pub rounding_applied: bool,
    pub is_manual_fixed_price: bool,
    pub sell_price: String,
    pub net_profit: String,
    pub actual_markup_percent: String,
    pub actual_margin_percent: String,
    pub is_loss_warning: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct PricingImpactComparisonInput {
    pub display_currency: String,
    #[serde(default)]
    pub candidate_fx_rate: Option<UpsertFxRateInput>,
    #[serde(default)]
    pub candidate_rule: Option<UpsertPricingRuleInput>,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct PricingImpactRowDto {
    pub product_id: Uuid,
    pub product_slug: String,
    pub product_name_en: String,
    pub product_name_ar: String,
    pub package_id: Uuid,
    pub package_slug: String,
    pub package_name_en: String,
    pub package_name_ar: String,
    pub before: Option<PriceCalculationBreakdown>,
    pub before_error: Option<String>,
    pub after: Option<PriceCalculationBreakdown>,
    pub after_error: Option<String>,
    pub price_delta: Option<String>,
    pub profit_delta: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct PricingImpactComparisonResult {
    pub display_currency: String,
    pub total_packages: usize,
    pub changed_packages: usize,
    pub loss_warnings_after: usize,
    pub rows: Vec<PricingImpactRowDto>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum ProductSourceModel {
    Manual,
    SupplierBacked,
    #[default]
    Hybrid,
}

impl ProductSourceModel {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Manual => "manual",
            Self::SupplierBacked => "supplier_backed",
            Self::Hybrid => "hybrid",
        }
    }

    pub fn from_str(raw: &str) -> Self {
        match raw.trim().to_ascii_lowercase().as_str() {
            "manual" => Self::Manual,
            "supplier_backed" => Self::SupplierBacked,
            _ => Self::Hybrid,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum FieldSourcePolicy {
    #[default]
    MulverseManaged,
    SupplierManaged,
    Derived,
    ManualLocked,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq, utoipa::ToSchema)]
pub struct FieldProvenance {
    pub policy: FieldSourcePolicy,
    #[serde(default)]
    pub source_supplier_account_id: Option<Uuid>,
    #[serde(default)]
    pub source_supplier_kind: Option<SupplierKind>,
    #[serde(default)]
    pub source_offer_id: Option<Uuid>,
    #[serde(default)]
    pub last_synced_at: Option<DateTime<Utc>>,
    pub sync_status: String,
    #[serde(default)]
    pub locked_by: Option<String>,
    #[serde(default)]
    pub locked_at: Option<DateTime<Utc>>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq, utoipa::ToSchema)]
pub struct PackageAttributeDto {
    pub id: String,
    pub label_ar: String,
    pub label_en: String,
    pub value_ar: String,
    pub value_en: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct CanonicalProductRecord {
    pub id: Uuid,
    pub slug: String,
    pub brand_slug: Option<String>,
    pub category_id: String,
    pub product_classification: OfferClassification,
    #[serde(default)]
    pub source_model: ProductSourceModel,
    #[serde(default)]
    pub aliases: Vec<String>,
    #[serde(default)]
    pub image_url: Option<String>,
    pub name_ar: String,
    pub name_en: String,
    pub description_ar: String,
    pub description_en: String,
    pub status: String,
    pub is_visible: bool,
    pub featured: bool,
    pub display_order: i32,
    #[serde(default)]
    pub field_policies: BTreeMap<String, FieldSourcePolicy>,
    #[serde(default)]
    pub field_provenance: BTreeMap<String, FieldProvenance>,
    pub metadata_json: Option<String>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct CreateCanonicalProductInput {
    pub slug: String,
    pub brand_slug: Option<String>,
    pub category_id: String,
    pub product_classification: Option<OfferClassification>,
    #[serde(default)]
    pub source_model: Option<ProductSourceModel>,
    #[serde(default)]
    pub aliases: Option<Vec<String>>,
    #[serde(default)]
    pub image_url: Option<String>,
    pub name_ar: String,
    pub name_en: String,
    pub description_ar: String,
    pub description_en: String,
    pub status: Option<String>,
    pub is_visible: Option<bool>,
    pub featured: Option<bool>,
    pub display_order: Option<i32>,
    #[serde(default)]
    pub field_policies: Option<BTreeMap<String, FieldSourcePolicy>>,
    pub metadata_json: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct UpdateCanonicalProductInput {
    pub brand_slug: Option<String>,
    pub category_id: Option<String>,
    pub product_classification: Option<OfferClassification>,
    #[serde(default)]
    pub source_model: Option<ProductSourceModel>,
    #[serde(default)]
    pub aliases: Option<Vec<String>>,
    #[serde(default)]
    pub image_url: Option<String>,
    pub name_ar: Option<String>,
    pub name_en: Option<String>,
    pub description_ar: Option<String>,
    pub description_en: Option<String>,
    pub status: Option<String>,
    pub is_visible: Option<bool>,
    pub featured: Option<bool>,
    pub display_order: Option<i32>,
    #[serde(default)]
    pub field_policies: Option<BTreeMap<String, FieldSourcePolicy>>,
    pub metadata_json: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct CanonicalPackageRecord {
    pub id: Uuid,
    pub canonical_product_id: Uuid,
    pub slug: String,
    pub name_ar: String,
    pub name_en: String,
    pub description_ar: Option<String>,
    pub description_en: Option<String>,
    pub duration_value: Option<i32>,
    pub duration_unit: Option<DurationUnit>,
    pub warranty_kind: String,
    pub warranty_days: Option<i32>,
    pub warranty_label_ar: Option<String>,
    pub warranty_label_en: Option<String>,
    pub activation_mode: ActivationMode,
    pub credit_amount: Option<String>,
    pub credit_currency: Option<String>,
    #[serde(default)]
    pub source_model: Option<ProductSourceModel>,
    #[serde(default)]
    pub account_type: Option<String>,
    #[serde(default)]
    pub delivery_mode: Option<String>,
    #[serde(default)]
    pub reliability_note_ar: Option<String>,
    #[serde(default)]
    pub reliability_note_en: Option<String>,
    #[serde(default)]
    pub manual_stock_kind: Option<StockKind>,
    #[serde(default)]
    pub manual_stock_quantity: Option<i32>,
    #[serde(default)]
    pub min_quantity: i32,
    #[serde(default)]
    pub max_quantity: Option<i32>,
    #[serde(default)]
    pub attributes: Vec<PackageAttributeDto>,
    #[serde(default)]
    pub field_policies: BTreeMap<String, FieldSourcePolicy>,
    #[serde(default)]
    pub field_provenance: BTreeMap<String, FieldProvenance>,
    #[serde(default)]
    pub last_synced_from_offer_id: Option<Uuid>,
    #[serde(default)]
    pub last_synced_at: Option<DateTime<Utc>>,
    #[serde(default)]
    pub sync_status: String,
    pub is_visible: bool,
    pub status: String,
    pub featured: bool,
    pub display_order: i32,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct CreateCanonicalPackageInput {
    pub canonical_product_id: Uuid,
    pub slug: String,
    pub name_ar: String,
    pub name_en: String,
    pub description_ar: Option<String>,
    pub description_en: Option<String>,
    pub duration_value: Option<i32>,
    pub duration_unit: Option<DurationUnit>,
    pub warranty_kind: Option<String>,
    pub warranty_days: Option<i32>,
    pub warranty_label_ar: Option<String>,
    pub warranty_label_en: Option<String>,
    pub activation_mode: ActivationMode,
    pub credit_amount: Option<String>,
    pub credit_currency: Option<String>,
    #[serde(default)]
    pub source_model: Option<ProductSourceModel>,
    #[serde(default)]
    pub account_type: Option<String>,
    #[serde(default)]
    pub delivery_mode: Option<String>,
    #[serde(default)]
    pub reliability_note_ar: Option<String>,
    #[serde(default)]
    pub reliability_note_en: Option<String>,
    #[serde(default)]
    pub manual_stock_kind: Option<StockKind>,
    #[serde(default)]
    pub manual_stock_quantity: Option<i32>,
    #[serde(default)]
    pub min_quantity: Option<i32>,
    #[serde(default)]
    pub max_quantity: Option<i32>,
    #[serde(default)]
    pub attributes: Option<Vec<PackageAttributeDto>>,
    #[serde(default)]
    pub field_policies: Option<BTreeMap<String, FieldSourcePolicy>>,
    pub is_visible: Option<bool>,
    pub status: Option<String>,
    pub featured: Option<bool>,
    pub display_order: Option<i32>,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct UpdateCanonicalPackageInput {
    pub name_ar: Option<String>,
    pub name_en: Option<String>,
    pub description_ar: Option<String>,
    pub description_en: Option<String>,
    pub duration_value: Option<i32>,
    pub duration_unit: Option<DurationUnit>,
    pub warranty_kind: Option<String>,
    pub warranty_days: Option<i32>,
    pub warranty_label_ar: Option<String>,
    pub warranty_label_en: Option<String>,
    pub activation_mode: Option<ActivationMode>,
    pub credit_amount: Option<String>,
    pub credit_currency: Option<String>,
    #[serde(default)]
    pub source_model: Option<ProductSourceModel>,
    #[serde(default)]
    pub account_type: Option<String>,
    #[serde(default)]
    pub delivery_mode: Option<String>,
    #[serde(default)]
    pub reliability_note_ar: Option<String>,
    #[serde(default)]
    pub reliability_note_en: Option<String>,
    #[serde(default)]
    pub manual_stock_kind: Option<StockKind>,
    #[serde(default)]
    pub manual_stock_quantity: Option<i32>,
    #[serde(default)]
    pub min_quantity: Option<i32>,
    #[serde(default)]
    pub max_quantity: Option<i32>,
    #[serde(default)]
    pub attributes: Option<Vec<PackageAttributeDto>>,
    #[serde(default)]
    pub field_policies: Option<BTreeMap<String, FieldSourcePolicy>>,
    #[serde(default)]
    pub lock_edited_fields: Option<bool>,
    pub is_visible: Option<bool>,
    pub status: Option<String>,
    pub featured: Option<bool>,
    pub display_order: Option<i32>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum PackageSupplierLinkRole {
    Primary,
    Backup,
    Alternative,
}

impl PackageSupplierLinkRole {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Primary => "primary",
            Self::Backup => "backup",
            Self::Alternative => "alternative",
        }
    }

    pub fn from_str(raw: &str) -> Self {
        match raw.trim().to_ascii_lowercase().as_str() {
            "primary" => Self::Primary,
            "alternative" => Self::Alternative,
            _ => Self::Backup,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct ImportStorefrontCatalogResult {
    pub imported_count: usize,
    pub skipped_existing_count: usize,
    pub total_storefront_products: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct OfferMappingCandidateProductDto {
    pub product_id: Uuid,
    pub slug: String,
    pub brand_slug: Option<String>,
    pub name_ar: String,
    pub name_en: String,
    pub category_id: String,
    pub source_model: ProductSourceModel,
    pub match_reason: String,
    pub score: i32,
    pub compatible_packages: Vec<CanonicalPackageRecord>,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct OfferMappingSuggestionsDto {
    pub offer: SupplierOfferRecord,
    pub supplier_kind: SupplierKind,
    pub supplier_account_label: String,
    pub suggested_brand_slug: Option<String>,
    pub recommended_action: String,
    pub candidates: Vec<OfferMappingCandidateProductDto>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, utoipa::ToSchema)]
#[serde(rename_all = "snake_case")]
pub enum MapOfferMode {
    LinkExisting,
    CreateProduct,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct MapOfferToCatalogInput {
    pub supplier_offer_id: Uuid,
    pub mode: MapOfferMode,
    pub role: PackageSupplierLinkRole,
    #[serde(default)]
    pub priority: Option<i32>,
    #[serde(default)]
    pub notes: Option<String>,
    #[serde(default)]
    pub existing_product_id: Option<Uuid>,
    #[serde(default)]
    pub existing_package_id: Option<Uuid>,
    #[serde(default)]
    pub new_product: Option<CreateCanonicalProductInput>,
    #[serde(default)]
    pub new_package: Option<CreateCanonicalPackageInput>,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct MapOfferToCatalogResult {
    pub product: CanonicalProductRecord,
    pub package: CanonicalPackageRecord,
    pub link: PackageSupplierLinkRecord,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct SyncCanonicalFieldsResult {
    pub packages_inspected: usize,
    pub packages_updated: usize,
    pub fields_updated: usize,
    pub fields_preserved_locked: usize,
    pub unavailable_sources: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct PackageSupplierLinkRecord {
    pub id: Uuid,
    pub canonical_package_id: Uuid,
    pub supplier_offer_id: Uuid,
    pub role: PackageSupplierLinkRole,
    pub priority: i32,
    pub is_active: bool,
    pub notes: Option<String>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct AttachSupplierOfferInput {
    pub supplier_offer_id: Uuid,
    pub role: PackageSupplierLinkRole,
    pub priority: Option<i32>,
    pub is_active: Option<bool>,
    pub notes: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct UpdateSupplierLinkInput {
    pub role: Option<PackageSupplierLinkRole>,
    pub priority: Option<i32>,
    pub is_active: Option<bool>,
    pub notes: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct PublishedSnapshotRecord {
    pub id: Uuid,
    pub version: i64,
    pub status: String,
    pub is_active: bool,
    pub catalog_payload_json: String,
    pub diff_summary_json: Option<String>,
    #[serde(default)]
    pub pricing_snapshot_json: Option<String>,
    pub notes: Option<String>,
    pub published_by: String,
    pub published_at: DateTime<Utc>,
    pub rolled_back_from_version: Option<i64>,
}

/// Sanitized customer-facing public storefront package DTO (zero supplier, cost, or profit fields).
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq, utoipa::ToSchema)]
pub struct PublicStorePackageDto {
    pub id: Uuid,
    pub slug: String,
    pub name_ar: String,
    pub name_en: String,
    pub description_ar: Option<String>,
    pub description_en: Option<String>,
    pub duration_value: Option<i32>,
    pub duration_unit: Option<DurationUnit>,
    pub warranty_kind: String,
    pub warranty_days: Option<i32>,
    pub warranty_label_ar: Option<String>,
    pub warranty_label_en: Option<String>,
    pub activation_mode: ActivationMode,
    #[serde(default)]
    pub account_type: Option<String>,
    #[serde(default)]
    pub delivery_mode: Option<String>,
    #[serde(default)]
    pub reliability_note_ar: Option<String>,
    #[serde(default)]
    pub reliability_note_en: Option<String>,
    pub credit_amount: Option<String>,
    pub credit_currency: Option<String>,
    pub price_amount: String,
    pub price_currency: String,
    pub available: bool,
    pub stock_state: String,
    #[serde(default)]
    pub stock_kind: Option<StockKind>,
    #[serde(default)]
    pub available_quantity: Option<i32>,
    #[serde(default)]
    pub min_quantity: i32,
    #[serde(default)]
    pub max_quantity: Option<i32>,
    #[serde(default)]
    pub attributes: Vec<PackageAttributeDto>,
    pub featured: bool,
    pub display_order: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq, utoipa::ToSchema)]
pub struct PublicStoreProductDto {
    pub id: Uuid,
    pub slug: String,
    pub brand_slug: Option<String>,
    #[serde(default)]
    pub aliases: Vec<String>,
    #[serde(default)]
    pub image_url: Option<String>,
    pub category_id: String,
    pub product_classification: OfferClassification,
    pub name_ar: String,
    pub name_en: String,
    pub description_ar: String,
    pub description_en: String,
    pub featured: bool,
    pub display_order: i32,
    pub packages: Vec<PublicStorePackageDto>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq, utoipa::ToSchema)]
pub struct PublicStoreCategoryDto {
    pub id: String,
    pub name_ar: String,
    pub name_en: String,
    pub kind: String,
    pub order: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq, utoipa::ToSchema)]
pub struct PublishedStoreCatalogDto {
    pub available: bool,
    pub snapshot_version: Option<i64>,
    pub published_at: Option<DateTime<Utc>>,
    pub categories: Vec<PublicStoreCategoryDto>,
    pub products: Vec<PublicStoreProductDto>,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct BlockedPackageDiagnostic {
    pub package_id: Uuid,
    pub product_slug: String,
    pub package_slug: String,
    pub reason: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct PublishPackageDiffItem {
    pub product_slug: String,
    pub package_slug: String,
    pub change: String,
    pub previous_price: Option<String>,
    pub new_price: Option<String>,
    pub currency: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct PublishPreviewResult {
    pub active_version: Option<i64>,
    pub next_version: i64,
    pub ready_products_count: usize,
    pub ready_packages_count: usize,
    pub blocked_packages: Vec<BlockedPackageDiagnostic>,
    pub changes: Vec<PublishPackageDiffItem>,
    pub draft_catalog: PublishedStoreCatalogDto,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct WorkspaceLinkedOfferDto {
    pub link: PackageSupplierLinkRecord,
    pub offer: SupplierOfferRecord,
    pub supplier_kind: SupplierKind,
    pub supplier_account_label: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct WorkspacePackageDto {
    pub package: CanonicalPackageRecord,
    pub linked_offers: Vec<WorkspaceLinkedOfferDto>,
    pub pricing_preview: Option<PriceCalculationBreakdown>,
    pub pricing_error: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, utoipa::ToSchema)]
pub struct WorkspaceProductDto {
    pub product: CanonicalProductRecord,
    pub packages: Vec<WorkspacePackageDto>,
}

#[async_trait::async_trait]
pub trait CommerceRepository: Send + Sync {
    async fn create_supplier_account(
        &self,
        account: &SupplierAccountRecord,
    ) -> crate::error::Result<()>;
    async fn find_supplier_account_by_id(
        &self,
        id: Uuid,
    ) -> crate::error::Result<Option<SupplierAccountRecord>>;
    async fn list_supplier_accounts(&self) -> crate::error::Result<Vec<SupplierAccountRecord>>;
    async fn update_supplier_account(
        &self,
        account: &SupplierAccountRecord,
    ) -> crate::error::Result<()>;
    async fn delete_supplier_account(&self, id: Uuid) -> crate::error::Result<()>;

    async fn list_offers_by_account(
        &self,
        account_id: Uuid,
    ) -> crate::error::Result<Vec<SupplierOfferRecord>>;
    async fn list_offers(
        &self,
        account_id: Option<Uuid>,
        include_excluded: bool,
        limit: u64,
    ) -> crate::error::Result<Vec<SupplierOfferRecord>>;
    async fn find_last_good_snapshot(
        &self,
        account_id: Uuid,
    ) -> crate::error::Result<Option<SupplierSnapshotRecord>>;
    async fn list_snapshots_by_account(
        &self,
        account_id: Uuid,
        limit: u64,
    ) -> crate::error::Result<Vec<SupplierSnapshotRecord>>;
    async fn list_offer_changes(
        &self,
        account_id: Option<Uuid>,
        limit: u64,
    ) -> crate::error::Result<Vec<SupplierOfferChangeRecord>>;

    /// Records a failed/rate-limited attempt without overwriting previous healthy offers or last-good snapshot.
    async fn record_failed_sync(
        &self,
        account: &SupplierAccountRecord,
        snapshot: &SupplierSnapshotRecord,
    ) -> crate::error::Result<()>;

    /// Records an HTTP 304 Not Modified verification while keeping existing offers and the last-good payload snapshot intact.
    async fn record_not_modified_sync(
        &self,
        account: &SupplierAccountRecord,
        snapshot: &SupplierSnapshotRecord,
    ) -> crate::error::Result<()>;

    /// Atomically updates account health, stores a new last-good snapshot, upserts normalized offers,
    /// preserves existing offer IDs (safe for package links), and records price/availability change history.
    async fn apply_healthy_catalog_sync(
        &self,
        account: &SupplierAccountRecord,
        snapshot: &SupplierSnapshotRecord,
        offers: &[NormalizedSupplierOffer],
        detected_at: DateTime<Utc>,
    ) -> crate::error::Result<CatalogSyncDiffSummary>;

    async fn find_offer_by_id(&self, id: Uuid)
    -> crate::error::Result<Option<SupplierOfferRecord>>;

    // FX Rates & History
    async fn list_fx_rates(&self) -> crate::error::Result<Vec<FxRateRecord>>;
    async fn upsert_fx_rate(&self, rate: &FxRateRecord) -> crate::error::Result<FxRateRecord>;
    async fn delete_fx_rate(&self, id: Uuid) -> crate::error::Result<()>;
    async fn list_fx_rate_history(
        &self,
        limit: u64,
    ) -> crate::error::Result<Vec<FxRateHistoryRecord>>;

    // Pricing Rules
    async fn list_pricing_rules(&self) -> crate::error::Result<Vec<PricingRuleRecord>>;
    async fn upsert_pricing_rule(
        &self,
        rule: &PricingRuleRecord,
    ) -> crate::error::Result<PricingRuleRecord>;
    async fn delete_pricing_rule(&self, id: Uuid) -> crate::error::Result<()>;

    // Canonical Products & Packages
    async fn list_canonical_products(&self) -> crate::error::Result<Vec<CanonicalProductRecord>>;
    async fn find_canonical_product_by_id(
        &self,
        id: Uuid,
    ) -> crate::error::Result<Option<CanonicalProductRecord>>;
    async fn create_canonical_product(
        &self,
        product: &CanonicalProductRecord,
    ) -> crate::error::Result<()>;
    async fn update_canonical_product(
        &self,
        product: &CanonicalProductRecord,
    ) -> crate::error::Result<()>;
    async fn delete_canonical_product(&self, id: Uuid) -> crate::error::Result<()>;

    async fn list_canonical_packages(&self) -> crate::error::Result<Vec<CanonicalPackageRecord>>;
    async fn find_canonical_package_by_id(
        &self,
        id: Uuid,
    ) -> crate::error::Result<Option<CanonicalPackageRecord>>;
    async fn create_canonical_package(
        &self,
        package: &CanonicalPackageRecord,
    ) -> crate::error::Result<()>;
    async fn update_canonical_package(
        &self,
        package: &CanonicalPackageRecord,
    ) -> crate::error::Result<()>;
    async fn delete_canonical_package(&self, id: Uuid) -> crate::error::Result<()>;

    // Package <-> Supplier Offer Links
    async fn list_package_supplier_links(
        &self,
    ) -> crate::error::Result<Vec<PackageSupplierLinkRecord>>;
    async fn find_package_supplier_link_by_id(
        &self,
        id: Uuid,
    ) -> crate::error::Result<Option<PackageSupplierLinkRecord>>;
    async fn upsert_package_supplier_link(
        &self,
        link: &PackageSupplierLinkRecord,
    ) -> crate::error::Result<PackageSupplierLinkRecord>;
    async fn update_package_supplier_link(
        &self,
        link: &PackageSupplierLinkRecord,
    ) -> crate::error::Result<()>;
    async fn delete_package_supplier_link(&self, id: Uuid) -> crate::error::Result<()>;

    // Published Catalog Snapshots (Immutable Versioned Publishing & Rollback)
    async fn find_active_published_snapshot(
        &self,
    ) -> crate::error::Result<Option<PublishedSnapshotRecord>>;
    async fn list_published_snapshots(
        &self,
        limit: u64,
    ) -> crate::error::Result<Vec<PublishedSnapshotRecord>>;
    async fn find_published_snapshot_by_version(
        &self,
        version: i64,
    ) -> crate::error::Result<Option<PublishedSnapshotRecord>>;
    async fn publish_snapshot_tx(
        &self,
        catalog_payload_json: String,
        diff_summary_json: Option<String>,
        pricing_snapshot_json: Option<String>,
        notes: Option<String>,
        published_by: String,
        rolled_back_from_version: Option<i64>,
    ) -> crate::error::Result<PublishedSnapshotRecord>;
}
