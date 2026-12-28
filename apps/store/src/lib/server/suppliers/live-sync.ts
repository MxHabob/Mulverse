import { createHash } from "node:crypto";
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
  supplierCredentialKey,
} from "./adapters.js";
import { normalizeAndSanitizeOffer } from "./normalizer.js";
import {
  resolveLivePricingConfig,
  tryComputeLiveOfferQuote,
} from "./pricing.js";
import type {
  LivePriceQuote,
  LivePricingConfig,
  SanitizedOfferView,
  SupplierOfferRecord,
} from "./types.js";

export type SupplierSyncHealthEntry = {
  code: string;
  ok: boolean;
  fromCache: boolean;
  lastSuccessAt?: string;
  offerCount: number;
  receivedCount?: number;
  rejectedCount?: number;
  latencyMs: number;
  status: string;
};

export type LiveSyncedCatalogBundle = {
  catalog: Catalog;
  fxRates: StoreDisplayFxRates;
  currencyMatrix: CurrencyPriceMatrix;
  syncedAt?: string;
  suppliersSynced: number;
  suppliersConfigured: number;
  isCompleteSync: boolean;
  totalOffers: number;
  supplierHealth: readonly SupplierSyncHealthEntry[];
};

type CachedSupplierSlot = {
  offers: SupplierOfferRecord[];
  fetchedAtMs: number;
  latencyMs: number;
};

type CachedRawSync = {
  snapshot: LocalApprovedSnapshotFile;
  credentialSlots: string[];
  syncedAtMs: number;
  syncedAtIso: string;
  suppliersSynced: number;
  suppliersConfigured: number;
  isCompleteSync: boolean;
  freshTtlMs: number;
  totalOffers: number;
  supplierHealth: SupplierSyncHealthEntry[];
  bundlesByCurrency: Map<StoreDisplayCurrency, LiveSyncedCatalogBundle>;
};

const FRESH_TTL_MS = 2 * 60_000;
const PARTIAL_FRESH_TTL_MS = 15_000;
const SUPPLIER_RETENTION_MS = 6 * 60 * 60_000;
const SUPPLIER_TIMEOUT_MS = 9_500;
const MAX_OFFERS_PER_PRODUCT = 500;
const MAX_NORMALIZED_CACHE_ENTRIES = 10_000;

const syncCache = new Map<string, CachedRawSync>();
const perSupplierCache = new Map<string, CachedSupplierSlot>();
const inflightSyncs = new Map<string, Promise<CachedRawSync>>();
const normalizedOfferCache = new Map<string, SanitizedOfferView>();
const liveOfferEconomics = new Map<
  string,
  {
    baseCostYer: number;
    landedCostYer: number;
    netProfitYer: number;
    supplierCode: string;
  }
>();

export function getLiveOfferEconomics(
  appSlug: string,
  offerId: string,
):
  | {
      baseCostYer: number;
      landedCostYer: number;
      netProfitYer: number;
      supplierCode: string;
    }
  | undefined {
  return liveOfferEconomics.get(
    `${appSlug.trim().toLowerCase()}::${offerId.trim()}`,
  );
}

// Only render known delivery values. Supplier-provided codes may include internal text.
const DELIVERY_LABELS = new Map<string, { ar: string; en: string }>([
  ["manual", { ar: "تسليم يدوي", en: "Manual delivery" }],
  ["instant", { ar: "تسليم فوري", en: "Instant delivery" }],
  ["stock", { ar: "تسليم من المخزون", en: "Stock delivery" }],
  ["code", { ar: "كود تفعيل", en: "Activation code" }],
  ["instant_code", { ar: "كود فوري", en: "Instant code" }],
  ["license_key", { ar: "مفتاح ترخيص", en: "License key" }],
  ["account", { ar: "حساب جاهز", en: "Ready account" }],
  ["account_upgrade", { ar: "ترقية الحساب", en: "Account upgrade" }],
  ["email_service", { ar: "تفعيل بالبريد", en: "Email activation" }],
  ["activation", { ar: "تفعيل الحساب", en: "Account activation" }],
  ["slot", { ar: "مقعد", en: "Seat" }],
  ["token_topup", { ar: "شحن الرصيد", en: "Balance top-up" }],
]);

function deliveryKey(offer: SupplierOfferRecord): string {
  return offer.delivery_mode?.trim().toLowerCase() || offer.activation_mode;
}

// One identity for grouping and links. Price, stock and the winning supplier
// can change without changing the plan the customer selected.
function buildStablePackageKey(
  brandSlug: string,
  { offer, san }: { offer: SupplierOfferRecord; san: SanitizedOfferView },
): string {
  const identity = JSON.stringify([
    san.groupId,
    san.variantKey,
    san.titleEn.toLowerCase().trim(),
    san.accountType,
    san.activationMode,
    deliveryKey(offer),
    san.creditCurrency,
    san.creditAmount,
    san.durationUnit,
    san.durationValue,
    san.warrantyKind,
    san.warrantyDays,
    san.usageLimitEn?.toLowerCase(),
    offer.min_quantity,
    offer.max_quantity,
  ]);
  const hash = createHash("sha256").update(identity).digest("hex").slice(0, 20);
  return `live-${brandSlug}-${hash}`;
}

function sanitizeBulkDiscountsWithFloor(
  bulkDiscounts: SanitizedOfferView["bulkDiscounts"],
  quote: LivePriceQuote,
): Array<{ min_quantity: number; percent?: number; bonus_units?: number }> {
  if (!bulkDiscounts.length || quote.sellPriceYer <= quote.minFloorYer) {
    return [];
  }
  const maxSafePercent = Math.floor(
    ((quote.sellPriceYer - quote.minFloorYer) / quote.sellPriceYer) * 100,
  );
  const result: Array<{
    min_quantity: number;
    percent?: number;
    bonus_units?: number;
  }> = [];

  for (const b of bulkDiscounts) {
    if (b.discountPercent && b.discountPercent > 0) {
      const safePercent = Math.min(b.discountPercent, maxSafePercent);
      if (safePercent >= 1) {
        result.push({
          min_quantity: b.minQuantity,
          percent: safePercent,
        });
      }
      continue;
    }
    if (b.bonusUnits && b.bonusUnits > 0 && b.minQuantity > 0) {
      const effectiveUnitYer =
        quote.sellPriceYer * (b.minQuantity / (b.minQuantity + b.bonusUnits));
      if (effectiveUnitYer >= quote.minFloorYer) {
        result.push({
          min_quantity: b.minQuantity,
          bonus_units: b.bonusUnits,
        });
      }
    }
  }
  return result;
}

function getMemoizedNormalizedOffer(
  offer: SupplierOfferRecord,
): SanitizedOfferView {
  // Raw supplier metadata can change fulfillment even when price and title stay put.
  const key = createHash("sha256").update(JSON.stringify(offer)).digest("hex");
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
  perSupplierCache.clear();
  inflightSyncs.clear();
  normalizedOfferCache.clear();
  liveOfferEconomics.clear();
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
    accounts: accounts.map((a) =>
      supplierCredentialKey(a.account.id, a.apiKey),
    ),
    pricing,
    maxPerProduct,
  });
}

const SUPPLIER_OBFUSCATED_CODES: Record<string, string> = {
  "acc-canboso-1": "DL",
  "acc-canboso-2": "HP",
  "acc-canboso-3": "CO3",
  "acc-canboso-4": "NL",
  "acc-sajid": "SD",
  "acc-storebat": "ST",
  "acc-scoopy": "SY",
  "acc-pai-world": "PD",
  "acc-prodseller": "PR",
  "acc-aitoolify": "AS",
};

export function publicProviderName(code: string): string {
  const suffix = code.replace(/^mulverse-/i, "").toUpperCase();
  return suffix ? `Mulverse Partner ${suffix}` : "Mulverse Partner";
}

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

  const unresolvedByReason = new Map<string, number>();

  for (const offer of offers) {
    if (offer.is_excluded) continue;
    const san = getMemoizedNormalizedOffer(offer);
    if (san.offerCategory === "excluded") continue;
    if (!san.matchedProductSlug) {
      const reason = offer.supplier_account_id || "unknown";
      unresolvedByReason.set(reason, (unresolvedByReason.get(reason) ?? 0) + 1);
      continue;
    }

    const quote = tryComputeLiveOfferQuote({
      wholesaleCost: Number(offer.wholesale_cost),
      wholesaleCurrency: offer.wholesale_currency,
      pricePer: offer.price_per,
      config: pricing,
    });
    if (!quote || quote.sellPriceYer <= 0) continue;

    // Do this before choosing a winner so an inexpensive but unfulfillable
    // listing cannot hide another supplier's orderable package.
    const canFulfillMinimum =
      offer.is_available &&
      offer.stock_kind !== "removed" &&
      (offer.stock_kind !== "finite" ||
        (offer.stock_quantity ?? 0) >= offer.min_quantity) &&
      (offer.max_quantity == null || offer.max_quantity >= offer.min_quantity);
    const entry = {
      offer: canFulfillMinimum ? offer : { ...offer, is_available: false },
      san,
      quote,
    };
    if (canFulfillMinimum) {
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
    const liveCandidates = byProduct.get(brand.slug) ?? [];
    const oosRawCandidates = outOfStockByProduct.get(brand.slug) ?? [];
    if (liveCandidates.length === 0 && oosRawCandidates.length === 0) continue;

    const productLimit = maxPerProduct;
    type BucketCandidate = {
      offer: SupplierOfferRecord;
      san: SanitizedOfferView;
      quote: LivePriceQuote;
    };

    const liveBuckets = new Map<string, BucketCandidate[]>();
    for (const c of liveCandidates) {
      const sig = buildStablePackageKey(brand.slug, c);
      const list = liveBuckets.get(sig) ?? [];
      list.push(c);
      liveBuckets.set(sig, list);
    }

    const oosBuckets = new Map<string, BucketCandidate[]>();
    for (const c of oosRawCandidates) {
      const sig = buildStablePackageKey(brand.slug, c);
      if (liveBuckets.has(sig)) continue;
      const list = oosBuckets.get(sig) ?? [];
      list.push(c);
      oosBuckets.set(sig, list);
    }

    const resolveGroupWinners = (
      buckets: Map<string, BucketCandidate[]>,
    ): BucketCandidate[] => {
      const list: BucketCandidate[] = [];
      for (const group of buckets.values()) {
        group.sort((a, b) => {
          const stockA =
            a.offer.stock_kind === "finite"
              ? (a.offer.stock_quantity ?? 0)
              : 999;
          const stockB =
            b.offer.stock_kind === "finite"
              ? (b.offer.stock_quantity ?? 0)
              : 999;
          const lowA = stockA > 0 && stockA < 2 ? 1 : 0;
          const lowB = stockB > 0 && stockB < 2 ? 1 : 0;
          if (lowA !== lowB) return lowA - lowB;
          return (
            a.quote.sellPriceYer - b.quote.sellPriceYer ||
            a.offer.id.localeCompare(b.offer.id)
          );
        });
        list.push(group[0]);
      }
      list.sort((a, b) => {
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
      return list;
    };

    const liveWinners = resolveGroupWinners(liveBuckets);
    const oosWinners = resolveGroupWinners(oosBuckets);

    const winnersByGroup = new Map<string, BucketCandidate[]>();
    for (const w of liveWinners) {
      const g = w.san.groupId ?? "default";
      const arr = winnersByGroup.get(g) ?? [];
      arr.push(w);
      winnersByGroup.set(g, arr);
    }

    const selected: BucketCandidate[] = [];
    const seenRows = new Set<string>();
    const groupQueues = Array.from(winnersByGroup.values());
    let round = 0;
    while (selected.length < productLimit) {
      let addedAny = false;
      for (const q of groupQueues) {
        if (round < q.length && selected.length < productLimit) {
          const item = q[round];
          if (!seenRows.has(item.offer.id)) {
            seenRows.add(item.offer.id);
            selected.push(item);
          }
          addedAny = true;
        }
      }
      if (!addedAny) break;
      round += 1;
    }

    const dealWinner = liveWinners.find((w) => w.san.isDeal);
    if (dealWinner && !selected.includes(dealWinner)) {
      if (selected.length < productLimit) {
        selected.push(dealWinner);
      } else if (selected.length > 0) {
        selected[selected.length - 1] = dealWinner;
      }
    }

    // Preserve distinct out-of-stock offers after all active in-stock plans
    for (const item of oosWinners) {
      if (selected.length >= productLimit) break;
      if (!seenRows.has(item.offer.id)) {
        seenRows.add(item.offer.id);
        selected.push(item);
      }
    }

    // Always order offers: available first, paid plans before free trials, lowest price to highest, then out-of-stock.
    selected.sort((a, b) => {
      if (a.offer.is_available !== b.offer.is_available) {
        return a.offer.is_available ? -1 : 1;
      }
      if (Boolean(a.san.isFreeTrial) !== Boolean(b.san.isFreeTrial)) {
        return a.san.isFreeTrial ? 1 : -1;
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

    const packages: LocalApprovedSnapshotFile["products"][number]["packages"] =
      [];
    const plansByTitle = new Map<string, BucketCandidate[]>();
    for (const item of selected) {
      const group = plansByTitle.get(item.san.titleEn) ?? [];
      group.push(item);
      plansByTitle.set(item.san.titleEn, group);
    }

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

      const pkgId = buildStablePackageKey(brand.slug, selected[idx]);
      const sameTitle = plansByTitle.get(san.titleEn) ?? [];
      const nameAr = [san.titleAr];
      const nameEn = [san.titleEn];
      if (
        sameTitle.some(
          (item) => item.san.warrantyLabelEn !== san.warrantyLabelEn,
        )
      ) {
        nameAr.push(san.warrantyLabelAr);
        nameEn.push(san.warrantyLabelEn);
      }
      if (
        sameTitle.some((item) => deliveryKey(item.offer) !== deliveryKey(offer))
      ) {
        const delivery = DELIVERY_LABELS.get(deliveryKey(offer));
        if (delivery) {
          nameAr.push(delivery.ar);
          nameEn.push(delivery.en);
        }
      }
      if (
        sameTitle.some((item) => item.offer.min_quantity !== offer.min_quantity)
      ) {
        nameAr.push(`الحد الأدنى ${offer.min_quantity}`);
        nameEn.push(`Minimum ${offer.min_quantity}`);
      }
      if (
        offer.max_quantity != null &&
        sameTitle.some((item) => item.offer.max_quantity !== offer.max_quantity)
      ) {
        nameAr.push(`الحد الأقصى ${offer.max_quantity}`);
        nameEn.push(`Maximum ${offer.max_quantity}`);
      }
      const supplierCode = formatSupplierBrandCode(offer.supplier_account_id);
      liveOfferEconomics.set(`${brand.slug.toLowerCase()}::${pkgId}`, {
        baseCostYer: quote.baseCostYer,
        landedCostYer: quote.landedCostYer,
        netProfitYer: quote.netProfitYer,
        supplierCode,
      });

      packages.push({
        id: pkgId,
        slug: pkgId,
        group_id: san.groupId,
        name_ar: nameAr.join(" — "),
        name_en: nameEn.join(" — "),
        description_ar: san.shortSummaryAr || san.descriptionAr,
        description_en: san.shortSummaryEn || san.descriptionEn,
        duration_value: san.durationValue,
        duration_unit: san.durationUnit,
        account_type: san.accountType,
        account_type_ar: san.accountTypeAr,
        warranty_kind:
          san.warrantyKind === "replacement" ? "limited" : san.warrantyKind,
        warranty_days: san.warrantyDays,
        warranty_label_ar: san.warrantyLabelAr,
        warranty_label_en: san.warrantyLabelEn,
        credit_amount:
          san.creditAmount !== null && !san.creditPeriod
            ? String(san.creditAmount)
            : null,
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
        supplier_code: supplierCode,
        is_free_trial: Boolean(san.isFreeTrial),
        offer_kind: san.isFreeTrial
          ? "trial"
          : san.activationMode === "token_topup"
            ? "topup"
            : san.activationMode === "instant_code" ||
                san.activationMode === "license_key"
              ? "code"
              : san.isApiProduct
                ? "api_credit"
                : san.activationMode === "manual"
                  ? "manual"
                  : "subscription",
        provider_name: offer.provider_name ?? null,
        content_source: san.contentSource ?? "generated",
        bulk_discounts: sanitizeBulkDiscountsWithFloor(
          san.bulkDiscounts,
          quote,
        ),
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

  if (unresolvedByReason.size > 0) {
    const summary = Array.from(unresolvedByReason.entries())
      .map(([account, count]) => `${account}=${count}`)
      .join(", ");
    console.warn(
      `[suppliers] skipped ${Array.from(unresolvedByReason.values()).reduce((a, b) => a + b, 0)} unmatched offer(s): ${summary}`,
    );
  }

  return {
    available: products.length > 0,
    snapshot_version: 1,
    published_at: syncedAtIso,
    fx_rates: {
      usd_to_yer: pricing.displayUsdToYer,
      sar_to_yer: pricing.sarToYer,
      usd_to_sar: Number(
        (pricing.displayUsdToYer / pricing.sarToYer).toFixed(2),
      ),
    },
    products,
  };
}

function sanitizeHealthStatus(error: string | undefined): string {
  if (!error) return "error";
  const httpMatch = error.match(/HTTP\s+(\d{3})/i);
  if (httpMatch) return `http_${httpMatch[1]}`;
  if (/timeout|abort/i.test(error)) return "timeout";
  if (/invalid supplier catalog/i.test(error)) return "invalid_payload";
  if (/circuit open/i.test(error)) return "cooldown";
  return "network_error";
}

function getOrBuildCurrencyBundle(
  cached: CachedRawSync,
  displayCurrency: StoreDisplayCurrency,
): LiveSyncedCatalogBundle {
  const existing = cached.bundlesByCurrency.get(displayCurrency);
  if (existing) return existing;
  const built = buildLocalApprovedCatalogBundle(
    cached.snapshot,
    displayCurrency,
    { includeUnpricedBrands: cached.snapshot.products.length > 0 },
  );
  const bundle: LiveSyncedCatalogBundle = {
    catalog: built.catalog,
    fxRates: built.fxRates,
    currencyMatrix: built.currencyMatrix,
    syncedAt:
      cached.suppliersSynced > 0
        ? cached.syncedAtIso
        : cached.supplierHealth.find((entry) => entry.lastSuccessAt)
            ?.lastSuccessAt,
    suppliersSynced: cached.suppliersSynced,
    suppliersConfigured: cached.suppliersConfigured,
    isCompleteSync: cached.isCompleteSync,
    totalOffers: cached.totalOffers,
    supplierHealth: cached.supplierHealth,
  };
  cached.bundlesByCurrency.set(displayCurrency, bundle);
  return bundle;
}

async function performLiveSupplierSync(options: {
  accounts: Array<{
    account: ReturnType<
      typeof resolveConfiguredSupplierAccounts
    >[number]["account"];
    apiKey: string;
  }>;
  pricing: LivePricingConfig;
  timeoutMs: number;
  maxPerProduct: number;
  fetchImpl?: typeof fetch;
}): Promise<CachedRawSync> {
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

  const now = Date.now();
  const allOffers: SupplierOfferRecord[] = [];
  const supplierHealth: SupplierSyncHealthEntry[] = [];
  let suppliersSynced = 0;
  let expiresAtMs = Number.POSITIVE_INFINITY;

  for (let i = 0; i < options.accounts.length; i++) {
    const { account, apiKey } = options.accounts[i];
    const slotKey = supplierCredentialKey(account.id, apiKey);
    const code = formatSupplierBrandCode(account.id);
    const result = settled[i];

    if (result.status === "fulfilled" && result.value.ok) {
      const fetched = result.value;
      const mappedOffers: SupplierOfferRecord[] = fetched.offers.map((raw) => ({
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
        provider_name: publicProviderName(code),
      }));

      if (mappedOffers.length > 0) {
        perSupplierCache.set(slotKey, {
          offers: mappedOffers,
          fetchedAtMs: now,
          latencyMs: fetched.latencyMs,
        });
      } else {
        // An explicit empty list revokes every previous offer in this slot.
        perSupplierCache.delete(slotKey);
      }

      const receivedCount = fetched.receivedCount ?? mappedOffers.length;
      const rejectedCount = receivedCount - mappedOffers.length;
      if (!rejectedCount) suppliersSynced += 1;
      allOffers.push(...mappedOffers);
      supplierHealth.push({
        code,
        ok: rejectedCount === 0,
        fromCache: false,
        lastSuccessAt: new Date(now).toISOString(),
        receivedCount,
        rejectedCount,
        offerCount: mappedOffers.length,
        latencyMs: fetched.latencyMs,
        status: rejectedCount
          ? "partial_payload"
          : mappedOffers.length
            ? "ok"
            : "empty",
      });
      continue;
    }

    // Only retain display data during a transient outage. Authorization failures revoke the slot.
    const errText =
      result.status === "fulfilled"
        ? result.value.error
        : result.reason instanceof Error
          ? result.reason.message
          : "Network error";
    const status = sanitizeHealthStatus(errText);
    const receivedCount =
      result.status === "fulfilled" ? result.value.receivedCount : undefined;
    const retained = perSupplierCache.get(slotKey);
    const transient =
      /^(timeout|network_error|cooldown|http_408|http_429|http_5\d\d)$/.test(
        status,
      );
    if (
      transient &&
      retained &&
      now - retained.fetchedAtMs < SUPPLIER_RETENTION_MS
    ) {
      expiresAtMs = Math.min(
        expiresAtMs,
        retained.fetchedAtMs + SUPPLIER_RETENTION_MS,
      );
      allOffers.push(
        ...retained.offers.map((offer) => ({
          ...offer,
          is_available: false,
          stock_quantity: 0,
        })),
      );
      supplierHealth.push({
        code,
        ok: false,
        fromCache: true,
        lastSuccessAt: new Date(retained.fetchedAtMs).toISOString(),
        offerCount: retained.offers.length,
        latencyMs: result.status === "fulfilled" ? result.value.latencyMs : 0,
        status: `cached_after_${status}`,
      });
    } else {
      perSupplierCache.delete(slotKey);
      supplierHealth.push({
        code,
        ok: false,
        fromCache: false,
        offerCount: 0,
        receivedCount,
        rejectedCount: receivedCount,
        latencyMs: result.status === "fulfilled" ? result.value.latencyMs : 0,
        status,
      });
    }
  }

  const suppliersConfigured = options.accounts.length;
  const isCompleteSync =
    suppliersSynced === suppliersConfigured &&
    supplierHealth.every((entry) => entry.offerCount > 0);
  const freshTtlMs = Math.min(
    isCompleteSync ? FRESH_TTL_MS : PARTIAL_FRESH_TTL_MS,
    expiresAtMs - now,
  );

  const syncedAtMs = Date.now();
  const syncedAtIso = new Date(syncedAtMs).toISOString();
  const snapshot = buildCuratedSnapshotFromOffers({
    offers: allOffers,
    pricing: options.pricing,
    maxPerProduct: options.maxPerProduct,
    syncedAtIso,
  });

  return {
    snapshot,
    credentialSlots: options.accounts.map(({ account, apiKey }) =>
      supplierCredentialKey(account.id, apiKey),
    ),
    syncedAtMs,
    syncedAtIso,
    suppliersSynced,
    suppliersConfigured,
    isCompleteSync,
    freshTtlMs,
    totalOffers: allOffers.length,
    supplierHealth,
    bundlesByCurrency: new Map(),
  };
}

/**
 * Direct live supplier catalog sync with Per-Supplier Last-Known-Good Retention + Single-Flight caching.
 * - Syncs all configured suppliers in parallel via read-only GET endpoints with automatic retry.
 * - Retains each supplier's last-known-good offers independently so transient failures never drop suppliers.
 * - Never spawns unawaited background promises that get frozen/aborted by Vercel Serverless lambdas.
 * - Uses a short recovery TTL on partial cold-start syncs so degraded snapshots self-heal within seconds.
 */
export async function getLiveSyncedStoreCatalog(
  options: {
    env?: Record<string, string | undefined>;
    displayCurrency?: string;
    fetchImpl?: typeof fetch;
    bypassCache?: boolean;
  } = {},
): Promise<LiveSyncedCatalogBundle | null> {
  const env = options.env ?? process.env;
  const accounts = resolveConfiguredSupplierAccounts(env);
  if (accounts.length === 0) return null;

  const pricing = resolveLivePricingConfig(env);
  const timeoutMs = SUPPLIER_TIMEOUT_MS;
  const maxPerProduct = MAX_OFFERS_PER_PRODUCT;

  const upper = options.displayCurrency?.toUpperCase();
  const displayCurrency: StoreDisplayCurrency =
    upper === "USD" ? "USD" : upper === "SAR" ? "SAR" : "YER";

  const cacheKey = buildCacheKey(accounts, pricing, maxPerProduct);
  const now = Date.now();
  const pending = inflightSyncs.get(cacheKey);
  if (pending) {
    return getOrBuildCurrencyBundle(await pending, displayCurrency);
  }
  const existing = !options.bypassCache ? syncCache.get(cacheKey) : undefined;

  if (existing) {
    const age = now - existing.syncedAtMs;
    if (age < existing.freshTtlMs) {
      return getOrBuildCurrencyBundle(existing, displayCurrency);
    }
  }

  const syncPromise = performLiveSupplierSync({
    accounts,
    pricing,
    timeoutMs,
    maxPerProduct,
    fetchImpl: options.fetchImpl,
  })
    .then((fresh) => {
      // A forced refresh skips the old value, but publishes its result to all readers.
      if (inflightSyncs.get(cacheKey) === syncPromise) {
        // Other pricing configurations or account combinations can share a supplier.
        // Never serve a bundle assembled before a withdrawal or stock change.
        for (const [key, cached] of syncCache) {
          if (
            cached.credentialSlots.some((slot) =>
              fresh.credentialSlots.includes(slot),
            ) ||
            cached.syncedAtMs + cached.freshTtlMs <= Date.now()
          ) {
            syncCache.delete(key);
          }
        }
        syncCache.set(cacheKey, fresh);
      }
      return fresh;
    })
    .finally(() => {
      if (inflightSyncs.get(cacheKey) === syncPromise)
        inflightSyncs.delete(cacheKey);
    });

  inflightSyncs.set(cacheKey, syncPromise);
  return getOrBuildCurrencyBundle(await syncPromise, displayCurrency);
}
