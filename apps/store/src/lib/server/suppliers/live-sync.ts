import type { Catalog } from "@mulverse/catalog";
import { brandAssets } from "@mulverse/catalog/brands";
import type {
  CurrencyPriceMatrix,
  StoreDisplayCurrency,
  StoreDisplayFxRates,
} from "#lib/currency-helpers.js";
import {
  buildLocalApprovedCatalogBundle,
  type LocalApprovedSnapshotFile,
} from "#lib/server/local-approved-catalog.js";
import {
  clearSupplierCircuitBreaker,
  fetchLiveSupplierProducts,
  resolveConfiguredSupplierAccounts,
} from "./adapters.js";
import { normalizeAndSanitizeOffer } from "./normalizer.js";
import { computeLiveOfferQuote, resolveLivePricingConfig } from "./pricing.js";
import type {
  LivePriceQuote,
  LivePricingConfig,
  SanitizedOfferView,
  SupplierOfferRecord,
} from "./types.js";

export type LiveSyncedCatalogBundle = {
  catalog: Catalog;
  fxRates: StoreDisplayFxRates;
  currencyMatrix: CurrencyPriceMatrix;
  syncedAt: string;
  suppliersSynced: number;
  totalOffers: number;
};

type CachedRawSync = {
  snapshot: LocalApprovedSnapshotFile;
  syncedAtMs: number;
  syncedAtIso: string;
  suppliersSynced: number;
  totalOffers: number;
  bundlesByCurrency: Map<StoreDisplayCurrency, LiveSyncedCatalogBundle>;
};

const FRESH_TTL_MS = 5 * 60_000;
const STALE_TTL_MS = 60 * 60_000;
const SUPPLIER_TIMEOUT_MS = 5_000;
const MAX_OFFERS_PER_PRODUCT = 14;
const MAX_NORMALIZED_CACHE_ENTRIES = 10_000;

const syncCache = new Map<string, CachedRawSync>();
const inflightSyncs = new Map<string, Promise<CachedRawSync | null>>();
const normalizedOfferCache = new Map<string, SanitizedOfferView>();

function getMemoizedNormalizedOffer(offer: SupplierOfferRecord): SanitizedOfferView {
  const key = `${offer.id}|${offer.name}|${offer.description ?? ""}|${offer.wholesale_cost}|${offer.wholesale_currency}|${offer.stock_kind}|${offer.stock_quantity ?? ""}|${offer.is_available ? "1" : "0"}|${offer.warranty_summary ?? ""}`;
  const cached = normalizedOfferCache.get(key);
  if (cached) return cached;
  if (normalizedOfferCache.size >= MAX_NORMALIZED_CACHE_ENTRIES) {
    normalizedOfferCache.clear();
  }
  const normalized = normalizeAndSanitizeOffer(offer);
  normalizedOfferCache.set(key, normalized);
  return normalized;
}

export function clearLiveSupplierCache(): void {
  syncCache.clear();
  inflightSyncs.clear();
  normalizedOfferCache.clear();
  clearSupplierCircuitBreaker();
}

export function hasConfiguredSuppliers(
  env: Record<string, string | undefined> = process.env,
): boolean {
  return resolveConfiguredSupplierAccounts(env).length > 0;
}

function buildCacheKey(
  accounts: Array<{ account: { id: string }; apiKey: string }>,
  pricing: LivePricingConfig,
  maxPerProduct: number,
): string {
  return JSON.stringify({
    accounts: accounts.map((a) => `${a.account.id}:${a.apiKey.slice(-6)}`),
    pricing,
    maxPerProduct,
  });
}

const SUPPLIER_OBFUSCATED_CODES: Record<string, string> = {
  "acc-canboso-1": "CO1",
  "acc-canboso-2": "CO2",
  "acc-canboso-3": "CO3",
  "acc-sajid": "SD",
  "acc-storebat": "ST",
  "acc-scoopy": "SY",
  "acc-pai-world": "PD",
  "acc-prodseller": "PR",
};

function formatSupplierBrandCode(accountId: string): string {
  const normalizedId = accountId.trim().toLowerCase();
  const mapped = SUPPLIER_OBFUSCATED_CODES[normalizedId];
  if (mapped) return `mulverse-${mapped}`;

  const stripped = normalizedId.replace(/^acc-/, "");
  const numSuffix = stripped.match(/(\d+)$/)?.[1] ?? "";
  const letters = stripped.replace(/[^a-z]/g, "");
  if (letters.length >= 2) {
    const code = `${letters[0]}${letters[letters.length - 1]}`.toUpperCase();
    return `mulverse-${code}${numSuffix}`;
  }
  return `mulverse-${(letters || "MV").toUpperCase()}${numSuffix}`;
}

function buildCuratedSnapshotFromOffers(params: {
  offers: SupplierOfferRecord[];
  pricing: LivePricingConfig;
  maxPerProduct: number;
  syncedAtIso: string;
}): LocalApprovedSnapshotFile {
  const { offers, pricing, maxPerProduct, syncedAtIso } = params;

  const byProduct = new Map<
    string,
    Array<{
      offer: SupplierOfferRecord;
      san: SanitizedOfferView;
      quote: LivePriceQuote;
    }>
  >();
  const outOfStockByProduct = new Map<
    string,
    Array<{
      offer: SupplierOfferRecord;
      san: SanitizedOfferView;
      quote: LivePriceQuote;
    }>
  >();

  for (const offer of offers) {
    if (offer.is_excluded) continue;
    const san = getMemoizedNormalizedOffer(offer);
    if (san.offerCategory === "excluded" || !san.matchedProductSlug) continue;

    const quote = computeLiveOfferQuote({
      wholesaleCost: Number(offer.wholesale_cost),
      wholesaleCurrency: offer.wholesale_currency,
      pricePer: offer.price_per,
      config: pricing,
    });
    if (quote.sellPriceYer <= 0) continue;

    const entry = { offer, san, quote };
    if (offer.is_available) {
      const arr = byProduct.get(san.matchedProductSlug) ?? [];
      arr.push(entry);
      byProduct.set(san.matchedProductSlug, arr);
    } else {
      const arr = outOfStockByProduct.get(san.matchedProductSlug) ?? [];
      arr.push(entry);
      outOfStockByProduct.set(san.matchedProductSlug, arr);
    }
  }

  const products: LocalApprovedSnapshotFile["products"] = [];

  for (const brand of brandAssets) {
    const liveCandidates = byProduct.get(brand.slug);
    const oosCandidates =
      !liveCandidates || liveCandidates.length === 0
        ? outOfStockByProduct.get(brand.slug)
        : undefined;
    const candidates =
      liveCandidates && liveCandidates.length > 0 ? liveCandidates : oosCandidates;
    if (!candidates || candidates.length === 0) continue;

    const productLimit =
      liveCandidates && liveCandidates.length > 0
        ? maxPerProduct
        : Math.min(4, maxPerProduct);

    const buckets = new Map<
      string,
      Array<{
        offer: SupplierOfferRecord;
        san: SanitizedOfferView;
        quote: LivePriceQuote;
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
      const titleNorm = c.san.titleEn
        .toLowerCase()
        .replace(/[^a-z0-9$]+/g, "-")
        .slice(0, 48);
      const sig = `${groupKey}|${creditKey}|${durKey}|${warKey}|${limKey || titleNorm}`;
      const list = buckets.get(sig) ?? [];
      list.push(c);
      buckets.set(sig, list);
    }

    const winners: Array<{
      offer: SupplierOfferRecord;
      san: SanitizedOfferView;
      quote: LivePriceQuote;
    }> = [];

    for (const group of buckets.values()) {
      group.sort((a, b) => {
        const stockA =
          a.offer.stock_kind === "finite" ? (a.offer.stock_quantity ?? 0) : 999;
        const stockB =
          b.offer.stock_kind === "finite" ? (b.offer.stock_quantity ?? 0) : 999;
        const lowA = stockA > 0 && stockA < 2 ? 1 : 0;
        const lowB = stockB > 0 && stockB < 2 ? 1 : 0;
        if (lowA !== lowB) return lowA - lowB;
        return a.quote.sellPriceYer - b.quote.sellPriceYer;
      });
      winners.push(group[0]);
    }

    winners.sort((a, b) => {
      const gA = a.san.groupId ?? "";
      const gB = b.san.groupId ?? "";
      if (gA !== gB) return gA.localeCompare(gB);
      if (
        a.san.creditAmount &&
        b.san.creditAmount &&
        a.san.creditAmount !== b.san.creditAmount
      ) {
        return a.san.creditAmount - b.san.creditAmount;
      }
      return a.quote.sellPriceYer - b.quote.sellPriceYer;
    });

    const winnersByGroup = new Map<string, typeof winners>();
    for (const w of winners) {
      const g = w.san.groupId ?? "default";
      const arr = winnersByGroup.get(g) ?? [];
      arr.push(w);
      winnersByGroup.set(g, arr);
    }

    const selected: typeof winners = [];
    const seenRows = new Set<string>();
    const groupQueues = Array.from(winnersByGroup.values());
    let round = 0;
    while (selected.length < productLimit) {
      let addedAny = false;
      for (const q of groupQueues) {
        if (round < q.length && selected.length < productLimit) {
          const item = q[round];
          const rowSig = `${item.san.titleAr}|${item.quote.sellPriceYer}|${item.san.warrantyLabelAr}`;
          if (!seenRows.has(rowSig)) {
            seenRows.add(rowSig);
            selected.push(item);
          }
          addedAny = true;
        }
      }
      if (!addedAny) break;
      round += 1;
    }

    const dealWinner = winners.find((w) => w.san.isDeal);
    if (dealWinner && !selected.includes(dealWinner) && selected.length > 0) {
      selected[selected.length - 1] = dealWinner;
    }

    // Always order offers from lowest to highest price so the most affordable
    // package appears first in both App Details and Checkout switchers.
    selected.sort((a, b) => {
      if (a.offer.is_available !== b.offer.is_available) {
        return a.offer.is_available ? -1 : 1;
      }
      if (a.quote.sellPriceYer !== b.quote.sellPriceYer) {
        return a.quote.sellPriceYer - b.quote.sellPriceYer;
      }
      if (a.quote.sellPriceUsd !== b.quote.sellPriceUsd) {
        return a.quote.sellPriceUsd - b.quote.sellPriceUsd;
      }
      return a.san.titleEn.localeCompare(b.san.titleEn);
    });

    const offerGroupsMap = new Map<
      string,
      {
        id: string;
        label_ar: string;
        label_en: string;
        description_ar?: string | null;
        description_en?: string | null;
      }
    >();

    const packages: LocalApprovedSnapshotFile["products"][number]["packages"] = [];

    for (let idx = 0; idx < selected.length; idx++) {
      const { offer, san, quote } = selected[idx];
      if (san.groupId && san.groupLabelAr && san.groupLabelEn) {
        if (!offerGroupsMap.has(san.groupId)) {
          offerGroupsMap.set(san.groupId, {
            id: san.groupId,
            label_ar: san.groupLabelAr,
            label_en: san.groupLabelEn,
            description_ar: san.groupDescriptionAr,
            description_en: san.groupDescriptionEn,
          });
        }
      }

      const pkgSlug = `${brand.slug}-${san.groupId ?? "plan"}-${idx + 1}-${offer.external_product_id.slice(0, 12)}`
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-");

      packages.push({
        id: `live-${brand.slug}-${idx + 1}`,
        slug: pkgSlug,
        group_id: san.groupId,
        name_ar: san.titleAr,
        name_en: san.titleEn,
        description_ar: san.shortSummaryAr || san.descriptionAr,
        description_en: san.shortSummaryEn || san.descriptionEn,
        duration_value: san.durationValue,
        duration_unit: san.durationUnit,
        account_type: san.accountType,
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
          quote.discountApplied && quote.officialPriceYer > quote.sellPriceYer
            ? String(quote.officialPriceYer)
            : null,
        price_sar: String(quote.sellPriceSar),
        compare_at_price_sar:
          quote.discountApplied && quote.officialPriceSar > quote.sellPriceSar
            ? String(quote.officialPriceSar)
            : null,
        price_usd: quote.sellPriceUsd.toFixed(2),
        compare_at_price_usd:
          quote.discountApplied && quote.officialPriceUsd > quote.sellPriceUsd
            ? quote.officialPriceUsd.toFixed(2)
            : null,
        stock_kind:
          offer.stock_kind === "removed"
            ? "finite"
            : offer.is_available
              ? offer.stock_kind
              : "finite",
        available_quantity: offer.is_available ? offer.stock_quantity : 0,
        available: offer.is_available,
        min_quantity: offer.min_quantity ?? 1,
        max_quantity: offer.max_quantity ?? null,
        featured: idx === 0,
        display_order: idx + 1,
        features_ar: san.technicalHighlightsAr,
        features_en: san.technicalHighlightsEn,
        usage_guide_ar: san.usageGuideAr || null,
        usage_guide_en: san.usageGuideEn || null,
        activation_guide_ar: san.activationGuideAr || null,
        activation_guide_en: san.activationGuideEn || null,
        is_deal: san.isDeal,
        deal_badge_ar: san.dealBadgeAr,
        deal_badge_en: san.dealBadgeEn,
        supplier_code: formatSupplierBrandCode(offer.supplier_account_id),
        bulk_discounts: san.bulkDiscounts
          .filter((b) => b.discountPercent || b.bonusUnits)
          .map((b) => ({
            min_quantity: b.minQuantity,
            percent: b.discountPercent,
            bonus_units: b.bonusUnits,
          })),
      });
    }

    if (packages.length > 0) {
      products.push({
        slug: brand.slug,
        packages,
        offer_groups:
          offerGroupsMap.size >= 2
            ? Array.from(offerGroupsMap.values())
            : undefined,
      });
    }
  }

  return {
    available: products.length > 0,
    snapshot_version: 1,
    published_at: syncedAtIso,
    fx_rates: {
      usd_to_yer: pricing.usdToYer,
      sar_to_yer: pricing.sarToYer,
      usd_to_sar: pricing.usdToSar,
    },
    products,
  };
}

function getOrBuildCurrencyBundle(
  cached: CachedRawSync,
  displayCurrency: StoreDisplayCurrency,
): LiveSyncedCatalogBundle {
  const existing = cached.bundlesByCurrency.get(displayCurrency);
  if (existing) return existing;
  const built = buildLocalApprovedCatalogBundle(cached.snapshot, displayCurrency);
  const bundle: LiveSyncedCatalogBundle = {
    catalog: built.catalog,
    fxRates: built.fxRates,
    currencyMatrix: built.currencyMatrix,
    syncedAt: cached.syncedAtIso,
    suppliersSynced: cached.suppliersSynced,
    totalOffers: cached.totalOffers,
  };
  cached.bundlesByCurrency.set(displayCurrency, bundle);
  return bundle;
}

async function performLiveSupplierSync(options: {
  accounts: Array<{
    account: ReturnType<typeof resolveConfiguredSupplierAccounts>[number]["account"];
    apiKey: string;
  }>;
  pricing: LivePricingConfig;
  timeoutMs: number;
  maxPerProduct: number;
  fetchImpl?: typeof fetch;
}): Promise<CachedRawSync | null> {
  const settled = await Promise.allSettled(
    options.accounts.map(({ account, apiKey }) =>
      fetchLiveSupplierProducts({
        account,
        apiKey,
        timeoutMs: options.timeoutMs,
        fetchImpl: options.fetchImpl,
      }),
    ),
  );

  const allOffers: SupplierOfferRecord[] = [];
  let suppliersSynced = 0;

  for (const result of settled) {
    if (result.status !== "fulfilled" || !result.value.ok) continue;
    suppliersSynced += 1;
    const fetched = result.value;
    for (const raw of fetched.offers) {
      allOffers.push({
        id: `${fetched.accountId}:${raw.externalProductId}`,
        supplier_account_id: fetched.accountId,
        external_product_id: raw.externalProductId,
        name: raw.name,
        description: raw.description,
        category_hint: raw.categoryHint,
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
        raw_payload_json: raw.rawPayloadJson,
        is_excluded: Boolean(raw.isExcluded),
        exclusion_reason: raw.exclusionReason ?? null,
      });
    }
  }

  if (suppliersSynced === 0 || allOffers.length === 0) {
    return null;
  }

  const syncedAtMs = Date.now();
  const syncedAtIso = new Date(syncedAtMs).toISOString();
  const snapshot = buildCuratedSnapshotFromOffers({
    offers: allOffers,
    pricing: options.pricing,
    maxPerProduct: options.maxPerProduct,
    syncedAtIso,
  });
  if (snapshot.products.length === 0) {
    return null;
  }

  return {
    snapshot,
    syncedAtMs,
    syncedAtIso,
    suppliersSynced,
    totalOffers: allOffers.length,
    bundlesByCurrency: new Map(),
  };
}

/**
 * Direct live supplier catalog sync with Stale-While-Revalidate (SWR) + Single-Flight caching.
 * - Syncs all configured suppliers directly in parallel via read-only GET endpoints.
 * - Normalizes, sanitizes, prices (FX + tax + tiered margins), and curates in memory.
 * - Zero dependency on static `approved-catalog.json` files.
 */
export async function getLiveSyncedStoreCatalog(options: {
  env?: Record<string, string | undefined>;
  displayCurrency?: string;
  fetchImpl?: typeof fetch;
  bypassCache?: boolean;
} = {}): Promise<LiveSyncedCatalogBundle | null> {
  const env = options.env ?? process.env;
  const accounts = resolveConfiguredSupplierAccounts(env);
  if (accounts.length === 0) return null;

  const pricing = resolveLivePricingConfig(env);
  const freshTtlMs = FRESH_TTL_MS;
  const staleTtlMs = STALE_TTL_MS;
  const timeoutMs = SUPPLIER_TIMEOUT_MS;
  const maxPerProduct = MAX_OFFERS_PER_PRODUCT;

  const upper = options.displayCurrency?.toUpperCase();
  const displayCurrency: StoreDisplayCurrency =
    upper === "USD" ? "USD" : upper === "SAR" ? "SAR" : "YER";

  const cacheKey = buildCacheKey(accounts, pricing, maxPerProduct);
  const now = Date.now();
  const existing = !options.bypassCache ? syncCache.get(cacheKey) : undefined;

  if (existing) {
    const age = now - existing.syncedAtMs;
    if (age <= freshTtlMs) {
      return getOrBuildCurrencyBundle(existing, displayCurrency);
    }
    if (age <= staleTtlMs) {
      if (!inflightSyncs.has(cacheKey)) {
        const bgPromise = performLiveSupplierSync({
          accounts,
          pricing,
          timeoutMs,
          maxPerProduct,
          fetchImpl: options.fetchImpl,
        })
          .then((fresh) => {
            if (fresh) syncCache.set(cacheKey, fresh);
            return fresh;
          })
          .catch(() => null)
          .finally(() => {
            inflightSyncs.delete(cacheKey);
          });
        inflightSyncs.set(cacheKey, bgPromise);
      }
      return getOrBuildCurrencyBundle(existing, displayCurrency);
    }
  }

  const pending = !options.bypassCache ? inflightSyncs.get(cacheKey) : undefined;
  if (pending) {
    const resolved = await pending;
    if (resolved) return getOrBuildCurrencyBundle(resolved, displayCurrency);
    if (existing) return getOrBuildCurrencyBundle(existing, displayCurrency);
    return null;
  }

  const syncPromise = performLiveSupplierSync({
    accounts,
    pricing,
    timeoutMs,
    maxPerProduct,
    fetchImpl: options.fetchImpl,
  })
    .then((fresh) => {
      if (fresh && !options.bypassCache) {
        syncCache.set(cacheKey, fresh);
      }
      return fresh;
    })
    .finally(() => {
      inflightSyncs.delete(cacheKey);
    });

  if (!options.bypassCache) {
    inflightSyncs.set(cacheKey, syncPromise);
  }

  const fresh = await syncPromise;
  if (fresh) {
    return getOrBuildCurrencyBundle(fresh, displayCurrency);
  }
  if (existing) {
    return getOrBuildCurrencyBundle(existing, displayCurrency);
  }
  return null;
}
