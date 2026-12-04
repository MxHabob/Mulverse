import {
  calculateSellPrice,
  type App,
  type BulkDiscount,
  type Catalog,
  type Duration,
  type DurationUnit,
  type Price,
  type Stock,
  type Subscription,
  type Text,
} from "@mulverse/catalog";
import {
  brandCategories,
  findBrandAsset,
  type BrandAsset,
} from "@mulverse/catalog/brands";
import type { StorePricingConfig } from "#lib/config/pricing-config.js";
import type { CanbosoRawProduct } from "./types.js";

function toSlug(value: string): string {
  const cleaned = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || "product";
}

function resolveProductId(raw: CanbosoRawProduct, index: number): string {
  const candidate = raw.id ?? raw._id ?? raw.productId ?? raw.sku ?? raw.slug;
  if (
    candidate !== undefined &&
    candidate !== null &&
    String(candidate).trim() !== ""
  ) {
    return String(candidate).trim();
  }
  return `canboso-${index + 1}`;
}

function resolveText(
  raw: string | { ar?: string; en?: string } | undefined,
  fallback: string,
): Text {
  if (!raw) return fallback;
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    return trimmed || fallback;
  }
  const ar = raw.ar?.trim();
  const en = raw.en?.trim();
  if (ar && en) return { ar, en };
  if (ar) return { ar, en: ar };
  if (en) return { ar: en, en };
  return fallback;
}

function resolveDisplayLabel(text: Text): string {
  if (typeof text === "string") return text;
  return text.en ?? text.ar ?? "";
}

function parseCostPrice(
  raw: CanbosoRawProduct,
  defaultCurrency: string,
): Price | undefined {
  let rawAmount: unknown = raw.cost ?? raw.price ?? raw.amount;
  let currency = raw.currency?.trim().toUpperCase() || defaultCurrency;

  if (raw.price && typeof raw.price === "object") {
    rawAmount = raw.price.amount ?? rawAmount;
    if (raw.price.currency) {
      currency = raw.price.currency.trim().toUpperCase();
    }
  }

  const amount =
    typeof rawAmount === "number" ? rawAmount : Number(String(rawAmount ?? ""));
  if (!Number.isFinite(amount) || amount < 0) return undefined;
  return { amount, currency };
}

function resolveStock(raw: CanbosoRawProduct): Stock {
  if (
    raw.active === false ||
    raw.status === "inactive" ||
    raw.status === "unavailable"
  ) {
    return { kind: "out-of-stock" };
  }
  if (raw.inStock === false || raw.available === false) {
    return { kind: "out-of-stock" };
  }
  if (raw.availability && typeof raw.availability === "object") {
    const avail = raw.availability.available;
    if (avail === null || avail === undefined) {
      return { kind: "available" };
    }
    if (typeof avail === "number" && Number.isFinite(avail)) {
      return avail > 0
        ? { kind: "limited", quantity: Math.floor(avail) }
        : { kind: "out-of-stock" };
    }
  }
  if (typeof raw.stock === "boolean") {
    return raw.stock ? { kind: "available" } : { kind: "out-of-stock" };
  }
  const numericStock =
    typeof raw.stock === "number"
      ? raw.stock
      : typeof raw.quantity === "number"
        ? raw.quantity
        : typeof raw.stock === "string" && raw.stock.trim() !== ""
          ? Number(raw.stock)
          : undefined;

  if (numericStock !== undefined && Number.isFinite(numericStock)) {
    return numericStock > 0
      ? { kind: "limited", quantity: Math.floor(numericStock) }
      : { kind: "out-of-stock" };
  }
  return { kind: "available" };
}

function resolveBulkDiscounts(
  raw: CanbosoRawProduct,
): readonly BulkDiscount[] | undefined {
  if (!Array.isArray(raw.promotions) || raw.promotions.length === 0) {
    return undefined;
  }
  const tiers: BulkDiscount[] = [];
  for (const promo of raw.promotions) {
    const minQuantity =
      typeof promo.minQty === "number" &&
      Number.isFinite(promo.minQty) &&
      promo.minQty >= 2
        ? Math.floor(promo.minQty)
        : undefined;
    if (!minQuantity) continue;

    if (
      typeof promo.percent === "number" &&
      Number.isFinite(promo.percent) &&
      promo.percent > 0
    ) {
      tiers.push({ minQuantity, type: "percent", value: promo.percent });
    } else if (
      typeof promo.bonusQty === "number" &&
      Number.isFinite(promo.bonusQty) &&
      promo.bonusQty > 0
    ) {
      tiers.push({
        minQuantity,
        type: "bonus-units",
        value: Math.floor(promo.bonusQty),
      });
    }
  }
  return tiers.length > 0 ? tiers : undefined;
}

function resolveDuration(raw: CanbosoRawProduct): Duration | undefined {
  if (raw.duration && typeof raw.duration === "object") {
    const val = raw.duration.value;
    const unit = raw.duration.unit as DurationUnit | undefined;
    if (
      typeof val === "number" &&
      Number.isInteger(val) &&
      val > 0 &&
      (unit === "hour" || unit === "day" || unit === "month" || unit === "year")
    ) {
      return { value: val, unit };
    }
  }
  if (
    typeof raw.durationDays === "number" &&
    Number.isInteger(raw.durationDays) &&
    raw.durationDays > 0
  ) {
    if (raw.durationDays % 365 === 0) {
      return { value: raw.durationDays / 365, unit: "year" };
    }
    if (raw.durationDays % 30 === 0) {
      return { value: raw.durationDays / 30, unit: "month" };
    }
    return { value: raw.durationDays, unit: "day" };
  }
  return undefined;
}

function resolveRawCategoryId(raw: CanbosoRawProduct): string | undefined {
  if (raw.categoryId) return raw.categoryId.trim();
  if (typeof raw.category === "string") return raw.category.trim();
  if (raw.category && typeof raw.category === "object") {
    return (raw.category.slug ?? raw.category.id ?? raw.category.name)?.trim();
  }
  return undefined;
}

function makeFallbackMonogram(name: string): string {
  const letters = name
    .replace(/[^a-zA-Z0-9\u0600-\u06FF\s]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (letters.length >= 2) {
    return `${letters[0][0] ?? ""}${letters[1][0] ?? ""}`.toUpperCase();
  }
  return (letters[0]?.slice(0, 2) || "MV").toUpperCase();
}

/**
 * Maps live Canboso supplier products into a Mulverse `Catalog`,
 * reusing verified SVG brand logos from `@mulverse/catalog/brands`
 * and applying flexible markup, FX conversion, and rounding from `StorePricingConfig`.
 */
export function mapCanbosoProductsToCatalog(
  rawProducts: readonly CanbosoRawProduct[],
  config: StorePricingConfig,
): Catalog {
  const appsBySlug = new Map<
    string,
    {
      app: App;
      subscriptions: Subscription[];
    }
  >();

  let nextOrder = 1;

  for (let i = 0; i < rawProducts.length; i++) {
    const raw = rawProducts[i];
    const productId = resolveProductId(raw, i);
    const override = config.productOverrides?.[productId];
    if (override?.enabled === false) continue;

    const costPrice = parseCostPrice(
      raw,
      config.canboso.defaultSupplierCurrency,
    );
    if (!costPrice) continue;

    const rawName = resolveText(raw.name ?? raw.title, `Product ${productId}`);
    const displayName = override?.name ?? rawName;
    const labelForSearch = resolveDisplayLabel(displayName);
    const rawCategory = resolveRawCategoryId(raw);

    const matchedBrand: BrandAsset | undefined = findBrandAsset(
      `${raw.brand ?? ""} ${labelForSearch}`,
      override?.appSlug ?? raw.appSlug ?? raw.slug,
    );

    const categoryId =
      override?.categoryId ??
      matchedBrand?.categoryId ??
      (rawCategory && brandCategories.some((c) => c.id === rawCategory)
        ? rawCategory
        : "productivity");

    const priced = calculateSellPrice(costPrice, config, {
      productId,
      categoryId,
    });
    if (!priced) continue;

    const appSlug =
      override?.appSlug ??
      matchedBrand?.slug ??
      toSlug(raw.slug ?? labelForSearch);

    let bucket = appsBySlug.get(appSlug);
    if (!bucket) {
      const app: App = matchedBrand
        ? {
            ...matchedBrand,
            assets: { logoSvg: matchedBrand.logoSvg },
            subscriptions: [],
            featured: override?.featured ?? matchedBrand.featured,
            order: matchedBrand.order ?? nextOrder++,
          }
        : {
            id: appSlug,
            slug: appSlug,
            name: displayName,
            description:
              override?.description ??
              resolveText(raw.description, labelForSearch),
            categoryId,
            status: "active",
            brand: {
              monogram: makeFallbackMonogram(labelForSearch),
              background: "#161B26",
              foreground: "#4F6EF7",
            },
            searchTerms: [labelForSearch, appSlug, productId],
            subscriptions: [],
            featured: override?.featured ?? Boolean(raw.featured),
            order: 1000 + nextOrder++,
          };

      bucket = { app, subscriptions: [] };
      appsBySlug.set(appSlug, bucket);
    }

    const stock = resolveStock(raw);
    const bulkDiscounts = resolveBulkDiscounts(raw);
    const subscription: Subscription = {
      id: productId,
      name: displayName,
      description:
        override?.description ??
        (raw.description ? resolveText(raw.description, "") : undefined),
      duration: resolveDuration(raw),
      price: priced.sellPrice,
      stock,
      bulkDiscounts,
      quantity: {
        min:
          typeof raw.minQuantity === "number" && raw.minQuantity >= 1
            ? Math.floor(raw.minQuantity)
            : 1,
        max:
          typeof raw.maxQuantity === "number" && raw.maxQuantity >= 1
            ? Math.floor(raw.maxQuantity)
            : undefined,
      },
      status: stock.kind === "out-of-stock" ? "unavailable" : "active",
      featured: override?.featured ?? Boolean(raw.featured),
      dataOrigin: "confirmed",
      order: bucket.subscriptions.length + 1,
    };

    bucket.subscriptions.push(subscription);
  }

  const apps: App[] = Array.from(appsBySlug.values())
    .map(({ app, subscriptions }) => ({
      ...app,
      subscriptions: subscriptions.sort((a, b) => a.order - b.order),
    }))
    .sort((a, b) => a.order - b.order);

  return {
    categories: brandCategories,
    apps,
    isDemo: false,
  };
}
