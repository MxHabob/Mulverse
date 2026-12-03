import {
  getCompareAtSavingsPercent,
  getText,
  isOfferOrderable,
  starterCatalog,
} from "@mulverse/catalog";
import type {
  App,
  Category,
  Price,
  Subscription,
  Text,
  Warranty,
} from "@mulverse/catalog";
import type { StoreLocale } from "#lib/i18n.js";

export type StoreSortKey = "featured" | "price-asc" | "name";
export type StoreTypeFilter = "all" | "subscriptions" | "api";

export type AppCatalogMetrics = {
  startingOffer: Subscription | undefined;
  activeOfferCount: number;
  totalOfferCount: number;
  maxSavingsPercent: number;
  isApiCategory: boolean;
  creditMin: Price | undefined;
  creditMax: Price | undefined;
  hasBulkDiscounts: boolean;
  bestWarranty: Warranty | undefined;
  accentColor: string;
};

function textVariants(value: Text): string[] {
  return typeof value === "string"
    ? [value]
    : Object.values(value).filter(
        (entry): entry is string => entry !== undefined,
      );
}

export function normalizeQuery(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/\p{M}/gu, "")
    .replace(/[أإآ]/g, "ا")
    .toLocaleLowerCase("ar")
    .trim();
}

const categoryMap = new Map<string, Category>(
  starterCatalog.categories.map((category) => [category.id, category]),
);

const searchIndex = new Map<string, string>();
const metricsCache = new Map<string, AppCatalogMetrics>();

function buildSearchHaystack(app: App): string {
  const category = categoryMap.get(app.categoryId);
  const values = [
    app.slug,
    ...(app.aliases ?? []),
    ...textVariants(app.name),
    ...textVariants(app.description),
    ...(category ? textVariants(category.name) : []),
    ...(app.offerGroups ?? []).flatMap((group) => [
      ...textVariants(group.label),
      ...(group.description ? textVariants(group.description) : []),
    ]),
    ...(app.details ? textVariants(app.details.content) : []),
    ...(app.attributes ?? []).flatMap((attribute) => [
      ...textVariants(attribute.label),
      ...textVariants(attribute.value),
    ]),
    ...app.subscriptions.flatMap((subscription) => [
      ...textVariants(subscription.name),
      ...(subscription.description
        ? textVariants(subscription.description)
        : []),
      ...(subscription.creditValue
        ? [`$${subscription.creditValue.amount}`, String(subscription.creditValue.amount)]
        : []),
      ...(subscription.features ?? []).flatMap(textVariants),
    ]),
    ...app.searchTerms,
  ];
  return normalizeQuery(values.join(" "));
}

function isVeryDarkHex(hex: string): boolean {
  const cleaned = hex.trim().replace(/^#/, "");
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(cleaned)) return false;
  const full =
    cleaned.length === 3
      ? cleaned
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : cleaned;
  const r = Number.parseInt(full.slice(0, 2), 16) / 255;
  const g = Number.parseInt(full.slice(2, 4), 16) / 255;
  const b = Number.parseInt(full.slice(4, 6), 16) / 255;
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance < 0.14;
}

function computeAppMetrics(app: App): AppCatalogMetrics {
  const orderableOffers = app.subscriptions.filter(
    (offer) =>
      offer.dataOrigin === "confirmed" && isOfferOrderable(app, offer),
  );

  let startingOffer: Subscription | undefined;
  for (const offer of orderableOffers) {
    if (
      !startingOffer ||
      (offer.price &&
        startingOffer.price &&
        offer.price.amount < startingOffer.price.amount)
    ) {
      startingOffer = offer;
    }
  }

  let maxSavingsPercent = 0;
  let creditMin: Price | undefined;
  let creditMax: Price | undefined;
  let hasBulkDiscounts = false;
  let bestWarranty: Warranty | undefined;

  for (const offer of orderableOffers) {
    if (offer.dataOrigin !== "confirmed") continue;
    const percent = getCompareAtSavingsPercent(offer);
    if (percent > maxSavingsPercent) maxSavingsPercent = percent;
    if (offer.bulkDiscounts && offer.bulkDiscounts.length > 0) {
      hasBulkDiscounts = true;
    }
  }

  for (const offer of app.subscriptions) {
    if (offer.status === "unavailable") continue;
    if (
      offer.dataOrigin === "confirmed" &&
      offer.status === "active" &&
      offer.warranty &&
      offer.warranty.kind !== "none"
    ) {
      if (!bestWarranty || offer.warranty.kind === "full") {
        bestWarranty = offer.warranty;
      }
    }
    if (offer.creditValue) {
      if (!creditMin || offer.creditValue.amount < creditMin.amount) {
        creditMin = offer.creditValue;
      }
      if (!creditMax || offer.creditValue.amount > creditMax.amount) {
        creditMax = offer.creditValue;
      }
    }
  }

  const category = categoryMap.get(app.categoryId);
  const categoryAccent = category?.accent ?? "#4f6ef7";
  const accentColor =
    app.brand.foreground && !isVeryDarkHex(app.brand.foreground)
      ? app.brand.foreground
      : categoryAccent;

  return {
    startingOffer,
    activeOfferCount: orderableOffers.length,
    totalOfferCount: app.subscriptions.length,
    maxSavingsPercent,
    isApiCategory: category?.kind === "api" || app.categoryId === "api",
    creditMin,
    creditMax,
    hasBulkDiscounts,
    bestWarranty,
    accentColor,
  };
}

for (const app of starterCatalog.apps) {
  searchIndex.set(app.id, buildSearchHaystack(app));
  metricsCache.set(app.id, computeAppMetrics(app));
}

export function getAppMetrics(app: App): AppCatalogMetrics {
  return metricsCache.get(app.id) ?? computeAppMetrics(app);
}

export function filterAndSortStoreApps(
  apps: readonly App[],
  options: {
    categoryId?: string;
    typeFilter?: StoreTypeFilter;
    query?: string;
    sort?: StoreSortKey;
    locale: StoreLocale;
  },
): App[] {
  const terms = normalizeQuery(options.query ?? "")
    .split(/\s+/)
    .filter(Boolean);

  const filtered = apps.filter((app) => {
    if (app.status === "draft") return false;
    if (options.typeFilter && options.typeFilter !== "all") {
      const isApi = getAppMetrics(app).isApiCategory;
      if (options.typeFilter === "api" && !isApi) return false;
      if (options.typeFilter === "subscriptions" && isApi) return false;
    }
    if (options.categoryId && app.categoryId !== options.categoryId) {
      return false;
    }
    if (!terms.length) return true;
    const haystack = searchIndex.get(app.id) ?? buildSearchHaystack(app);
    return terms.every((term) => haystack.includes(term));
  });

  const sortKey = options.sort ?? "featured";
  return filtered.toSorted((left, right) => {
    if (sortKey === "price-asc") {
      const leftPrice =
        getAppMetrics(left).startingOffer?.price?.amount ??
        Number.POSITIVE_INFINITY;
      const rightPrice =
        getAppMetrics(right).startingOffer?.price?.amount ??
        Number.POSITIVE_INFINITY;
      if (leftPrice !== rightPrice) return leftPrice - rightPrice;
    } else if (sortKey === "name") {
      const nameDiff = getText(left.name, options.locale).localeCompare(
        getText(right.name, options.locale),
        options.locale,
      );
      if (nameDiff !== 0) return nameDiff;
    }
    return left.order - right.order;
  });
}

export function getCategoryCounts(apps: readonly App[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const app of apps) {
    if (app.status === "draft") continue;
    counts.set(app.categoryId, (counts.get(app.categoryId) ?? 0) + 1);
  }
  return counts;
}

const curatedOrbitSlugsRow1 = [
  "chatgpt",
  "api-gpt",
  "claude",
  "gemini",
  "grok",
  "elevenlabs",
  "deepseek-api",
  "qwen-api",
  "cursor",
  "spotify",
  "figma",
  "youtube",
  "notion",
  "netflix",
  "canva",
  "adobe",
  "capcut",
  "nordvpn",
  "perplexity",
  "discord",
  "telegram",
  "microsoft-365",
  "windows",
  "veo3",
  "suno",
] as const;

const curatedOrbitSlugsRow2 = [
  "lovable",
  "manus",
  "kimi",
  "kling",
  "runway",
  "heygen",
  "minimax",
  "n8n",
  "replit",
  "railway",
  "gamma",
  "freepik",
  "autodesk",
  "dreamina",
  "duolingo",
  "quizlet",
  "scribd",
  "proton",
  "surfshark",
  "expressvpn",
  "crunchyroll",
  "zoom",
  "linkedin",
  "gmail",
  "outlook",
] as const;

export function getOrbitRows(apps: readonly App[]): {
  primary: App[];
  secondary: App[];
} {
  const bySlug = new Map(apps.map((app) => [app.slug, app]));
  const pick = (slugs: readonly string[]): App[] =>
    slugs
      .map((slug) => bySlug.get(slug))
      .filter((entry): entry is App => entry !== undefined);

  const primary = pick(curatedOrbitSlugsRow1);
  const secondary = pick(curatedOrbitSlugsRow2);

  return {
    primary: primary.length ? primary : apps.slice(0, 25),
    secondary: secondary.length ? secondary : apps.slice(25, 50),
  };
}

export const quickPickSlugs = [
  "chatgpt",
  "codex-astra-api",
  "claude",
  "youtube",
  "spotify",
] as const;

/**
 * Temporary editorial selection of widely used everyday apps & APIs for the Store home.
 * Intentionally editorial without fabricated usage metrics until live telemetry is connected.
 */
export const editorialMostUsedSlugs = [
  "chatgpt",
  "codex-astra-api",
  "claude",
  "youtube",
  "spotify",
  "netflix",
  "canva",
  "notion",
  "gemini",
] as const;

export function getEditorialMostUsedApps(apps: readonly App[]): App[] {
  const bySlugOrAlias = new Map<string, App>();
  for (const app of apps) {
    bySlugOrAlias.set(app.slug, app);
    for (const alias of app.aliases ?? []) {
      bySlugOrAlias.set(alias, app);
    }
  }
  const picked = editorialMostUsedSlugs
    .map((slug) => bySlugOrAlias.get(slug))
    .filter((entry): entry is App => entry !== undefined && entry.status !== "draft");
  return picked.length ? picked : apps.filter((app) => app.status !== "draft").slice(0, 9);
}
