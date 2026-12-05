import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import type {
  App,
  BulkDiscount,
  Catalog,
  Subscription,
  Warranty,
} from "@mulverse/catalog";
import { brandAssets, brandCategories } from "@mulverse/catalog/brands";

type LocalApprovedPackage = {
  id: string;
  slug: string;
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
  bulk_discounts?: Array<{ min_quantity: number; percent?: number; bonus_units?: number }>;
};

type LocalApprovedProduct = {
  slug: string;
  packages: LocalApprovedPackage[];
};

export type LocalApprovedSnapshotFile = {
  available: boolean;
  snapshot_version?: number | null;
  published_at?: string | null;
  products: LocalApprovedProduct[];
};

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

function mapLocalPackageToSubscription(
  pkg: LocalApprovedPackage,
  displayCurrency: "YER" | "USD",
): Subscription | null {
  const useUsd = displayCurrency === "USD" && pkg.price_usd && Number(pkg.price_usd) > 0;
  const amount = Number(useUsd ? pkg.price_usd : pkg.price_amount);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  const currency = useUsd ? "USD" : (pkg.price_currency || "YER").toUpperCase();

  const compareRaw = Number(useUsd ? pkg.compare_at_price_usd : pkg.compare_at_price);
  const compareAtPrice =
    Number.isFinite(compareRaw) && compareRaw > amount ? { amount: compareRaw, currency } : undefined;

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

  return {
    id: pkg.slug,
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
      Number.isFinite(creditAmt) && creditAmt > 0 && pkg.credit_currency
        ? { amount: creditAmt, currency: pkg.credit_currency }
        : undefined,
    warranty: mapLocalWarranty(pkg),
    stock,
    quantity: {
      min: Math.max(1, pkg.min_quantity ?? 1),
      max: pkg.max_quantity ?? undefined,
    },
    bulkDiscounts: bulkDiscounts.length > 0 ? bulkDiscounts : undefined,
    features,
    badges: compareAtPrice ? ["popular"] : undefined,
    status: pkg.available ? "active" : "unavailable",
    featured: Boolean(pkg.featured),
    dataOrigin: "confirmed",
    order: pkg.display_order,
  };
}

/**
 * Overlays manually approved packages from the Local Commerce Dashboard (`approved-catalog.json`)
 * onto the verified 102-brand `@mulverse/catalog` registry so local preview shows real YER/USD
 * pricing, crossed-out 20% official retail prices, 10% launch prices, warranties, and stock.
 */
export function buildCatalogWithLocalApprovedOverlay(
  snapshot: LocalApprovedSnapshotFile,
  displayCurrency: "YER" | "USD" = "YER",
): Catalog {
  const packagesBySlug = new Map<string, Subscription[]>();
  for (const prod of snapshot.products ?? []) {
    const subs = (prod.packages ?? [])
      .map((p) => mapLocalPackageToSubscription(p, displayCurrency))
      .filter((s): s is Subscription => s !== null)
      .toSorted((a, b) => a.order - b.order);
    if (subs.length > 0) {
      packagesBySlug.set(prod.slug, subs);
    }
  }

  const apps: App[] = brandAssets.map((brand) => ({
    ...brand,
    assets: { logoSvg: brand.logoSvg },
    subscriptions: packagesBySlug.get(brand.slug) ?? [],
  }));

  return {
    categories: brandCategories,
    apps,
    isDemo: false,
  };
}

export function loadLocalApprovedStoreCatalog(options: {
  env?: Record<string, string | undefined>;
  displayCurrency?: string;
} = {}): { catalog: Catalog; snapshotVersion: number | null } | null {
  const filePath = resolveLocalApprovedSnapshotPath(options.env);
  if (!filePath) return null;
  try {
    const raw = JSON.parse(readFileSync(filePath, "utf-8")) as LocalApprovedSnapshotFile;
    if (!raw || !Array.isArray(raw.products) || raw.products.length === 0) return null;
    const cur = options.displayCurrency?.toUpperCase() === "USD" ? "USD" : "YER";
    return {
      catalog: buildCatalogWithLocalApprovedOverlay(raw, cur),
      snapshotVersion: raw.snapshot_version ?? 1,
    };
  } catch {
    return null;
  }
}
