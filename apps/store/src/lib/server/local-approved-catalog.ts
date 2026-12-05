import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import bundledApprovedSnapshot from "./data/approved-catalog.json";
import type {
  App,
  Attribute,
  BulkDiscount,
  Catalog,
  OfferBadgeKind,
  OfferGroup,
  Subscription,
  Warranty,
} from "@mulverse/catalog";
import { brandAssets, brandCategories } from "@mulverse/catalog/brands";
import { STORE_DISPLAY_FX_DEFAULTS } from "#lib/config/pricing-config.js";
import {
  type CurrencyPriceMatrix,
  type CurrencyPricePair,
  resolveOfferMatrixKey,
  roundDisplayCurrencyAmount,
  type StoreDisplayCurrency,
  type StoreDisplayFxRates,
} from "#lib/currency-helpers.js";

type LocalApprovedPackage = {
  id: string;
  slug: string;
  group_id?: string | null;
  name_ar: string;
  name_en: string;
  description_ar?: string | null;
  description_en?: string | null;
  duration_value?: number | null;
  duration_unit?: "hour" | "day" | "month" | "year" | null;
  account_type?: string | null;
  warranty_kind?: string;
  warranty_days?: number | null;
  warranty_label_ar?: string | null;
  warranty_label_en?: string | null;
  credit_amount?: string | null;
  credit_currency?: string | null;
  price_amount: string;
  price_currency: string;
  compare_at_price?: string | null;
  price_sar?: string | null;
  compare_at_price_sar?: string | null;
  price_usd?: string | null;
  compare_at_price_usd?: string | null;
  stock_kind?: "finite" | "on_demand" | "unlimited" | null;
  available_quantity?: number | null;
  available: boolean;
  min_quantity?: number;
  max_quantity?: number | null;
  featured?: boolean;
  display_order: number;
  features_ar?: string[];
  features_en?: string[];
  usage_guide_ar?: string | null;
  usage_guide_en?: string | null;
  activation_guide_ar?: string | null;
  activation_guide_en?: string | null;
  is_deal?: boolean;
  deal_badge_ar?: string | null;
  deal_badge_en?: string | null;
  bulk_discounts?: Array<{ min_quantity: number; percent?: number; bonus_units?: number }>;
};

type LocalApprovedOfferGroup = {
  id: string;
  label_ar: string;
  label_en: string;
  description_ar?: string | null;
  description_en?: string | null;
};

type LocalApprovedProduct = {
  slug: string;
  packages: LocalApprovedPackage[];
  offer_groups?: LocalApprovedOfferGroup[];
};

export type LocalApprovedSnapshotFile = {
  available: boolean;
  snapshot_version?: number | null;
  published_at?: string | null;
  fx_rates?: {
    usd_to_yer?: number;
    sar_to_yer?: number;
    usd_to_sar?: number;
  };
  products: LocalApprovedProduct[];
};

export type { StoreDisplayCurrency };

const DEFAULT_LOCAL_SNAPSHOT_CANDIDATES = [
  resolve(process.cwd(), "../mulverse-commerce/.local-commerce-data/approved-catalog.json"),
  resolve(process.cwd(), "apps/mulverse-commerce/.local-commerce-data/approved-catalog.json"),
];

export function resolveLocalApprovedSnapshotPath(
  env: Record<string, string | undefined> = process.env,
): string | null {
  const explicit = env.MULVERSE_LOCAL_APPROVED_CATALOG_PATH?.trim();
  if (explicit) return existsSync(explicit) ? explicit : null;
  for (const candidate of DEFAULT_LOCAL_SNAPSHOT_CANDIDATES) {
    if (existsSync(candidate)) return candidate;
  }
  return null;
}

function mapLocalWarranty(pkg: LocalApprovedPackage): Warranty | undefined {
  const kind = pkg.warranty_kind === "full" ? "full" : pkg.warranty_kind === "limited" ? "limited" : "none";
  if (kind === "none" && !pkg.warranty_label_ar && !pkg.warranty_label_en) return undefined;
  return {
    kind,
    duration: pkg.warranty_days && pkg.warranty_days > 0 ? { value: pkg.warranty_days, unit: "day" } : undefined,
    label:
      pkg.warranty_label_ar || pkg.warranty_label_en
        ? {
            ar: pkg.warranty_label_ar || pkg.warranty_label_en || "",
            en: pkg.warranty_label_en || pkg.warranty_label_ar || "",
          }
        : undefined,
  };
}

function resolveSnapshotFxRates(
  fxRates?: LocalApprovedSnapshotFile["fx_rates"],
): StoreDisplayFxRates {
  return {
    usdToYer:
      fxRates?.usd_to_yer && fxRates.usd_to_yer > 0
        ? fxRates.usd_to_yer
        : STORE_DISPLAY_FX_DEFAULTS.usdToYer,
    sarToYer:
      fxRates?.sar_to_yer && fxRates.sar_to_yer > 0
        ? fxRates.sar_to_yer
        : STORE_DISPLAY_FX_DEFAULTS.sarToYer,
    usdToSar:
      fxRates?.usd_to_sar && fxRates.usd_to_sar > 0
        ? fxRates.usd_to_sar
        : STORE_DISPLAY_FX_DEFAULTS.usdToSar,
  };
}

function computePackageCurrencyMap(
  pkg: LocalApprovedPackage,
  fxRates?: LocalApprovedSnapshotFile["fx_rates"],
): Partial<Record<StoreDisplayCurrency, CurrencyPricePair>> | null {
  const fx = resolveSnapshotFxRates(fxRates);
  const baseYer = Number(pkg.price_amount);
  const compareYer = pkg.compare_at_price ? Number(pkg.compare_at_price) : NaN;
  if (!Number.isFinite(baseYer) || baseYer <= 0) return null;

  const explicitSar = pkg.price_sar ? Number(pkg.price_sar) : NaN;
  const sarAmount =
    Number.isFinite(explicitSar) && explicitSar > 0
      ? explicitSar
      : roundDisplayCurrencyAmount(baseYer / fx.sarToYer, "SAR");
  const explicitCmpSar = pkg.compare_at_price_sar
    ? Number(pkg.compare_at_price_sar)
    : NaN;
  const sarCompare =
    Number.isFinite(explicitCmpSar) && explicitCmpSar > sarAmount
      ? explicitCmpSar
      : Number.isFinite(compareYer) && compareYer > baseYer
        ? roundDisplayCurrencyAmount(compareYer / fx.sarToYer, "SAR")
        : undefined;

  const explicitUsd = pkg.price_usd ? Number(pkg.price_usd) : NaN;
  const usdAmount =
    Number.isFinite(explicitUsd) && explicitUsd > 0
      ? explicitUsd
      : roundDisplayCurrencyAmount(baseYer / fx.usdToYer, "USD");
  const explicitCmpUsd = pkg.compare_at_price_usd
    ? Number(pkg.compare_at_price_usd)
    : NaN;
  const usdCompare =
    Number.isFinite(explicitCmpUsd) && explicitCmpUsd > usdAmount
      ? explicitCmpUsd
      : Number.isFinite(compareYer) && compareYer > baseYer
        ? roundDisplayCurrencyAmount(compareYer / fx.usdToYer, "USD")
        : undefined;

  return {
    YER: {
      price: baseYer,
      compareAtPrice:
        Number.isFinite(compareYer) && compareYer > baseYer
          ? compareYer
          : undefined,
    },
    SAR: {
      price: sarAmount,
      compareAtPrice:
        sarCompare !== undefined && sarCompare > sarAmount
          ? sarCompare
          : undefined,
    },
    USD: {
      price: usdAmount,
      compareAtPrice:
        usdCompare !== undefined && usdCompare > usdAmount
          ? usdCompare
          : undefined,
    },
  };
}

const ACCOUNT_TYPE_LABELS: Record<string, { ar: string; en: string }> = {
  "Personal Account Upgrade": {
    ar: "ترقية على حسابك الشخصي",
    en: "Personal Account Upgrade",
  },
  "Private Account": {
    ar: "حساب خاص جاهز",
    en: "Private Account",
  },
  "Instant Activation Code": {
    ar: "كود تفعيل فوري",
    en: "Instant Activation Code",
  },
  "Shared Profile / Seat": {
    ar: "مقعد ضمن حساب مشترك",
    en: "Shared Profile / Seat",
  },
  "API Credit Code": {
    ar: "كود رصيد API",
    en: "API Credit Code",
  },
  "Developer API Key": {
    ar: "مفتاح API للمطورين",
    en: "Developer API Key",
  },
  "Admin & Family Account": {
    ar: "حساب Admin عائلي (إدارة الأعضاء)",
    en: "Admin & Family Account",
  },
  "Cursor Pool (Extension)": {
    ar: "تفعيل عبر إضافة Cursor (Pool)",
    en: "Cursor Pool (Extension)",
  },
};

function mapLocalPackageToSubscription(
  pkg: LocalApprovedPackage,
  displayCurrency: StoreDisplayCurrency,
  fxRates?: LocalApprovedSnapshotFile["fx_rates"],
): Subscription | null {
  const pairs = computePackageCurrencyMap(pkg, fxRates);
  const selectedPair = pairs?.[displayCurrency];
  if (!selectedPair || !Number.isFinite(selectedPair.price) || selectedPair.price <= 0) {
    return null;
  }
  const currency =
    displayCurrency === "YER"
      ? (pkg.price_currency || "YER").toUpperCase()
      : displayCurrency;
  const amount = selectedPair.price;
  const compareAtPrice =
    selectedPair.compareAtPrice !== undefined &&
    selectedPair.compareAtPrice > amount
      ? { amount: selectedPair.compareAtPrice, currency }
      : undefined;

  const stock: Subscription["stock"] = !pkg.available
    ? { kind: "out-of-stock" }
    : pkg.stock_kind === "unlimited"
      ? { kind: "unlimited" }
      : pkg.stock_kind === "finite" && typeof pkg.available_quantity === "number"
        ? pkg.available_quantity > 0
          ? { kind: "limited", quantity: pkg.available_quantity, lowStockThreshold: 5 }
          : { kind: "out-of-stock" }
        : { kind: "available" };

  const bulkDiscounts: BulkDiscount[] = [];
  for (const b of pkg.bulk_discounts ?? []) {
    if (b.min_quantity < 2) continue;
    if (b.percent && b.percent > 0) {
      bulkDiscounts.push({ minQuantity: b.min_quantity, type: "percent", value: b.percent });
    } else if (b.bonus_units && b.bonus_units > 0) {
      bulkDiscounts.push({ minQuantity: b.min_quantity, type: "bonus-units", value: b.bonus_units });
    }
  }

  const features =
    pkg.features_ar && pkg.features_ar.length > 0
      ? pkg.features_ar.map((ar, idx) => ({
          ar,
          en: pkg.features_en?.[idx] ?? ar,
        }))
      : undefined;

  const creditAmt = pkg.credit_amount ? Number(pkg.credit_amount) : NaN;
  const badges: OfferBadgeKind[] = [];
  if (pkg.is_deal) badges.push("new");
  else if (compareAtPrice) badges.push("popular");

  const attributes: Attribute[] = [];
  if (pkg.account_type?.trim()) {
    const rawType = pkg.account_type.trim();
    const mapped = ACCOUNT_TYPE_LABELS[rawType] ?? { ar: rawType, en: rawType };
    attributes.push({
      id: "account-type",
      label: { ar: "نوع الحساب / التفعيل", en: "Account Type" },
      value: mapped,
    });
  }
  if (pkg.is_deal) {
    attributes.push({
      id: "deal",
      label: { ar: "عرض خاص", en: "Special Deal" },
      value: {
        ar: pkg.deal_badge_ar || "عرض مؤقت",
        en: pkg.deal_badge_en || "Limited Offer",
      },
    });
  }

  return {
    id: pkg.slug,
    groupId: pkg.group_id ?? undefined,
    name: { ar: pkg.name_ar, en: pkg.name_en },
    description:
      pkg.description_ar || pkg.description_en
        ? {
            ar: pkg.description_ar || pkg.description_en || "",
            en: pkg.description_en || pkg.description_ar || "",
          }
        : undefined,
    duration:
      pkg.duration_value && pkg.duration_value > 0 && pkg.duration_unit
        ? { value: pkg.duration_value, unit: pkg.duration_unit }
        : undefined,
    price: { amount, currency },
    compareAtPrice,
    creditValue:
      Number.isFinite(creditAmt) && creditAmt > 0 && pkg.credit_currency?.toUpperCase() === "USD"
        ? { amount: creditAmt, currency: "USD" }
        : undefined,
    warranty: mapLocalWarranty(pkg),
    stock,
    quantity: {
      min: Math.max(1, pkg.min_quantity ?? 1),
      max: pkg.max_quantity ?? undefined,
    },
    bulkDiscounts: bulkDiscounts.length > 0 ? bulkDiscounts : undefined,
    features,
    details:
      pkg.usage_guide_ar || pkg.usage_guide_en
        ? {
            format: "markdown",
            content: {
              ar: pkg.usage_guide_ar || pkg.usage_guide_en || "",
              en: pkg.usage_guide_en || pkg.usage_guide_ar || "",
            },
          }
        : undefined,
    fulfillment:
      pkg.activation_guide_ar || pkg.activation_guide_en
        ? {
            activation: {
              ar: pkg.activation_guide_ar || pkg.activation_guide_en || "",
              en: pkg.activation_guide_en || pkg.activation_guide_ar || "",
            },
          }
        : undefined,
    attributes: attributes.length > 0 ? attributes : undefined,
    badges: badges.length > 0 ? badges : undefined,
    status: pkg.available ? "active" : "unavailable",
    featured: Boolean(pkg.featured),
    dataOrigin: "confirmed",
    order: pkg.display_order,
  };
}

/**
 * Overlays manually approved packages from the Local Commerce Dashboard (`approved-catalog.json`)
 * onto the verified 102-brand `@mulverse/catalog` registry so local preview shows real YER/USD
 * pricing, crossed-out tiered official retail prices (35%/25%), 10% launch prices, group tabs,
 * live supplier deals, warranties, and stock.
 */
export function buildLocalApprovedCatalogBundle(
  snapshot: LocalApprovedSnapshotFile,
  displayCurrency: StoreDisplayCurrency = "YER",
  options: { includeUnpricedBrands?: boolean } = {},
): {
  catalog: Catalog;
  fxRates: StoreDisplayFxRates;
  currencyMatrix: CurrencyPriceMatrix;
} {
  const packagesBySlug = new Map<string, Subscription[]>();
  const rawPackagesBySlug = new Map<
    string,
    Map<string, Partial<Record<StoreDisplayCurrency, CurrencyPricePair>>>
  >();
  const groupsBySlug = new Map<string, OfferGroup[]>();
  for (const prod of snapshot.products ?? []) {
    const subs: Subscription[] = [];
    const pkgPairMap = new Map<
      string,
      Partial<Record<StoreDisplayCurrency, CurrencyPricePair>>
    >();
    for (const p of prod.packages ?? []) {
      const sub = mapLocalPackageToSubscription(p, displayCurrency, snapshot.fx_rates);
      if (!sub) continue;
      subs.push(sub);
      const pairs = computePackageCurrencyMap(p, snapshot.fx_rates);
      if (pairs) {
        pkgPairMap.set(sub.id, pairs);
      }
    }
    subs.sort((a, b) => a.order - b.order);
    if (subs.length > 0) {
      packagesBySlug.set(prod.slug, subs);
      rawPackagesBySlug.set(prod.slug, pkgPairMap);
    }
    if (prod.offer_groups && prod.offer_groups.length >= 2) {
      groupsBySlug.set(
        prod.slug,
        prod.offer_groups.map((g, idx) => ({
          id: g.id,
          label: { ar: g.label_ar, en: g.label_en },
          description:
            g.description_ar || g.description_en
              ? { ar: g.description_ar || g.description_en || "", en: g.description_en || g.description_ar || "" }
              : undefined,
          order: idx + 1,
        })),
      );
    }
  }

  const allApps: App[] = brandAssets.map((brand) => ({
    ...brand,
    assets: { logoSvg: brand.logoSvg },
    offerGroups: groupsBySlug.get(brand.slug),
    subscriptions: packagesBySlug.get(brand.slug) ?? [],
  }));

  const apps = options.includeUnpricedBrands
    ? allApps
    : allApps.filter((app) => app.subscriptions.length > 0);
  const currencyMatrix: CurrencyPriceMatrix = {};
  for (const app of apps) {
    const pkgPairMap = rawPackagesBySlug.get(app.slug);
    if (!pkgPairMap) continue;
    for (const sub of app.subscriptions) {
      const pairs = pkgPairMap.get(sub.id);
      if (pairs) {
        currencyMatrix[resolveOfferMatrixKey(app.id, sub.id)] = pairs;
      }
    }
  }

  const activeCatIds = new Set(apps.map((app) => app.categoryId));
  const categories = options.includeUnpricedBrands
    ? brandCategories
    : brandCategories.filter((c) => activeCatIds.has(c.id));

  return {
    catalog: {
      categories,
      apps,
      isDemo: false,
    },
    fxRates: resolveSnapshotFxRates(snapshot.fx_rates),
    currencyMatrix,
  };
}

export function buildCatalogWithLocalApprovedOverlay(
  snapshot: LocalApprovedSnapshotFile,
  displayCurrency: StoreDisplayCurrency = "YER",
  options: { includeUnpricedBrands?: boolean } = {},
): Catalog {
  return buildLocalApprovedCatalogBundle(snapshot, displayCurrency, options).catalog;
}

export function loadLocalApprovedStoreCatalog(options: {
  env?: Record<string, string | undefined>;
  displayCurrency?: string;
} = {}): {
  catalog: Catalog;
  snapshotVersion: number | null;
  fxRates: StoreDisplayFxRates;
  currencyMatrix: CurrencyPriceMatrix;
} | null {
  try {
    const explicitPath = options.env?.MULVERSE_LOCAL_APPROVED_CATALOG_PATH?.trim();
    let raw: LocalApprovedSnapshotFile | null = null;
    if (explicitPath) {
      if (!existsSync(explicitPath)) return null;
      raw = JSON.parse(readFileSync(explicitPath, "utf-8")) as LocalApprovedSnapshotFile;
    } else {
      const diskPath = resolveLocalApprovedSnapshotPath(options.env);
      raw = diskPath
        ? (JSON.parse(readFileSync(diskPath, "utf-8")) as LocalApprovedSnapshotFile)
        : (bundledApprovedSnapshot as unknown as LocalApprovedSnapshotFile);
    }
    if (!raw || !Array.isArray(raw.products) || raw.products.length === 0) return null;
    const upper = options.displayCurrency?.toUpperCase();
    const cur: StoreDisplayCurrency =
      upper === "USD" ? "USD" : upper === "SAR" ? "SAR" : "YER";
    const bundle = buildLocalApprovedCatalogBundle(raw, cur);
    return {
      catalog: bundle.catalog,
      snapshotVersion: raw.snapshot_version ?? 1,
      fxRates: bundle.fxRates,
      currencyMatrix: bundle.currencyMatrix,
    };
  } catch {
    return null;
  }
}
