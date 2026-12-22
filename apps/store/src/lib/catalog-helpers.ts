import type {
  App,
  Category,
  OfferGroup,
  Price,
  Subscription,
  Text,
  Warranty,
} from "@mulverse/catalog";
import {
  getCompareAtSavingsPercent,
  getText,
  isOfferInStock,
  isOfferOrderable,
} from "@mulverse/catalog";
import type { StoreLocale } from "#lib/i18n.js";
import { m } from "#lib/paraglide/messages.js";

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

export function hasAppOrderableOffer(app: App): boolean {
  return (
    app.status === "active" &&
    app.subscriptions.some((sub) => isOfferOrderable(app, sub))
  );
}

export function isAppOutOfStock(app: App): boolean {
  return (
    app.status === "active" &&
    app.subscriptions.length > 0 &&
    !hasAppOrderableOffer(app) &&
    app.subscriptions.some((sub) => !isOfferInStock(sub))
  );
}

export function sortOffersByLowestPrice(
  offers: readonly Subscription[],
): Subscription[] {
  return offers.toSorted((left, right) => {
    const leftAvailable = left.status === "active" && isOfferInStock(left);
    const rightAvailable = right.status === "active" && isOfferInStock(right);
    if (leftAvailable !== rightAvailable) {
      return leftAvailable ? -1 : 1;
    }

    const leftPrice = left.price?.amount;
    const rightPrice = right.price?.amount;
    const leftHasPrice =
      typeof leftPrice === "number" && Number.isFinite(leftPrice);
    const rightHasPrice =
      typeof rightPrice === "number" && Number.isFinite(rightPrice);
    if (leftHasPrice && rightHasPrice && leftPrice !== rightPrice) {
      return leftPrice - rightPrice;
    }
    if (leftHasPrice !== rightHasPrice) {
      return leftHasPrice ? -1 : 1;
    }
    return left.order - right.order;
  });
}

export function normalizeQuery(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/\p{M}/gu, "")
    .replace(/[أإآ]/g, "ا")
    .toLocaleLowerCase("ar")
    .trim();
}

const searchCache = new WeakMap<App, string>();
const metricsCache = new WeakMap<
  App,
  { preview?: AppCatalogMetrics; commercial?: AppCatalogMetrics }
>();

function buildSearchHaystack(
  app: App,
  categoryMap?: ReadonlyMap<string, Category>,
): string {
  const category = categoryMap?.get(app.categoryId);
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
        ? [
            `$${subscription.creditValue.amount}`,
            String(subscription.creditValue.amount),
          ]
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

function computeAppMetrics(
  app: App,
  options: {
    categories?: readonly Category[];
    includeSampleOffers?: boolean;
  } = {},
): AppCatalogMetrics {
  const includeSample = options.includeSampleOffers ?? false;
  const orderableOffers = app.subscriptions.filter(
    (offer) =>
      isOfferOrderable(app, offer) &&
      (offer.dataOrigin === "confirmed" ||
        (includeSample && offer.dataOrigin === "sample")),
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

  const scopeOffers =
    orderableOffers.length > 0 ? orderableOffers : app.subscriptions;
  for (const offer of scopeOffers) {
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

  const category = options.categories?.find((c) => c.id === app.categoryId);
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

export function getAppMetrics(
  app: App,
  options: {
    categories?: readonly Category[];
    includeSampleOffers?: boolean;
  } = {},
): AppCatalogMetrics {
  const modeKey = options.includeSampleOffers ? "preview" : "commercial";
  let bucket = metricsCache.get(app);
  if (!bucket) {
    bucket = {};
    metricsCache.set(app, bucket);
  }
  const cached = bucket[modeKey];
  if (cached) return cached;
  const computed = computeAppMetrics(app, options);
  bucket[modeKey] = computed;
  return computed;
}

export function findStoreApp(
  apps: readonly App[],
  slugOrId: string,
): App | undefined {
  const needle = slugOrId.trim().toLowerCase();
  if (!needle) return undefined;
  return apps.find(
    (app) =>
      app.slug.toLowerCase() === needle ||
      app.id.toLowerCase() === needle ||
      app.aliases?.some((alias) => alias.toLowerCase() === needle),
  );
}

function scoreOfferSupplierDeal(
  offer: Subscription,
  locale: StoreLocale,
): { label: string; score: number } | undefined {
  const dealAttr = offer.attributes?.find((a) => a.id === "deal");
  const rawLabel = dealAttr ? getText(dealAttr.value, locale).trim() : "";
  const pctMatch = rawLabel.match(/-?\s*(\d{1,2})\s*%/);
  const retailCutPct = pctMatch ? Number(pctMatch[1]) : 0;

  let maxBulkPct = 0;
  let hasBonusBulk = false;
  for (const tier of offer.bulkDiscounts ?? []) {
    if (tier.type === "percent" && tier.value > maxBulkPct) {
      maxBulkPct = tier.value;
    } else if (tier.type === "bonus-units" && tier.value > 0) {
      hasBonusBulk = true;
    }
  }
  const hasBulk = maxBulkPct > 0 || hasBonusBulk;
  if (!rawLabel && !hasBulk) return undefined;

  const fallbackBulkLabel =
    locale === "ar" ? "خصم كمية / جملة" : "Bulk Discount";
  const label = rawLabel || fallbackBulkLabel;

  if (retailCutPct > 0) {
    return { label, score: 1000 + retailCutPct };
  }
  if (hasBulk) {
    return { label, score: 500 + maxBulkPct };
  }
  if (/كومبو|combo/i.test(label)) {
    return { label, score: 300 };
  }
  return { label, score: 100 };
}

export function getAppSupplierDealSummary(
  app: App,
  locale: StoreLocale,
  includeSampleOffers = false,
): { label: string; score: number } | undefined {
  let best: { label: string; score: number } | undefined;
  for (const offer of app.subscriptions) {
    if (
      !isOfferOrderable(app, offer) ||
      (offer.dataOrigin !== "confirmed" &&
        !(includeSampleOffers && offer.dataOrigin === "sample"))
    ) {
      continue;
    }
    const candidate = scoreOfferSupplierDeal(offer, locale);
    if (candidate && (!best || candidate.score > best.score)) {
      best = candidate;
    }
  }
  return best;
}

export function hasActiveSupplierDeal(
  app: App,
  includeSampleOffers = false,
): boolean {
  return app.subscriptions.some((offer) => {
    if (
      !isOfferOrderable(app, offer) ||
      (offer.dataOrigin !== "confirmed" &&
        !(includeSampleOffers && offer.dataOrigin === "sample"))
    ) {
      return false;
    }
    const taggedDeal = offer.attributes?.some((a) => a.id === "deal") ?? false;
    const hasBulk = Boolean(
      offer.bulkDiscounts && offer.bulkDiscounts.length > 0,
    );
    return taggedDeal || hasBulk;
  });
}

export type SupplierDealOfferMatch = {
  offer: Subscription;
  label: string;
  score: number;
  dealKind: "supplier_discount" | "bulk_discount";
};

export function getBestSupplierDealOffer(
  app: App,
  locale: StoreLocale,
  includeSampleOffers = false,
): SupplierDealOfferMatch | undefined {
  let best: SupplierDealOfferMatch | undefined;
  for (const offer of app.subscriptions) {
    if (
      !isOfferOrderable(app, offer) ||
      (offer.dataOrigin !== "confirmed" &&
        !(includeSampleOffers && offer.dataOrigin === "sample"))
    ) {
      continue;
    }
    const candidate = scoreOfferSupplierDeal(offer, locale);
    if (!candidate) continue;
    const dealAttr = offer.attributes?.find((a) => a.id === "deal");
    const hasBulk = Boolean(
      offer.bulkDiscounts && offer.bulkDiscounts.length > 0,
    );
    if (!dealAttr && !hasBulk) continue;
    const dealValueText = dealAttr
      ? textVariants(dealAttr.value).join(" ")
      : "";
    const hasPercentDeal = /%/.test(dealValueText);
    const dealKind: SupplierDealOfferMatch["dealKind"] =
      hasBulk && !hasPercentDeal ? "bulk_discount" : "supplier_discount";
    if (
      !best ||
      candidate.score > best.score ||
      (candidate.score === best.score &&
        (offer.price?.amount ?? Number.POSITIVE_INFINITY) <
          (best.offer.price?.amount ?? Number.POSITIVE_INFINITY))
    ) {
      best = {
        offer,
        label: candidate.label,
        score: candidate.score,
        dealKind,
      };
    }
  }
  return best;
}

const GLOBAL_POPULARITY_ORDER = [
  // Flagship everyday consumer & developer stars (All / Global order)
  "chatgpt",
  "claude",
  "gemini",
  "antigravity",
  "cursor",
  "canva",
  "youtube",
  "netflix",
  "shahid-vip",
  "prime-video",
  "capcut",
  "deepseek-api",
  "codex-api",
  "api-gpt",
  "elevenlabs",
  "grok",
  "perplexity",
  "spotify",
  "microsoft-365",
  "adobe",
  "figma",
  "notion",
  "nordvpn",
  "proton",
  "midjourney",

  // AI category stars
  "manus",
  "veo3",
  "sora",
  "kling",
  "runway",
  "heygen",
  "kimi",
  "minimax",
  "lovable",
  "openart",
  "pixverse",
  "krea",
  "higgsfield",
  "genspark",
  "qwen",
  "wispr-flow",
  "domoai",
  "akool",
  "windsurf",
  "bolt",
  "v0",
  "pika",
  "hailuo",

  // Entertainment stars (YouTube -> Netflix -> Shahid -> Prime Video first!)
  "disney-plus",
  "osn-plus",
  "crunchyroll",
  "watch-it",
  "viu",
  "tod",
  "apple",
  "tiktok",
  "discord",
  "telegram",
  "x-premium",
  "yango-play",
  "starzplay",
  "facebook",
  "iqiyi",
  "vieon",
  "galaxy-play",
  "stc-tv",
  "fpt-play",
  "locket",

  // Design & Creativity stars
  "freepik",
  "autodesk",
  "gamma",
  "picsart",
  "dreamina",
  "framer",
  "meitu",
  "wink",
  "xingtu",
  "photoroom",
  "mobbin",
  "supercut-pro",
  "magic-patterns",
  "miro",

  // Productivity & Developer stars
  "windows",
  "grammarly",
  "zoom",
  "linkedin",
  "gmail",
  "outlook",
  "icloud",
  "aws",
  "tradingview",
  "n8n",
  "replit",
  "railway",
  "ilovepdf",
  "pdf2go",
  "jetbrains",
  "linear",
  "driver-booster",

  // API stars
  "anthropic-api",
  "gemini-api",
  "grok-api",
  "qwen-api",
  "kimi-api",
  "cursor-api",
  "openrouter",
  "together-api",
  "mistral-api",
  "perplexity-api",
  "muse-api",
  "resend",

  // Music stars
  "youtube-music",
  "apple-music",
  "anghami",
  "suno",

  // Security & VPN stars
  "expressvpn",
  "surfshark",
  "adguard-vpn",
  "kaspersky",
  "hma-vpn",
  "ipvanish",
  "hotspot-shield",
  "gpm-login",
  "v2ray",
  "rotating-proxy",
  "purevpn",
  "pia-vpn",
  "avira-vpn",
  "global-esim",

  // Learning & Gaming stars
  "duolingo",
  "coursera",
  "udemy",
  "quizlet",
  "scribd",
  "edx",
  "kahoot",
  "wordwall",
  "waking-up",
  "skillshare",
  "abjjad",
  "storytel",
  "quillbot",
  "xbox",
  "playstation",
  "steam",
  "ea-play",
  "roblox",
  "nintendo",
] as const;

const POPULARITY_RANK_BY_SLUG = new Map<string, number>(
  GLOBAL_POPULARITY_ORDER.map((slug, index) => [slug, index]),
);

function getFeaturedPopularityRank(app: App): number {
  const rank = POPULARITY_RANK_BY_SLUG.get(app.slug);
  return rank !== undefined ? rank : 10_000 + app.order;
}

export function filterAndSortStoreApps(
  apps: readonly App[],
  options: {
    categories?: readonly Category[];
    categoryId?: string;
    typeFilter?: StoreTypeFilter;
    query?: string;
    sort?: StoreSortKey;
    locale: StoreLocale;
    includeSampleOffers?: boolean;
  },
): App[] {
  const categoryMap = options.categories
    ? new Map(options.categories.map((category) => [category.id, category]))
    : undefined;
  const terms = normalizeQuery(options.query ?? "")
    .split(/\s+/)
    .filter(Boolean);

  const filtered = apps.filter((app) => {
    if (app.status === "draft") return false;
    if (options.typeFilter && options.typeFilter !== "all") {
      const isApi = getAppMetrics(app, {
        categories: options.categories,
        includeSampleOffers: options.includeSampleOffers,
      }).isApiCategory;
      if (options.typeFilter === "api" && !isApi) return false;
      if (options.typeFilter === "subscriptions" && isApi) return false;
    }
    if (options.categoryId === "deals") {
      if (!hasActiveSupplierDeal(app, options.includeSampleOffers)) {
        return false;
      }
    } else if (options.categoryId && app.categoryId !== options.categoryId) {
      return false;
    }
    if (!terms.length) return true;
    let haystack = searchCache.get(app);
    if (!haystack) {
      haystack = buildSearchHaystack(app, categoryMap);
      searchCache.set(app, haystack);
    }
    return terms.every((term) => haystack.includes(term));
  });

  const sortKey = options.sort ?? "featured";
  return filtered.toSorted((left, right) => {
    if (sortKey !== "name") {
      const leftInStock = hasAppOrderableOffer(left);
      const rightInStock = hasAppOrderableOffer(right);
      if (leftInStock !== rightInStock) {
        return leftInStock ? -1 : 1;
      }
    }
    if (options.categoryId === "deals" && sortKey === "featured") {
      const leftDeal =
        getAppSupplierDealSummary(
          left,
          options.locale,
          options.includeSampleOffers,
        )?.score ?? 0;
      const rightDeal =
        getAppSupplierDealSummary(
          right,
          options.locale,
          options.includeSampleOffers,
        )?.score ?? 0;
      if (leftDeal !== rightDeal) return rightDeal - leftDeal;
      const leftSav = getAppMetrics(left, {
        categories: options.categories,
        includeSampleOffers: options.includeSampleOffers,
      }).maxSavingsPercent;
      const rightSav = getAppMetrics(right, {
        categories: options.categories,
        includeSampleOffers: options.includeSampleOffers,
      }).maxSavingsPercent;
      if (leftSav !== rightSav) return rightSav - leftSav;
    }
    if (sortKey === "price-asc") {
      const leftPrice =
        getAppMetrics(left, {
          categories: options.categories,
          includeSampleOffers: options.includeSampleOffers,
        }).startingOffer?.price?.amount ?? Number.POSITIVE_INFINITY;
      const rightPrice =
        getAppMetrics(right, {
          categories: options.categories,
          includeSampleOffers: options.includeSampleOffers,
        }).startingOffer?.price?.amount ?? Number.POSITIVE_INFINITY;
      if (leftPrice !== rightPrice) return leftPrice - rightPrice;
    } else if (sortKey === "name") {
      const nameDiff = getText(left.name, options.locale).localeCompare(
        getText(right.name, options.locale),
        options.locale,
      );
      if (nameDiff !== 0) return nameDiff;
    } else if (sortKey === "featured") {
      const rankDiff =
        getFeaturedPopularityRank(left) - getFeaturedPopularityRank(right);
      if (rankDiff !== 0) return rankDiff;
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
  "claude",
  "gemini",
  "antigravity",
  "cursor",
  "canva",
  "shahid-vip",
  "netflix",
  "youtube",
  "capcut",
  "deepseek-api",
  "codex-api",
  "spotify",
  "grok",
  "elevenlabs",
  "figma",
  "perplexity",
  "notion",
  "adobe",
  "discord",
  "telegram",
  "nordvpn",
  "microsoft-365",
  "windows",
  "veo3",
  "suno",
  "dreamina",
  "prime-video",
  "pixverse",
  "krea",
  "aws",
  "tradingview",
  "iqiyi",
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
  "api-gpt",
  "qwen-api",
  "gamma",
  "freepik",
  "autodesk",
  "duolingo",
  "quizlet",
  "scribd",
  "proton",
  "surfshark",
  "expressvpn",
  "crunchyroll",
  "zoom",
  "linkedin",
  "outlook",
  "openart",
  "higgsfield",
  "domoai",
  "akool",
  "apple-music",
  "vieon",
  "galaxy-play",
  "driver-booster",
] as const;

export function getOrbitRows(apps: readonly App[]): {
  primary: App[];
  secondary: App[];
} {
  const activeCatalogApps = apps.filter((app) => app.status !== "draft");
  const bySlug = new Map(activeCatalogApps.map((app) => [app.slug, app]));
  const seenIds = new Set<string>();

  const pickUnique = (slugs: readonly string[]): App[] => {
    const picked: App[] = [];
    for (const slug of slugs) {
      const entry = bySlug.get(slug);
      if (entry && !seenIds.has(entry.id)) {
        seenIds.add(entry.id);
        picked.push(entry);
      }
    }
    return picked;
  };

  const primary = pickUnique(curatedOrbitSlugsRow1);
  const secondary = pickUnique(curatedOrbitSlugsRow2);

  // Include all remaining active/in-stock & newly added apps evenly across both opposing rows
  const uncurated = activeCatalogApps
    .filter((app) => !seenIds.has(app.id))
    .toSorted((left, right) => {
      const leftInStock = hasAppOrderableOffer(left);
      const rightInStock = hasAppOrderableOffer(right);
      if (leftInStock !== rightInStock) return leftInStock ? -1 : 1;
      return getFeaturedPopularityRank(left) - getFeaturedPopularityRank(right);
    });

  for (let index = 0; index < uncurated.length; index += 1) {
    if (index % 2 === 0) primary.push(uncurated[index]);
    else secondary.push(uncurated[index]);
  }

  return {
    primary,
    secondary,
  };
}

export const quickPickSlugs = [
  "chatgpt",
  "claude",
  "gemini",
  "antigravity",
  "deepseek-api",
] as const;

export const editorialMostUsedSlugs = [
  "chatgpt",
  "claude",
  "gemini",
  "antigravity",
  "cursor",
  "deepseek-api",
  "canva",
  "shahid-vip",
  "netflix",
  "youtube",
  "capcut",
] as const;

const searchTypewriterOrder = [
  ...editorialMostUsedSlugs,
  "codex-api",
  "prime-video",
  "midjourney",
  "elevenlabs",
  "perplexity",
  "grok",
  "spotify",
  "proton",
  "nordvpn",
  "adobe",
  "figma",
  "notion",
  "microsoft-365",
  "pixverse",
  "krea",
  "openart",
  "kling",
  "aws",
  "zoom",
  "duolingo",
  "tradingview",
  "iqiyi",
] as const;

export function getSearchSuggestionApps(apps: readonly App[]): App[] {
  const bySlugOrAlias = new Map<string, App>();
  for (const app of apps) {
    if (app.status === "draft") continue;
    bySlugOrAlias.set(app.slug, app);
    for (const alias of app.aliases ?? []) {
      bySlugOrAlias.set(alias, app);
    }
  }
  const picked: App[] = [];
  const pickedIds = new Set<string>();
  for (const slug of searchTypewriterOrder) {
    const entry = bySlugOrAlias.get(slug);
    if (entry && !pickedIds.has(entry.id)) {
      pickedIds.add(entry.id);
      picked.push(entry);
    }
  }
  for (const app of apps) {
    if (app.status === "draft" || pickedIds.has(app.id)) continue;
    if (!hasAppOrderableOffer(app)) continue;
    if (picked.length >= 40) break;
    pickedIds.add(app.id);
    picked.push(app);
  }
  return picked;
}

export function getEditorialMostUsedApps(apps: readonly App[]): App[] {
  const bySlugOrAlias = new Map<string, App>();
  for (const app of apps) {
    bySlugOrAlias.set(app.slug, app);
    for (const alias of app.aliases ?? []) {
      bySlugOrAlias.set(alias, app);
    }
  }
  const picked: App[] = [];
  const pickedIds = new Set<string>();

  const tryAdd = (candidate: App | undefined) => {
    if (!candidate || candidate.status === "draft") return;
    if (pickedIds.has(candidate.id)) return;
    if (!hasAppOrderableOffer(candidate)) return;
    pickedIds.add(candidate.id);
    picked.push(candidate);
  };

  for (const slug of editorialMostUsedSlugs) {
    tryAdd(bySlugOrAlias.get(slug));
  }

  // If any curated flagship is temporarily out of stock, backfill with other
  // live in-stock popular apps so the homepage roster stays rich and buyable.
  if (picked.length < editorialMostUsedSlugs.length) {
    for (const slug of curatedOrbitSlugsRow1) {
      if (picked.length >= editorialMostUsedSlugs.length) break;
      tryAdd(bySlugOrAlias.get(slug));
    }
  }

  if (picked.length > 0) return picked;

  const fallbackCurated = editorialMostUsedSlugs
    .map((slug) => bySlugOrAlias.get(slug))
    .filter(
      (entry): entry is App => entry !== undefined && entry.status !== "draft",
    );
  return fallbackCurated.length
    ? fallbackCurated
    : apps.filter((app) => app.status !== "draft").slice(0, 9);
}

export type PartitionedAppOffers = {
  orderedOffers: Subscription[];
  availableOrderedOffers: Subscription[];
  outOfStockOrderedOffers: Subscription[];
  hasMixedStockOffers: boolean;
  primaryPoolOffers: Subscription[];
  isApiCreditApp: boolean;
  offerGroups: OfferGroup[];
  hasMultipleGroups: boolean;
};

/**
 * Splits an app's offers into available vs. out-of-stock pools matching the
 * storefront plan selector so both the product modal and checkout stay aligned.
 */
export function partitionAppOffers(app: App | undefined): PartitionedAppOffers {
  const orderedOffers = sortOffersByLowestPrice(app?.subscriptions ?? []);
  const availableOrderedOffers = orderedOffers.filter(
    (offer) => offer.status === "active" && isOfferInStock(offer),
  );
  const outOfStockOrderedOffers = orderedOffers.filter(
    (offer) => !isOfferInStock(offer),
  );
  const hasMixedStockOffers =
    availableOrderedOffers.length > 0 && outOfStockOrderedOffers.length > 0;
  const primaryPoolOffers = hasMixedStockOffers
    ? availableOrderedOffers
    : orderedOffers;
  const isApiCreditApp =
    primaryPoolOffers.length > 0 &&
    primaryPoolOffers.every((offer) => offer.creditValue !== undefined);
  const allSortedOfferGroups = (app?.offerGroups ?? []).toSorted(
    (left, right) => left.order - right.order,
  );
  const offerGroups = allSortedOfferGroups.filter((group) =>
    primaryPoolOffers.some((offer) => offer.groupId === group.id),
  );
  const hasMultipleGroups = offerGroups.length > 1;

  return {
    orderedOffers,
    availableOrderedOffers,
    outOfStockOrderedOffers,
    hasMixedStockOffers,
    primaryPoolOffers,
    isApiCreditApp,
    offerGroups,
    hasMultipleGroups,
  };
}

export function getOffersForGroup(
  partition: PartitionedAppOffers,
  selectedGroupId: string,
): Subscription[] {
  return selectedGroupId === "all" || !partition.hasMultipleGroups
    ? partition.primaryPoolOffers
    : partition.primaryPoolOffers.filter(
        (offer) => offer.groupId === selectedGroupId,
      );
}

export function shouldUseComparisonColumns(
  partition: PartitionedAppOffers,
  visibleOffers: readonly Subscription[],
): boolean {
  return (
    !partition.isApiCreditApp &&
    !partition.hasMultipleGroups &&
    visibleOffers.length >= 2 &&
    visibleOffers.length <= 3 &&
    !visibleOffers.some((offer) => (offer.bulkDiscounts?.length ?? 0) > 0)
  );
}

export function extractOfferApiMeta(
  offer: Subscription,
  locale: StoreLocale,
): {
  accountLabel: string;
  modelsSummary?: string;
} {
  const attr = offer.attributes?.find((a) => a.id === "account-type");
  let accountLabel = attr ? getText(attr.value, locale).trim() : "";
  let modelsSummary: string | undefined;

  for (const feature of offer.features ?? []) {
    const text = getText(feature, locale).trim();
    if (!modelsSummary) {
      const mMatch = text.match(
        /^(?:النماذج المدعومة|Supported models)\s*:\s*(.+)$/i,
      );
      if (mMatch?.[1]) modelsSummary = mMatch[1].trim();
    }
    if (!accountLabel) {
      const aMatch = text.match(
        /^(?:طريقة التفعيل|نوع الحساب|Activation method|Account type)\s*:\s*(.+)$/i,
      );
      if (aMatch?.[1]) accountLabel = aMatch[1].trim();
    }
  }

  if (!accountLabel) {
    accountLabel = m.store_api_credit_key_not_subscription({}, { locale });
  }
  return { accountLabel, modelsSummary };
}
