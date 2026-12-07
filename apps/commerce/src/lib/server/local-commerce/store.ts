import {
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";
import { brandAssets, brandCategories } from "@mulverse/catalog/brands";
import type { AuditEvent } from "@mulverse/sdk";
import type {
  CanonicalPackageRecord,
  CanonicalProductRecord,
  CommerceOverviewDto,
  FxRateRecord,
  PackageSupplierLinkRecord,
  PricingRuleRecord,
  PublishedStoreCatalogDto,
  PublicStorePackageDto,
  PublicStoreProductDto,
  PublishPreviewResult,
  SupplierAccountSummary,
  SupplierKind,
  SupplierKindMetaDto,
  SupplierOfferAdminDto,
  SupplierOfferRecord,
  SyncAccountResult,
  WorkspaceProductDto,
} from "#lib/commerce-sdk/index.js";
import { normalizeAndSanitizeOffer } from "./normalizer.js";
import {
  computeLocalOfferQuote,
  createDefaultFxRates,
  createDefaultLaunchCampaign,
  DEFAULT_LARGE_OFFICIAL_MARKUP,
  DEFAULT_SAR_TO_YER,
  DEFAULT_SMALL_OFFICIAL_MARKUP,
  DEFAULT_SMALL_TICKET_THRESHOLD_USD,
  DEFAULT_USD_TO_SAR,
  DEFAULT_USD_TO_YER,
  resolveSarToYer,
  resolveUsdToYer,
  toSdkBreakdown,
} from "./pricing.js";
import { fetchLiveSupplierCatalog } from "./supplier-clients.js";
import type {
  LaunchCampaignConfig,
  LocalApprovalSelection,
  LocalCommerceStoreData,
  LocalPriceQuote,
  LocalSupplierConfig,
  SanitizedOfferView,
} from "./types.js";

const DATA_DIR = resolve(process.cwd(), ".local-commerce-data");
const STATE_PATH = resolve(DATA_DIR, "state.json");
const SECRETS_PATH = resolve(DATA_DIR, "secrets.local.json");
const SEED_OFFERS_PATH = resolve(DATA_DIR, "seed-offers.json");
export const APPROVED_CATALOG_PATH = resolve(DATA_DIR, "approved-catalog.json");

function resolveStoreBundledSnapshotPath(): string | null {
  const candidates = [
    resolve(
      process.cwd(),
      "../store/src/lib/server/data/approved-catalog.json",
    ),
    resolve(
      process.cwd(),
      "apps/store/src/lib/server/data/approved-catalog.json",
    ),
  ];
  for (const candidate of candidates) {
    const parent = resolve(candidate, "..");
    if (existsSync(parent)) return candidate;
  }
  return null;
}

export function writeApprovedSnapshotFiles(payloadJson: string): void {
  ensureDataDir();
  writeFileSync(APPROVED_CATALOG_PATH, payloadJson, "utf-8");
  const bundledPath = resolveStoreBundledSnapshotPath();
  if (bundledPath) {
    writeFileSync(bundledPath, payloadJson, "utf-8");
  }
}

const ACTIVE_LOCAL_SUPPLIER_KINDS: readonly SupplierKindMetaDto[] = [
  {
    supplier_kind: "canboso",
    display_name: "Canboso",
    default_base_url: "https://canboso.com",
    default_auth_mode: "header_x_buyer_key",
  },
  {
    supplier_kind: "sajid_official",
    display_name: "Sajid Official",
    default_base_url: "https://sajidofficial.com",
    default_auth_mode: "header_x_api_key",
  },
  {
    supplier_kind: "store_bat",
    display_name: "StoreBat (VenteBot)",
    default_base_url: "https://batman.sarl",
    default_auth_mode: "header_x_reseller_key",
  },
  {
    supplier_kind: "scoopy",
    display_name: "Scoopy",
    default_base_url: "https://scoopyvn.shop/api/shop/v1",
    default_auth_mode: "header_bearer_or_x_api_key",
  },
  {
    supplier_kind: "pai_world",
    display_name: "P-AI World",
    default_base_url: "https://p-ai.world",
    default_auth_mode: "header_x_api_key",
  },
  {
    supplier_kind: "prod_seller",
    display_name: "ProdSeller",
    default_base_url: "https://prodseller.com/v1",
    default_auth_mode: "header_x_api_key",
  },
];

function createDefaultAccounts(): LocalSupplierConfig[] {
  const now = new Date().toISOString();
  const defs: Array<{
    id: string;
    kind: SupplierKind;
    label: string;
    url: string;
    auth: LocalSupplierConfig["authMode"];
    cur: string;
    envKey: string;
  }> = [
    {
      id: "acc-canboso-1",
      kind: "canboso",
      label: "Canboso Account 1",
      url: "https://canboso.com",
      auth: "header_x_buyer_key",
      cur: "USD",
      envKey: "CANBOSO_ACCOUNT_1_KEY",
    },
    {
      id: "acc-canboso-2",
      kind: "canboso",
      label: "Canboso Account 2",
      url: "https://canboso.com",
      auth: "header_x_buyer_key",
      cur: "USD",
      envKey: "CANBOSO_ACCOUNT_2_KEY",
    },
    {
      id: "acc-canboso-3",
      kind: "canboso",
      label: "Canboso Account 3",
      url: "https://canboso.com",
      auth: "header_x_buyer_key",
      cur: "VND",
      envKey: "CANBOSO_ACCOUNT_3_KEY",
    },
    {
      id: "acc-sajid",
      kind: "sajid_official",
      label: "Sajid Official",
      url: "https://sajidofficial.com",
      auth: "header_x_api_key",
      cur: "USD",
      envKey: "SAJID_OFFICIAL_KEY",
    },
    {
      id: "acc-storebat",
      kind: "store_bat",
      label: "StoreBat",
      url: "https://batman.sarl",
      auth: "header_x_reseller_key",
      cur: "USD",
      envKey: "STOREBAT_KEY",
    },
    {
      id: "acc-scoopy",
      kind: "scoopy",
      label: "Scoopy",
      url: "https://scoopyvn.shop/api/shop/v1",
      auth: "header_bearer_or_x_api_key",
      cur: "VND",
      envKey: "SCOOPY_KEY",
    },
    {
      id: "acc-pai-world",
      kind: "pai_world",
      label: "P-AI World",
      url: "https://p-ai.world",
      auth: "header_x_api_key",
      cur: "USD",
      envKey: "PAI_WORLD_KEY",
    },
    {
      id: "acc-prodseller",
      kind: "prod_seller",
      label: "ProdSeller",
      url: "https://prodseller.com/v1",
      auth: "header_x_api_key",
      cur: "USDT",
      envKey: "PRODSELLER_KEY",
    },
  ];
  return defs.map((d) => ({
    id: d.id,
    supplierKind: d.kind,
    accountLabel: d.label,
    baseUrl: d.url,
    authMode: d.auth,
    defaultCurrency: d.cur,
    enabled: true,
    envKeyName: d.envKey,
    syncIntervalSecs: 600,
    timeoutMs: 12000,
    lastSyncAt: null,
    lastSuccessAt: null,
    lastError: null,
    lastLatencyMs: null,
    walletBalance: null,
    walletCurrency: d.cur,
    connectionStatus: "unconfigured",
    createdAt: now,
    updatedAt: now,
  }));
}

function buildCanonicalProductsFromRegistry(): CanonicalProductRecord[] {
  const now = new Date().toISOString();
  return brandAssets.map((b, idx) => {
    const nameAr =
      typeof b.name === "string" ? b.name : (b.name.ar ?? b.name.en ?? b.slug);
    const nameEn =
      typeof b.name === "string" ? b.name : (b.name.en ?? b.name.ar ?? b.slug);
    const descAr =
      typeof b.description === "string"
        ? b.description
        : (b.description.ar ?? b.description.en ?? "");
    const descEn =
      typeof b.description === "string"
        ? b.description
        : (b.description.en ?? b.description.ar ?? "");
    return {
      id: `prod-${b.slug}`,
      slug: b.slug,
      brand_slug: b.slug,
      aliases: b.aliases ? [...b.aliases] : [],
      name_ar: nameAr,
      name_en: nameEn,
      description_ar: descAr,
      description_en: descEn,
      category_id: b.categoryId,
      product_classification:
        b.categoryId === "api" ? "api_proxy_service" : "standard_digital",
      status: "ready",
      is_visible: true,
      featured: Boolean(b.featured),
      display_order: b.order ?? idx + 1,
      image_url: null,
      source_model: "supplier_backed",
      created_at: now,
      updated_at: now,
    };
  });
}

function createDefaultPricingRules(): PricingRuleRecord[] {
  const now = new Date().toISOString();
  return [
    {
      id: "rule-global-launch-yer",
      scope_type: "global",
      scope_target_id: "global",
      display_currency: "YER",
      profit_mode: "markup",
      profit_value: "10",
      profit_fixed: null,
      fixed_sell_price: null,
      fixed_sell_currency: null,
      fixed_expense: "0",
      percent_expense: "0",
      payment_fee_percent: "0",
      transfer_fee_percent: "0",
      warranty_reserve_percent: "0",
      min_profit: "150",
      rounding_mode: "ceil",
      rounding_step: "50",
      priority: 10,
      enabled: true,
      created_at: now,
      updated_at: now,
      created_by: "local-operator",
      updated_by: "local-operator",
    },
    {
      id: "rule-global-official-yer",
      scope_type: "global",
      scope_target_id: "official",
      display_currency: "YER",
      profit_mode: "markup",
      profit_value: "20",
      profit_fixed: null,
      fixed_sell_price: null,
      fixed_sell_currency: null,
      fixed_expense: "0",
      percent_expense: "0",
      payment_fee_percent: "0",
      transfer_fee_percent: "0",
      warranty_reserve_percent: "0",
      min_profit: "150",
      rounding_mode: "ceil",
      rounding_step: "50",
      priority: 20,
      enabled: true,
      created_at: now,
      updated_at: now,
      created_by: "local-operator",
      updated_by: "local-operator",
    },
  ];
}

function ensureDataDir(): void {
  mkdirSync(DATA_DIR, { recursive: true });
}

function readSecrets(): Record<string, string> {
  if (!existsSync(SECRETS_PATH)) return {};
  try {
    return JSON.parse(readFileSync(SECRETS_PATH, "utf-8")) as Record<
      string,
      string
    >;
  } catch {
    return {};
  }
}

function writeSecrets(secrets: Record<string, string>): void {
  ensureDataDir();
  writeFileSync(SECRETS_PATH, JSON.stringify(secrets, null, 2), {
    encoding: "utf-8",
    mode: 0o600,
  });
}

export function resolveAccountApiKey(
  account: LocalSupplierConfig,
): string | null {
  const fromEnv = process.env[account.envKeyName]?.trim();
  if (fromEnv) return fromEnv;
  if (
    account.supplierKind === "canboso" &&
    process.env.CANBOSO_API_KEY?.trim() &&
    account.id === "acc-canboso-1"
  ) {
    return process.env.CANBOSO_API_KEY.trim();
  }
  const secrets = readSecrets();
  return secrets[account.id]?.trim() || null;
}

export function setAccountApiKey(
  accountId: string,
  apiKey: string | null,
): void {
  const secrets = readSecrets();
  if (!apiKey || !apiKey.trim()) {
    delete secrets[accountId];
  } else {
    secrets[accountId] = apiKey.trim();
  }
  writeSecrets(secrets);
}

function maskHint(key: string | null): string | null {
  if (!key) return null;
  const tail = key.slice(-4);
  return `••••${tail}`;
}

let cachedStore: LocalCommerceStoreData | null = null;
let cachedStateMtimeMs = 0;
const sanitizedCache = new Map<string, SanitizedOfferView>();

function loadSeedOffersIfPresent(
  accounts: LocalSupplierConfig[],
): SupplierOfferRecord[] {
  if (!existsSync(SEED_OFFERS_PATH)) return [];
  try {
    const raw = JSON.parse(readFileSync(SEED_OFFERS_PATH, "utf-8")) as Array<
      SupplierOfferRecord & {
        supplier_account_label?: string;
        supplier_kind?: string;
      }
    >;
    const byLabel = new Map(
      accounts.map((a) => [a.accountLabel.toLowerCase(), a]),
    );
    const byKind = new Map(accounts.map((a) => [a.supplierKind, a]));
    const now = new Date().toISOString();
    const mapped: SupplierOfferRecord[] = [];
    for (const item of raw) {
      const normalizedKind =
        item.supplier_kind === "storebat"
          ? "store_bat"
          : item.supplier_kind === "prodseller"
            ? "prod_seller"
            : (item.supplier_kind as SupplierKind | undefined);
      const acc =
        (item.supplier_account_label
          ? byLabel.get(item.supplier_account_label.toLowerCase())
          : undefined) ??
        (normalizedKind ? byKind.get(normalizedKind) : undefined);
      if (!acc) continue;
      mapped.push({
        ...item,
        supplier_account_id: acc.id,
      });
      acc.connectionStatus = "healthy";
      acc.lastSyncAt = acc.lastSyncAt ?? now;
      acc.lastSuccessAt = acc.lastSuccessAt ?? now;
    }
    return mapped;
  } catch {
    return [];
  }
}

export function getLocalStore(): LocalCommerceStoreData {
  if (cachedStore && existsSync(STATE_PATH)) {
    try {
      const mtime = statSync(STATE_PATH).mtimeMs;
      if (mtime === cachedStateMtimeMs) return cachedStore;
    } catch {
      return cachedStore;
    }
  } else if (cachedStore) {
    return cachedStore;
  }
  ensureDataDir();
  if (existsSync(STATE_PATH)) {
    try {
      const parsed = JSON.parse(
        readFileSync(STATE_PATH, "utf-8"),
      ) as LocalCommerceStoreData;
      // Ensure any newly added products from @mulverse/catalog/brands (all 150) are present and categories stay synced
      const existingBySlug = new Map(parsed.products.map((p) => [p.slug, p]));
      for (const prod of buildCanonicalProductsFromRegistry()) {
        const current = existingBySlug.get(prod.slug);
        if (!current) {
          parsed.products.push(prod);
        } else if (current.category_id !== prod.category_id) {
          current.category_id = prod.category_id;
        }
      }
      if (!parsed.launchCampaign) {
        parsed.launchCampaign = createDefaultLaunchCampaign();
      } else {
        // Migrate v1-v3 -> v4 official campaign & FX rates (1 USD = 550 YER, 1 SAR = 140 YER, 1 USD = 3.93 SAR)
        if ((parsed.schemaVersion ?? 1) < 4) {
          parsed.launchCampaign.smallTicketThresholdUsd =
            DEFAULT_SMALL_TICKET_THRESHOLD_USD;
          parsed.launchCampaign.smallTicketOfficialMarkupPercent =
            DEFAULT_SMALL_OFFICIAL_MARKUP;
          parsed.launchCampaign.largeTicketOfficialMarkupPercent =
            DEFAULT_LARGE_OFFICIAL_MARKUP;
          parsed.launchCampaign.officialMarkupPercent =
            DEFAULT_LARGE_OFFICIAL_MARKUP;
          parsed.launchCampaign.nameAr =
            "حملة الافتتاح — هامش 10% (بدل 35% للصغير و25% للكبير)";
          parsed.launchCampaign.nameEn =
            "Launch Campaign — 10% Intro Margin (vs 35% Small / 25% Large Official)";
          const nowIso = new Date().toISOString();
          const upsertRate = (
            id: string,
            from: string,
            to: string,
            rate: number,
            notes: string,
          ) => {
            const existing = parsed.fxRates.find(
              (r) =>
                r.from_currency.toUpperCase() === from &&
                r.to_currency.toUpperCase() === to,
            );
            if (existing) {
              existing.rate = String(rate);
              existing.notes = notes;
              existing.is_active = true;
              existing.updated_at = nowIso;
            } else {
              parsed.fxRates.push({
                id,
                from_currency: from,
                to_currency: to,
                rate: String(rate),
                is_active: true,
                effective_at: nowIso,
                notes,
                created_at: nowIso,
                updated_at: nowIso,
                updated_by: "local-operator",
              });
            }
          };
          upsertRate(
            "fx-usd-yer",
            "USD",
            "YER",
            DEFAULT_USD_TO_YER,
            "Official USD to Yemeni Rial rate (1 USD = 550 YER)",
          );
          upsertRate(
            "fx-usdt-yer",
            "USDT",
            "YER",
            DEFAULT_USD_TO_YER,
            "USDT pegged 1:1 with USD (550 YER)",
          );
          upsertRate(
            "fx-sar-yer",
            "SAR",
            "YER",
            DEFAULT_SAR_TO_YER,
            "Official Saudi Riyal to Yemeni Rial rate (1 SAR = 140 YER)",
          );
          upsertRate(
            "fx-usd-sar",
            "USD",
            "SAR",
            DEFAULT_USD_TO_SAR,
            "Consistent USD to SAR rate (550 / 140 = 3.93 SAR)",
          );
          parsed.schemaVersion = 4;
          saveLocalStore(parsed);
        }
      }
      if (!parsed.approvals) parsed.approvals = [];
      if (parsed.offers.length === 0 && existsSync(SEED_OFFERS_PATH)) {
        parsed.offers = loadSeedOffersIfPresent(parsed.accounts);
        if (parsed.approvals.length === 0) {
          autoCurateAllProducts(parsed, {
            resetExisting: false,
            autoExport: true,
          });
        } else {
          saveLocalStore(parsed);
        }
      }
      cachedStore = parsed;
      try {
        cachedStateMtimeMs = statSync(STATE_PATH).mtimeMs;
      } catch {}
      return parsed;
    } catch {
      // Fall through to clean initialize
    }
  }

  const accounts = createDefaultAccounts();
  const offers = loadSeedOffersIfPresent(accounts);
  const data: LocalCommerceStoreData = {
    schemaVersion: 4,
    accounts,
    offers,
    products: buildCanonicalProductsFromRegistry(),
    packages: [],
    links: [],
    fxRates: createDefaultFxRates(),
    pricingRules: createDefaultPricingRules(),
    launchCampaign: createDefaultLaunchCampaign(),
    approvals: [],
    publishedSnapshots: [],
    auditEvents: [],
    lastBootstrappedAt: new Date().toISOString(),
  };
  if (offers.length > 0) {
    autoCurateAllProducts(data, { resetExisting: false, autoExport: true });
  } else {
    saveLocalStore(data);
  }
  cachedStore = data;
  return data;
}

export function saveLocalStore(data: LocalCommerceStoreData): void {
  ensureDataDir();
  writeFileSync(STATE_PATH, JSON.stringify(data, null, 2), "utf-8");
  cachedStore = data;
  try {
    cachedStateMtimeMs = statSync(STATE_PATH).mtimeMs;
  } catch {}
}

export function restoreMissingCanonicalProducts(
  store: LocalCommerceStoreData,
): {
  importedCount: number;
  skippedCount: number;
  totalProducts: number;
} {
  const existingBySlug = new Map(store.products.map((p) => [p.slug, p]));
  const canonical = buildCanonicalProductsFromRegistry();
  let importedCount = 0;
  let updatedCategories = 0;
  for (const prod of canonical) {
    const current = existingBySlug.get(prod.slug);
    if (!current) {
      store.products.push(prod);
      importedCount += 1;
    } else if (current.category_id !== prod.category_id) {
      current.category_id = prod.category_id;
      updatedCategories += 1;
    }
  }
  const orderMap = new Map(brandAssets.map((b, i) => [b.slug, i]));
  store.products.sort(
    (a, b) => (orderMap.get(a.slug) ?? 999) - (orderMap.get(b.slug) ?? 999),
  );
  if (importedCount > 0 || updatedCategories > 0) {
    appendAudit(
      store,
      "restore_storefront_catalog",
      "catalog",
      "all-canonical",
      {
        importedCount,
        updatedCategories,
        totalProducts: store.products.length,
      },
    );
    saveLocalStore(store);
  }
  return {
    importedCount,
    skippedCount: store.products.length - importedCount,
    totalProducts: store.products.length,
  };
}

export function resetLocalStoreCache(): void {
  cachedStore = null;
  sanitizedCache.clear();
}

export function getSanitizedOffer(
  offer: SupplierOfferRecord,
): SanitizedOfferView {
  const key = `${offer.id}:${offer.last_seen_at}:${offer.wholesale_cost}:${offer.stock_quantity ?? ""}:${offer.is_available}`;
  const hit = sanitizedCache.get(key);
  if (hit) return hit;
  const view = normalizeAndSanitizeOffer(offer);
  sanitizedCache.set(key, view);
  return view;
}

export function appendAudit(
  store: LocalCommerceStoreData,
  action: string,
  resourceType: string,
  resourceId: string,
  details?: Record<string, unknown>,
): void {
  const ev: AuditEvent = {
    id: randomUUID(),
    event_type: `commerce.${action}`,
    action,
    actor_id: "local-operator",
    actor_type: "operator",
    resource_type: resourceType,
    resource_id: resourceId,
    details: details ? JSON.stringify(details) : null,
    timestamp: new Date().toISOString(),
  };
  store.auditEvents.unshift(ev);
  if (store.auditEvents.length > 250) store.auditEvents.length = 250;
}

export function listSupplierKindMetas(): SupplierKindMetaDto[] {
  return [...ACTIVE_LOCAL_SUPPLIER_KINDS];
}

export function buildAccountSummaries(
  store: LocalCommerceStoreData,
): SupplierAccountSummary[] {
  return store.accounts.map((acc) => {
    const accOffers = store.offers.filter(
      (o) => o.supplier_account_id === acc.id,
    );
    const available = accOffers.filter((o) => o.is_available && !o.is_excluded);
    const excluded = accOffers.filter((o) => o.is_excluded);
    const finiteTotal = available.reduce(
      (sum, o) =>
        sum +
        (o.stock_kind === "finite" && o.stock_quantity ? o.stock_quantity : 0),
      0,
    );
    const nonFinite = available.filter((o) => o.stock_kind !== "finite").length;
    const currencies = Array.from(
      new Set(accOffers.map((o) => o.wholesale_currency).filter(Boolean)),
    ).sort();
    const key = resolveAccountApiKey(acc);

    return {
      id: acc.id,
      supplier_kind: acc.supplierKind,
      account_label: acc.accountLabel,
      base_url: acc.baseUrl,
      auth_mode: acc.authMode,
      default_currency: acc.defaultCurrency,
      enabled: acc.enabled,
      has_api_key: Boolean(key),
      api_key_hint: maskHint(key),
      encryption_key_version: 1,
      connection_status: key
        ? acc.connectionStatus === "unconfigured"
          ? "healthy"
          : acc.connectionStatus
        : accOffers.length > 0
          ? "healthy"
          : "unconfigured",
      product_count: accOffers.length,
      available_product_count: available.length,
      excluded_product_count: excluded.length,
      finite_stock_total: finiteTotal,
      non_finite_available_count: nonFinite,
      offer_currencies:
        currencies.length > 0 ? currencies : [acc.defaultCurrency],
      sync_interval_secs: acc.syncIntervalSecs,
      timeout_ms: acc.timeoutMs,
      last_sync_at: acc.lastSyncAt,
      last_success_at: acc.lastSuccessAt,
      last_error: acc.lastError,
      last_latency_ms: acc.lastLatencyMs,
      wallet_balance: acc.walletBalance,
      wallet_currency: acc.walletCurrency,
      rate_limit_until: null,
      created_at: acc.createdAt,
      updated_at: acc.updatedAt,
    };
  });
}

export function buildOverview(
  store: LocalCommerceStoreData,
): CommerceOverviewDto {
  const summaries = buildAccountSummaries(store);
  const availOffers = store.offers.filter(
    (o) => o.is_available && !o.is_excluded,
  ).length;
  const exclOffers = store.offers.filter((o) => o.is_excluded).length;
  const latestPub =
    store.publishedSnapshots.find((s) => s.is_active) ??
    store.publishedSnapshots[0] ??
    null;

  return {
    total_accounts: summaries.length,
    enabled_accounts: summaries.filter((a) => a.enabled).length,
    healthy_accounts: summaries.filter((a) => a.connection_status === "healthy")
      .length,
    failing_accounts: summaries.filter((a) => a.connection_status === "error")
      .length,
    rate_limited_accounts: summaries.filter(
      (a) => a.connection_status === "rate_limited",
    ).length,
    total_offers: store.offers.length,
    available_offers: availOffers,
    excluded_offers: exclOffers,
    total_products: store.products.length,
    total_packages:
      store.packages.length + store.approvals.filter((a) => a.approved).length,
    active_fx_rates: store.fxRates.filter((f) => f.is_active).length,
    active_pricing_rules: store.pricingRules.filter((r) => r.enabled).length,
    recent_changes_count: store.auditEvents.length,
    published_version: latestPub?.version ?? null,
    published_at: latestPub?.published_at ?? null,
    sync_scheduler_enabled: true,
    vault_configured: true,
    mfa_required: false,
    user_mfa_enabled: false,
  };
}

export async function syncLocalAccount(
  store: LocalCommerceStoreData,
  accountId: string,
): Promise<SyncAccountResult> {
  const acc = store.accounts.find((a) => a.id === accountId);
  if (!acc) {
    throw new Error(`Account not found: ${accountId}`);
  }
  const now = new Date().toISOString();
  const apiKey = resolveAccountApiKey(acc);
  if (!apiKey) {
    const existingCount = store.offers.filter(
      (o) => o.supplier_account_id === acc.id,
    ).length;
    return {
      account_id: acc.id,
      account_label: acc.accountLabel,
      supplier_kind: acc.supplierKind,
      connection_status: existingCount > 0 ? "healthy" : "unconfigured",
      status: "skipped_disabled",
      synced_at: now,
      pages_fetched: 0,
      product_count: existingCount,
      latency_ms: 0,
      error: `No live API key configured (${acc.envKeyName}). Set it in .env.local or Vault to pull fresh live data.`,
      wallet_balance: acc.walletBalance,
      wallet_currency: acc.walletCurrency,
    };
  }

  const res = await fetchLiveSupplierCatalog(acc, apiKey);
  acc.lastSyncAt = now;
  acc.lastLatencyMs = res.latencyMs;
  acc.updatedAt = now;

  if (!res.ok) {
    acc.connectionStatus = "error";
    acc.lastError = res.error ?? "Unknown sync error";
    saveLocalStore(store);
    return {
      account_id: acc.id,
      account_label: acc.accountLabel,
      supplier_kind: acc.supplierKind,
      connection_status: "error",
      status: "error",
      synced_at: now,
      pages_fetched: res.pagesFetched,
      latency_ms: res.latencyMs,
      error: acc.lastError,
    };
  }

  // Merge fetched offers cleanly by (supplier_account_id, external_product_id)
  const existingByExt = new Map<string, SupplierOfferRecord>();
  for (const o of store.offers) {
    if (o.supplier_account_id === acc.id) {
      existingByExt.set(o.external_product_id, o);
    }
  }

  let added = 0;
  let updated = 0;
  const freshIds = new Set<string>();
  const keptOther = store.offers.filter(
    (o) => o.supplier_account_id !== acc.id,
  );
  const nextForAccount: SupplierOfferRecord[] = [];

  for (const raw of res.offers) {
    freshIds.add(raw.externalProductId);
    const prev = existingByExt.get(raw.externalProductId);
    const id = prev?.id ?? randomUUID();
    const rec: SupplierOfferRecord = {
      id,
      supplier_account_id: acc.id,
      external_product_id: raw.externalProductId,
      name: raw.name,
      description: raw.description,
      category_hint: raw.categoryHint,
      product_classification: raw.productClassification ?? "standard_digital",
      wholesale_cost: raw.wholesaleCost,
      wholesale_currency: raw.wholesaleCurrency,
      reference_retail_price: raw.referenceRetailPrice,
      stock_kind: raw.stockKind,
      stock_quantity: raw.stockQuantity,
      is_available: raw.isAvailable,
      duration_value: raw.durationValue,
      duration_unit: raw.durationUnit,
      warranty_kind: raw.warrantyKind,
      warranty_days: raw.warrantyDays,
      warranty_summary: raw.warrantySummary,
      activation_mode: raw.activationMode,
      delivery_mode: raw.deliveryMode,
      price_per: raw.pricePer,
      min_quantity: raw.minQuantity,
      max_quantity: raw.maxQuantity,
      promotions_json: raw.promotionsJson,
      requirements_json: null,
      is_excluded: raw.isExcluded ?? false,
      exclusion_reason: raw.exclusionReason ?? null,
      first_seen_at: prev?.first_seen_at ?? now,
      last_seen_at: now,
    };
    if (!prev) added += 1;
    else if (
      prev.wholesale_cost !== rec.wholesale_cost ||
      prev.stock_quantity !== rec.stock_quantity ||
      prev.is_available !== rec.is_available
    ) {
      updated += 1;
    }
    nextForAccount.push(rec);
  }

  // Mark vanished offers unavailable instead of silently deleting linked references
  let removed = 0;
  for (const [extId, prev] of existingByExt.entries()) {
    if (!freshIds.has(extId)) {
      removed += 1;
      nextForAccount.push({
        ...prev,
        is_available: false,
        stock_quantity: prev.stock_kind === "finite" ? 0 : prev.stock_quantity,
      });
    }
  }

  store.offers = [...keptOther, ...nextForAccount];
  acc.connectionStatus = "healthy";
  acc.lastSuccessAt = now;
  acc.lastError = null;
  acc.walletBalance = res.walletBalance;
  acc.walletCurrency = res.walletCurrency;
  sanitizedCache.clear();
  appendAudit(store, "sync_account", "supplier_account", acc.id, {
    added,
    updated,
    removed,
    total: res.offers.length,
  });
  saveLocalStore(store);

  return {
    account_id: acc.id,
    account_label: acc.accountLabel,
    supplier_kind: acc.supplierKind,
    connection_status: "healthy",
    status: "synced_updated",
    synced_at: now,
    pages_fetched: res.pagesFetched,
    product_count: res.offers.length,
    latency_ms: res.latencyMs,
    wallet_balance: res.walletBalance,
    wallet_currency: res.walletCurrency,
    diff: {
      created_count: added,
      price_changed_count: updated,
      availability_changed_count: removed,
      removed_count: removed,
      restored_count: 0,
      offers_total: res.offers.length,
      offers_available: res.offers.filter((o) => o.isAvailable).length,
      offers_excluded: res.offers.filter((o) => o.isExcluded).length,
    },
  };
}

export function buildOfferAdminDtos(
  store: LocalCommerceStoreData,
  filters: {
    accountId?: string | null;
    supplierKind?: string | null;
    search?: string | null;
    availableOnly?: boolean;
    includeExcluded?: boolean;
    brandSlug?: string | null;
    offerCategory?: string | null;
    limit?: number;
  } = {},
): SupplierOfferAdminDto[] {
  const accMap = new Map(store.accounts.map((a) => [a.id, a]));
  const q = (filters.search ?? "").trim().toLowerCase();
  const limit = filters.limit ?? 2000;
  const out: SupplierOfferAdminDto[] = [];

  for (const offer of store.offers) {
    const acc = accMap.get(offer.supplier_account_id);
    if (!acc) continue;
    if (filters.accountId && offer.supplier_account_id !== filters.accountId)
      continue;
    if (filters.supplierKind && acc.supplierKind !== filters.supplierKind)
      continue;
    if (filters.availableOnly && !offer.is_available) continue;

    const san = getSanitizedOffer(offer);
    if (
      !filters.includeExcluded &&
      (offer.is_excluded || san.offerCategory === "excluded")
    )
      continue;
    if (filters.brandSlug && san.matchedProductSlug !== filters.brandSlug)
      continue;
    if (filters.offerCategory && san.offerCategory !== filters.offerCategory)
      continue;

    if (q) {
      const hay =
        `${offer.name} ${offer.description ?? ""} ${san.titleAr} ${san.titleEn} ${san.matchedProductSlug ?? ""} ${acc.accountLabel}`.toLowerCase();
      if (!hay.includes(q)) continue;
    }

    out.push({
      offer,
      suggested_brand_slug: san.matchedProductSlug,
      supplier_account_label: acc.accountLabel,
      supplier_kind: acc.supplierKind,
    });
    if (out.length >= limit) break;
  }

  return out;
}

export function buildWorkspaceProducts(
  store: LocalCommerceStoreData,
): WorkspaceProductDto[] {
  const offerMap = new Map(store.offers.map((o) => [o.id, o]));
  const accMap = new Map(store.accounts.map((a) => [a.id, a]));

  return store.products.map((product) => {
    // Combine manually created packages + local approvals for this product
    const pkgs = store.packages.filter(
      (p) => p.canonical_product_id === product.id,
    );
    const wsPackages = pkgs.map((pkg) => {
      const pkgLinks = store.links.filter(
        (l) => l.canonical_package_id === pkg.id,
      );
      const linkedOffers = pkgLinks
        .map((link) => {
          const offer = offerMap.get(link.supplier_offer_id);
          if (!offer) return null;
          const acc = accMap.get(offer.supplier_account_id);
          if (!acc) return null;
          return {
            link,
            offer,
            supplier_account_label: acc.accountLabel,
            supplier_kind: acc.supplierKind,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      const primary =
        linkedOffers.find((l) => l.offer.is_available) ?? linkedOffers[0];
      const pricingPreview = primary
        ? toSdkBreakdown(
            computeLocalOfferQuote({
              wholesaleCost: Number(primary.offer.wholesale_cost),
              wholesaleCurrency: primary.offer.wholesale_currency,
              pricePer: primary.offer.price_per,
              productSlug: product.slug,
              fxRates: store.fxRates,
              campaign: store.launchCampaign,
            }),
            "YER",
          )
        : null;

      return {
        package: pkg,
        linked_offers: linkedOffers,
        pricing_preview: pricingPreview,
        pricing_error: primary
          ? primary.offer.is_available
            ? null
            : "Linked supplier offer is out of stock"
          : "No supplier offer linked",
      };
    });

    return {
      product,
      packages: wsPackages,
    };
  });
}

export type OffersHubDealItem = {
  offerId: string;
  supplierAccountId: string;
  supplierAccountLabel: string;
  supplierKind: SupplierKind;
  rawName: string;
  rawDescription: string | null;
  sanitized: SanitizedOfferView;
  stockQuantity: number | null;
  stockKind: string;
  isAvailable: boolean;
  quote: LocalPriceQuote;
  isApproved: boolean;
  approvalId: string | null;
};

export type ProductComparisonRow = {
  slug: string;
  nameAr: string;
  nameEn: string;
  categoryId: string;
  isApi: boolean;
  offerCount: number;
  availableCount: number;
  supplierCount: number;
  approvedCount: number;
  cheapest: OffersHubDealItem | null;
  offers: OffersHubDealItem[];
};

export function buildOffersHubPayload(store: LocalCommerceStoreData) {
  const accMap = new Map(store.accounts.map((a) => [a.id, a]));
  const approvalByOffer = new Map<string, LocalApprovalSelection>();
  for (const a of store.approvals) {
    if (a.approved) approvalByOffer.set(a.primaryOfferId, a);
  }

  const allItems: OffersHubDealItem[] = [];
  const byProduct = new Map<string, OffersHubDealItem[]>();

  for (const offer of store.offers) {
    const acc = accMap.get(offer.supplier_account_id);
    if (!acc) continue;
    const san = getSanitizedOffer(offer);
    if (offer.is_excluded || san.offerCategory === "excluded") continue;

    const approval = approvalByOffer.get(offer.id);
    const quote = computeLocalOfferQuote({
      wholesaleCost: Number(offer.wholesale_cost),
      wholesaleCurrency: offer.wholesale_currency,
      pricePer: offer.price_per,
      productSlug: san.matchedProductSlug,
      fxRates: store.fxRates,
      campaign: store.launchCampaign,
      overrideOfficialMarkup: approval?.officialMarkupOverride,
      overrideLaunchMarkup: approval?.launchMarkupOverride,
      overrideFixedSellYer: approval?.fixedSellPriceYer,
    });

    const item: OffersHubDealItem = {
      offerId: offer.id,
      supplierAccountId: acc.id,
      supplierAccountLabel: acc.accountLabel,
      supplierKind: acc.supplierKind,
      rawName: offer.name,
      rawDescription: offer.description ?? null,
      sanitized: san,
      stockQuantity: offer.stock_quantity ?? null,
      stockKind: offer.stock_kind,
      isAvailable: offer.is_available,
      quote,
      isApproved: Boolean(approval),
      approvalId: approval?.id ?? null,
    };
    allItems.push(item);

    if (san.matchedProductSlug) {
      const list = byProduct.get(san.matchedProductSlug) ?? [];
      list.push(item);
      byProduct.set(san.matchedProductSlug, list);
    }
  }

  const sortByAvailAndPrice = (a: OffersHubDealItem, b: OffersHubDealItem) => {
    if (a.isAvailable !== b.isAvailable) return a.isAvailable ? -1 : 1;
    return a.quote.sellPriceYer - b.quote.sellPriceYer;
  };

  const supplierDeals = allItems
    .filter(
      (i) =>
        i.isAvailable &&
        (i.sanitized.hasSupplierDiscount || i.sanitized.isDeal) &&
        !i.sanitized.isCombo,
    )
    .sort(
      (a, b) =>
        (b.sanitized.supplierDiscountPercent ?? 0) -
        (a.sanitized.supplierDiscountPercent ?? 0),
    )
    .slice(0, 160);

  const bulkDeals = allItems
    .filter((i) => i.isAvailable && i.sanitized.bulkDiscounts.length > 0)
    .sort(sortByAvailAndPrice)
    .slice(0, 120);

  const comboDeals = allItems
    .filter((i) => i.sanitized.isCombo)
    .sort(sortByAvailAndPrice);

  // Unmatched / New supplier products not matching any of our 102 catalog brands
  const unmatchedOffers = allItems
    .filter(
      (i) =>
        i.isAvailable &&
        !i.sanitized.matchedProductSlug &&
        !i.sanitized.isCombo,
    )
    .sort(sortByAvailAndPrice)
    .slice(0, 200);

  const comparisons: ProductComparisonRow[] = store.products.map((prod) => {
    const list = (byProduct.get(prod.slug) ?? [])
      .slice()
      .sort(sortByAvailAndPrice);
    const avail = list.filter((i) => i.isAvailable);
    const suppliers = new Set(avail.map((i) => i.supplierAccountLabel));
    return {
      slug: prod.slug,
      nameAr: prod.name_ar,
      nameEn: prod.name_en,
      categoryId: prod.category_id,
      isApi: prod.category_id === "api",
      offerCount: list.length,
      availableCount: avail.length,
      supplierCount: suppliers.size,
      approvedCount: list.filter((i) => i.isApproved).length,
      cheapest: avail[0] ?? list[0] ?? null,
      offers: list.slice(0, 40),
    };
  });

  const usdToYer = resolveUsdToYer(store.fxRates);
  return {
    usdToYer,
    campaign: store.launchCampaign,
    stats: {
      totalOffers: allItems.length,
      availableOffers: allItems.filter((i) => i.isAvailable).length,
      supplierDiscountCount: supplierDeals.length,
      bulkDiscountCount: bulkDeals.length,
      comboCount: comboDeals.length,
      unmatchedCount: unmatchedOffers.length,
      approvedCount: store.approvals.filter((a) => a.approved).length,
      approvedProductsCount: new Set(
        store.approvals.filter((a) => a.approved).map((a) => a.productSlug),
      ).size,
      apiProductCount: comparisons.filter((c) => c.isApi).length,
      totalProducts: comparisons.length,
      publishedVersion:
        store.publishedSnapshots.find((s) => s.is_active)?.version ?? null,
    },
    supplierDeals,
    bulkDeals,
    comboDeals,
    unmatchedOffers,
    comparisons,
    approvals: store.approvals,
  };
}

/**
 * Automatically curates the best, non-duplicate, multi-tier packages across ALL 102 canonical products
 * in their exact category & display order, pairing each primary offer with a backup supplier offer
 * when available for stock failover.
 */
export function autoCurateAllProducts(
  store: LocalCommerceStoreData,
  options: {
    resetExisting?: boolean;
    autoExport?: boolean;
    maxPerProduct?: number;
  } = {},
): {
  productsCovered: number;
  packagesApproved: number;
  dealsIncluded: number;
  exportedVersion: number | null;
} {
  const maxPerProduct = options.maxPerProduct ?? 14;
  const now = new Date().toISOString();

  // Preserve manual disables unless resetExisting = true
  const manuallyDisabledOfferIds = new Set(
    options.resetExisting
      ? []
      : store.approvals.filter((a) => !a.approved).map((a) => a.primaryOfferId),
  );
  const existingCustomByOffer = new Map(
    options.resetExisting
      ? []
      : store.approvals.map((a) => [a.primaryOfferId, a]),
  );

  const byProduct = new Map<
    string,
    Array<{
      offer: SupplierOfferRecord;
      san: SanitizedOfferView;
      quote: LocalPriceQuote;
    }>
  >();
  const outOfStockByProduct = new Map<
    string,
    Array<{
      offer: SupplierOfferRecord;
      san: SanitizedOfferView;
      quote: LocalPriceQuote;
    }>
  >();

  for (const offer of store.offers) {
    if (offer.is_excluded) continue;
    const san = getSanitizedOffer(offer);
    if (san.offerCategory === "excluded" || !san.matchedProductSlug) continue;
    const quote = computeLocalOfferQuote({
      wholesaleCost: Number(offer.wholesale_cost),
      wholesaleCurrency: offer.wholesale_currency,
      pricePer: offer.price_per,
      productSlug: san.matchedProductSlug,
      fxRates: store.fxRates,
      campaign: store.launchCampaign,
    });
    if (quote.sellPriceYer <= 0) continue;
    if (offer.is_available) {
      const arr = byProduct.get(san.matchedProductSlug) ?? [];
      arr.push({ offer, san, quote });
      byProduct.set(san.matchedProductSlug, arr);
    } else {
      const arr = outOfStockByProduct.get(san.matchedProductSlug) ?? [];
      arr.push({ offer, san, quote });
      outOfStockByProduct.set(san.matchedProductSlug, arr);
    }
  }

  const nextApprovals: LocalApprovalSelection[] = [];
  const coveredSlugs = new Set<string>();
  let dealsIncluded = 0;

  for (const prod of store.products) {
    const liveCandidates = byProduct.get(prod.slug);
    const oosCandidates =
      !liveCandidates || liveCandidates.length === 0
        ? outOfStockByProduct.get(prod.slug)
        : undefined;
    const candidates =
      liveCandidates && liveCandidates.length > 0
        ? liveCandidates
        : oosCandidates;
    if (!candidates || candidates.length === 0) continue;
    const productLimit =
      liveCandidates && liveCandidates.length > 0
        ? maxPerProduct
        : Math.min(4, maxPerProduct);

    // Deduplicate by (groupId, title/credit/duration bucket, warranty vs no-warranty)
    // so each product displays clean diverse tiers (e.g. Plus/Business/Pro, $10/$30/$50/$100, 1M/3M/12M)
    const buckets = new Map<
      string,
      Array<{
        offer: SupplierOfferRecord;
        san: SanitizedOfferView;
        quote: LocalPriceQuote;
      }>
    >();

    for (const c of candidates) {
      const creditKey = c.san.creditAmount
        ? `${c.san.creditCurrency}:${c.san.creditAmount}`
        : "nocred";
      const durKey =
        c.san.durationValue && c.san.durationUnit
          ? `${c.san.durationValue}${c.san.durationUnit}`
          : "nodur";
      const warKey =
        c.san.warrantyKind === "full"
          ? "full"
          : c.san.warrantyKind === "none"
            ? "none"
            : "part";
      const limKey = c.san.usageLimitEn
        ? c.san.usageLimitEn.toLowerCase().slice(0, 24)
        : "";
      const groupKey = c.san.groupId ?? "default";
      // Keep distinct titles/tiers apart while collapsing identical offers from different suppliers
      const titleNorm = c.san.titleEn
        .toLowerCase()
        .replace(/[^a-z0-9$]+/g, "-")
        .slice(0, 48);
      const sig = `${groupKey}|${creditKey}|${durKey}|${warKey}|${limKey || titleNorm}`;
      const list = buckets.get(sig) ?? [];
      list.push(c);
      buckets.set(sig, list);
    }

    // Pick best (cheapest reliable) primary + backup supplier offer per unique bucket
    const winners: Array<{
      primary: {
        offer: SupplierOfferRecord;
        san: SanitizedOfferView;
        quote: LocalPriceQuote;
      };
      backup: {
        offer: SupplierOfferRecord;
        san: SanitizedOfferView;
        quote: LocalPriceQuote;
      } | null;
    }> = [];

    for (const group of buckets.values()) {
      group.sort((a, b) => {
        // Prefer offers with explicit warranty & healthy stock, then cheapest YER price
        const stockA =
          a.offer.stock_kind === "finite" ? (a.offer.stock_quantity ?? 0) : 999;
        const stockB =
          b.offer.stock_kind === "finite" ? (b.offer.stock_quantity ?? 0) : 999;
        const lowA = stockA > 0 && stockA < 2 ? 1 : 0;
        const lowB = stockB > 0 && stockB < 2 ? 1 : 0;
        if (lowA !== lowB) return lowA - lowB;
        return a.quote.sellPriceYer - b.quote.sellPriceYer;
      });
      const primary = group[0];
      const backup =
        group.find(
          (g) =>
            g.offer.supplier_account_id !== primary.offer.supplier_account_id,
        ) ??
        group[1] ??
        null;
      winners.push({ primary, backup });
    }

    // Sort winners cleanly: ensure supplier deals & warranted tiers surface, ordered by group then credit/price
    winners.sort((a, b) => {
      const gA = a.primary.san.groupId ?? "";
      const gB = b.primary.san.groupId ?? "";
      if (gA !== gB) return gA.localeCompare(gB);
      if (
        a.primary.san.creditAmount &&
        b.primary.san.creditAmount &&
        a.primary.san.creditAmount !== b.primary.san.creditAmount
      ) {
        return a.primary.san.creditAmount - b.primary.san.creditAmount;
      }
      return a.primary.quote.sellPriceYer - b.primary.quote.sellPriceYer;
    });

    // Round-robin across every distinct groupId first so every plan family tab (e.g. Plus, Business, Pro;
    // or USD Credits, Token Packs, Daily/Unlimited) is always represented inside maxPerProduct!
    const winnersByGroup = new Map<string, typeof winners>();
    for (const w of winners) {
      const g = w.primary.san.groupId ?? "default";
      const arr = winnersByGroup.get(g) ?? [];
      arr.push(w);
      winnersByGroup.set(g, arr);
    }
    const selected: typeof winners = [];
    const seenCustomerRows = new Set<string>();
    const groupQueues = Array.from(winnersByGroup.values());
    let round = 0;
    while (selected.length < productLimit) {
      let addedAny = false;
      for (const q of groupQueues) {
        if (round < q.length && selected.length < productLimit) {
          const item = q[round];
          const rowSig = `${item.primary.san.titleAr}|${item.primary.quote.sellPriceYer}|${item.primary.san.warrantyLabelAr}`;
          if (!seenCustomerRows.has(rowSig)) {
            seenCustomerRows.add(rowSig);
            selected.push(item);
          }
          addedAny = true;
        }
      }
      if (!addedAny) break;
      round += 1;
    }

    // Guarantee at least one active deal is included if this product has any supplier deal
    const dealWinner = winners.find((w) => w.primary.san.isDeal);
    if (dealWinner && !selected.includes(dealWinner) && selected.length > 0) {
      selected[selected.length - 1] = dealWinner;
    }

    for (let idx = 0; idx < selected.length; idx++) {
      const { primary, backup } = selected[idx];
      if (manuallyDisabledOfferIds.has(primary.offer.id)) continue;
      const prev = existingCustomByOffer.get(primary.offer.id);
      if (primary.san.isDeal) dealsIncluded += 1;
      coveredSlugs.add(prod.slug);

      nextApprovals.push({
        id:
          prev?.id ??
          `auto-${prod.slug}-${idx + 1}-${primary.offer.id.slice(0, 8)}`,
        productSlug: prod.slug,
        packageSlug:
          prev?.packageSlug ??
          `${prod.slug}-${primary.san.groupId ?? "plan"}-${idx + 1}-${primary.offer.external_product_id.slice(0, 12)}`
            .toLowerCase()
            .replace(/[^a-z0-9-]+/g, "-"),
        primaryOfferId: primary.offer.id,
        backupOfferId: backup?.offer.id ?? null,
        customNameAr: prev?.customNameAr ?? null,
        customNameEn: prev?.customNameEn ?? null,
        customDescriptionAr: prev?.customDescriptionAr ?? null,
        customDescriptionEn: prev?.customDescriptionEn ?? null,
        officialMarkupOverride: prev?.officialMarkupOverride ?? null,
        launchMarkupOverride: prev?.launchMarkupOverride ?? null,
        fixedSellPriceYer: prev?.fixedSellPriceYer ?? null,
        includeBulkDiscounts: true,
        approved: true,
        approvedAt: prev?.approvedAt ?? now,
        updatedAt: now,
      });
    }
  }

  // Re-attach manually disabled selections so user overrides remain remembered
  if (!options.resetExisting) {
    for (const prev of store.approvals) {
      if (!prev.approved) {
        nextApprovals.push(prev);
      }
    }
  }

  store.approvals = nextApprovals;
  appendAudit(store, "auto_curate_catalog", "catalog", "all-102", {
    productsCovered: coveredSlugs.size,
    packagesApproved: nextApprovals.filter((a) => a.approved).length,
    dealsIncluded,
  });

  let exportedVersion: number | null = null;
  if (options.autoExport) {
    const pub = publishApprovedCatalogToFile(
      store,
      `Auto-curated catalog (${coveredSlugs.size} products, ${nextApprovals.filter((a) => a.approved).length} packages)`,
    );
    exportedVersion = pub.record.version;
  } else {
    saveLocalStore(store);
  }

  return {
    productsCovered: coveredSlugs.size,
    packagesApproved: nextApprovals.filter((a) => a.approved).length,
    dealsIncluded,
    exportedVersion,
  };
}

/**
 * Builds the clean, customer-facing `PublishedStoreCatalogDto` from manually approved items ONLY.
 * Strictly strips every supplier name, wholesale cost, URL, and Telegram link!
 */
export function buildApprovedStorefrontCatalog(store: LocalCommerceStoreData): {
  catalog: PublishedStoreCatalogDto;
  preview: PublishPreviewResult;
} {
  const offerMap = new Map(store.offers.map((o) => [o.id, o]));
  const prodBySlug = new Map(store.products.map((p) => [p.slug, p]));
  const activeVersion =
    store.publishedSnapshots.find((s) => s.is_active)?.version ?? null;
  const nextVersion = (store.publishedSnapshots[0]?.version ?? 0) + 1;

  const grouped = new Map<string, PublicStorePackageDto[]>();
  const productGroupsMap = new Map<
    string,
    Map<
      string,
      {
        id: string;
        label_ar: string;
        label_en: string;
        description_ar: string | null;
        description_en: string | null;
      }
    >
  >();
  const blocked: PublishPreviewResult["blocked_packages"] = [];

  for (const sel of store.approvals) {
    if (!sel.approved) continue;
    const prod = prodBySlug.get(sel.productSlug);
    if (!prod) continue;

    // Live stock failover: Primary -> Backup -> Out of stock
    const primary = offerMap.get(sel.primaryOfferId);
    const backup = sel.backupOfferId
      ? offerMap.get(sel.backupOfferId)
      : undefined;
    const effective =
      primary && primary.is_available
        ? primary
        : backup && backup.is_available
          ? backup
          : primary;

    if (!effective) {
      blocked.push({
        package_id: sel.id,
        product_slug: sel.productSlug,
        package_slug: sel.packageSlug,
        reason: "Primary supplier offer missing",
      });
      continue;
    }

    const san = getSanitizedOffer(effective);
    const quote = computeLocalOfferQuote({
      wholesaleCost: Number(effective.wholesale_cost),
      wholesaleCurrency: effective.wholesale_currency,
      pricePer: effective.price_per,
      productSlug: prod.slug,
      fxRates: store.fxRates,
      campaign: store.launchCampaign,
      overrideOfficialMarkup: sel.officialMarkupOverride,
      overrideLaunchMarkup: sel.launchMarkupOverride,
      overrideFixedSellYer: sel.fixedSellPriceYer,
    });

    if (san.groupId && san.groupLabelAr && san.groupLabelEn) {
      const gm = productGroupsMap.get(prod.slug) ?? new Map();
      if (!gm.has(san.groupId)) {
        gm.set(san.groupId, {
          id: san.groupId,
          label_ar: san.groupLabelAr,
          label_en: san.groupLabelEn,
          description_ar: san.groupDescriptionAr,
          description_en: san.groupDescriptionEn,
        });
      }
      productGroupsMap.set(prod.slug, gm);
    }

    const pkgDto: PublicStorePackageDto & {
      group_id?: string | null;
      compare_at_price?: string | null;
      price_sar?: string | null;
      compare_at_price_sar?: string | null;
      price_usd?: string | null;
      compare_at_price_usd?: string | null;
      features_ar?: string[];
      features_en?: string[];
      usage_guide_ar?: string | null;
      usage_guide_en?: string | null;
      activation_guide_ar?: string | null;
      activation_guide_en?: string | null;
      is_deal?: boolean;
      deal_badge_ar?: string | null;
      deal_badge_en?: string | null;
      bulk_discounts?: Array<{
        min_quantity: number;
        percent?: number;
        bonus_units?: number;
      }>;
    } = {
      id: sel.id,
      slug: sel.packageSlug,
      group_id: san.groupId,
      name_ar: sel.customNameAr?.trim() || san.titleAr,
      name_en: sel.customNameEn?.trim() || san.titleEn,
      description_ar:
        sel.customDescriptionAr?.trim() ||
        san.shortSummaryAr ||
        san.descriptionAr,
      description_en:
        sel.customDescriptionEn?.trim() ||
        san.shortSummaryEn ||
        san.descriptionEn,
      duration_value: san.durationValue,
      duration_unit: san.durationUnit,
      account_type: san.accountType,
      activation_mode: san.activationMode,
      delivery_mode: null,
      warranty_kind:
        san.warrantyKind === "replacement" ? "limited" : san.warrantyKind,
      warranty_days: san.warrantyDays,
      warranty_label_ar: san.warrantyLabelAr,
      warranty_label_en: san.warrantyLabelEn,
      credit_amount:
        san.creditAmount !== null ? String(san.creditAmount) : null,
      credit_currency: san.creditCurrency,
      price_amount: String(quote.sellPriceYer),
      price_currency: "YER",
      compare_at_price:
        quote.launchCampaignActive &&
        quote.officialPriceYer > quote.sellPriceYer
          ? String(quote.officialPriceYer)
          : null,
      price_sar: String(quote.sellPriceSar),
      compare_at_price_sar:
        quote.launchCampaignActive &&
        quote.officialPriceSar > quote.sellPriceSar
          ? String(quote.officialPriceSar)
          : null,
      price_usd: quote.sellPriceUsd.toFixed(2),
      compare_at_price_usd:
        quote.launchCampaignActive &&
        quote.officialPriceUsd > quote.sellPriceUsd
          ? quote.officialPriceUsd.toFixed(2)
          : null,
      stock_kind: effective.is_available ? effective.stock_kind : "finite",
      stock_state: effective.is_available ? san.stockState : "out_of_stock",
      available_quantity: effective.is_available ? effective.stock_quantity : 0,
      available: effective.is_available,
      min_quantity: effective.min_quantity ?? 1,
      max_quantity: effective.max_quantity ?? null,
      featured: san.isDeal || (grouped.get(prod.slug)?.length ?? 0) === 0,
      display_order: (grouped.get(prod.slug)?.length ?? 0) + 1,
      features_ar: san.technicalHighlightsAr,
      features_en: san.technicalHighlightsEn,
      usage_guide_ar: san.usageGuideAr || null,
      usage_guide_en: san.usageGuideEn || null,
      activation_guide_ar: san.activationGuideAr || null,
      activation_guide_en: san.activationGuideEn || null,
      is_deal: san.isDeal,
      deal_badge_ar: san.dealBadgeAr,
      deal_badge_en: san.dealBadgeEn,
      bulk_discounts: sel.includeBulkDiscounts
        ? san.bulkDiscounts
            .filter((b) => b.discountPercent || b.bonusUnits)
            .map((b) => ({
              min_quantity: b.minQuantity,
              percent: b.discountPercent,
              bonus_units: b.bonusUnits,
            }))
        : [],
    };

    const list = grouped.get(prod.slug) ?? [];
    list.push(pkgDto);
    grouped.set(prod.slug, list);
  }

  const products: Array<
    PublicStoreProductDto & {
      offer_groups?: Array<{
        id: string;
        label_ar: string;
        label_en: string;
        description_ar: string | null;
        description_en: string | null;
      }>;
    }
  > = [];
  const usedCats = new Set<string>();

  for (const prod of store.products) {
    const pkgs = grouped.get(prod.slug);
    if (!pkgs || pkgs.length === 0) continue;
    usedCats.add(prod.category_id);
    const gm = productGroupsMap.get(prod.slug);
    const offerGroups =
      gm && gm.size >= 2 ? Array.from(gm.values()) : undefined;
    products.push({
      id: prod.id,
      slug: prod.slug,
      brand_slug: prod.brand_slug ?? prod.slug,
      aliases: prod.aliases ?? [],
      name_ar: prod.name_ar,
      name_en: prod.name_en,
      description_ar: prod.description_ar,
      description_en: prod.description_en,
      category_id: prod.category_id,
      product_classification: prod.product_classification,
      image_url: prod.image_url ?? null,
      featured: prod.featured,
      display_order: prod.display_order,
      packages: pkgs,
      offer_groups: offerGroups,
    });
  }

  const categories = brandCategories
    .filter((c) => usedCats.has(c.id))
    .map((c) => ({
      id: c.id,
      name_ar: typeof c.name === "string" ? c.name : (c.name.ar ?? c.id),
      name_en: typeof c.name === "string" ? c.name : (c.name.en ?? c.id),
      description_ar:
        typeof c.description === "string"
          ? c.description
          : (c.description?.ar ?? ""),
      description_en:
        typeof c.description === "string"
          ? c.description
          : (c.description?.en ?? ""),
      accent: c.accent,
      kind: c.kind ?? "apps",
      order: c.order,
    }));

  const catalog: PublishedStoreCatalogDto & {
    fx_rates?: { usd_to_yer: number; sar_to_yer: number; usd_to_sar: number };
  } = {
    available: products.length > 0,
    snapshot_version: nextVersion,
    published_at: new Date().toISOString(),
    fx_rates: {
      usd_to_yer: resolveUsdToYer(store.fxRates),
      sar_to_yer: resolveSarToYer(store.fxRates),
      usd_to_sar: Number(
        (
          resolveUsdToYer(store.fxRates) / resolveSarToYer(store.fxRates)
        ).toFixed(2),
      ),
    },
    categories,
    products,
  };

  const totalPackages = products.reduce((sum, p) => sum + p.packages.length, 0);
  const activeSnap = store.publishedSnapshots.find((s) => s.is_active);
  const prevPackagesMap = new Map<string, PublicStorePackageDto>();
  if (activeSnap?.catalog_payload_json) {
    try {
      const parsedPrev = JSON.parse(
        activeSnap.catalog_payload_json,
      ) as PublishedStoreCatalogDto;
      for (const prevProd of parsedPrev.products ?? []) {
        for (const prevPkg of prevProd.packages ?? []) {
          prevPackagesMap.set(`${prevProd.slug}::${prevPkg.slug}`, prevPkg);
        }
      }
    } catch {
      // Fall back to empty baseline if snapshot payload cannot be parsed
    }
  }

  const changes: PublishPreviewResult["changes"] = [];
  const nextKeys = new Set<string>();
  for (const prod of products) {
    for (const pkg of prod.packages) {
      const key = `${prod.slug}::${pkg.slug}`;
      nextKeys.add(key);
      const prevPkg = prevPackagesMap.get(key);
      if (!prevPkg) {
        changes.push({
          change: "added",
          currency: pkg.price_currency,
          product_slug: prod.slug,
          package_slug: pkg.slug,
          previous_price: null,
          new_price: pkg.price_amount,
        });
      } else {
        const changed =
          prevPkg.price_amount !== pkg.price_amount ||
          (
            prevPkg as PublicStorePackageDto & {
              compare_at_price?: string | null;
            }
          ).compare_at_price !==
            (
              pkg as PublicStorePackageDto & {
                compare_at_price?: string | null;
              }
            ).compare_at_price ||
          prevPkg.available !== pkg.available ||
          prevPkg.available_quantity !== pkg.available_quantity ||
          prevPkg.name_ar !== pkg.name_ar ||
          prevPkg.name_en !== pkg.name_en ||
          prevPkg.warranty_label_ar !== pkg.warranty_label_ar;
        if (changed) {
          changes.push({
            change: "modified",
            currency: pkg.price_currency,
            product_slug: prod.slug,
            package_slug: pkg.slug,
            previous_price: prevPkg.price_amount,
            new_price: pkg.price_amount,
          });
        }
      }
    }
  }

  if (prevPackagesMap.size > 0) {
    for (const [key, prevPkg] of prevPackagesMap.entries()) {
      if (!nextKeys.has(key)) {
        const productSlug = key.split("::")[0] ?? "";
        changes.push({
          change: "removed",
          currency: prevPkg.price_currency,
          product_slug: productSlug,
          package_slug: prevPkg.slug,
          previous_price: prevPkg.price_amount,
          new_price: null,
        });
      }
    }
  }

  const preview: PublishPreviewResult = {
    active_version: activeVersion,
    next_version: nextVersion,
    ready_products_count: products.length,
    ready_packages_count: totalPackages,
    blocked_packages: blocked,
    changes,
    draft_catalog: catalog,
  };

  return { catalog, preview };
}

export function publishApprovedCatalogToFile(
  store: LocalCommerceStoreData,
  notes?: string | null,
) {
  const { catalog, preview } = buildApprovedStorefrontCatalog(store);
  const now = new Date().toISOString();
  const payloadJson = JSON.stringify(catalog, null, 2);

  writeApprovedSnapshotFiles(payloadJson);

  for (const snap of store.publishedSnapshots) {
    snap.is_active = false;
  }
  const record = {
    id: randomUUID(),
    version: preview.next_version,
    status: "published",
    is_active: true,
    published_at: now,
    published_by: "local-operator",
    notes:
      notes ??
      `Local approved snapshot (${preview.ready_products_count} products, ${preview.ready_packages_count} packages)`,
    catalog_payload_json: payloadJson,
    diff_summary_json: JSON.stringify({
      ready_products: preview.ready_products_count,
      ready_packages: preview.ready_packages_count,
      launch_campaign_enabled: store.launchCampaign.enabled,
      usd_to_yer: resolveUsdToYer(store.fxRates),
    }),
    pricing_snapshot_json: JSON.stringify({
      usd_to_yer: resolveUsdToYer(store.fxRates),
      official_markup_percent: store.launchCampaign.officialMarkupPercent,
      launch_markup_percent: store.launchCampaign.launchMarkupPercent,
      launch_enabled: store.launchCampaign.enabled,
    }),
    rolled_back_from_version: null,
  };
  store.publishedSnapshots.unshift(record);
  appendAudit(
    store,
    "publish_local_snapshot",
    "published_snapshot",
    record.id,
    {
      version: record.version,
      products: preview.ready_products_count,
      packages: preview.ready_packages_count,
    },
  );
  saveLocalStore(store);

  return { record, preview, filePath: APPROVED_CATALOG_PATH };
}
