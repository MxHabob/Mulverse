import type {
  App,
  Attribute,
  Brand,
  Catalog,
  Category,
  DurationUnit,
  FulfillmentPolicy,
  Stock,
  Subscription,
  Text,
  Warranty,
} from "@mulverse/catalog";
import {
  brandAssets,
  brandCategories,
  type BrandAsset,
} from "@mulverse/catalog/brands";
import { sortOffersByLowestPrice } from "#lib/catalog-helpers.js";
import type {
  CurrencyPriceMatrix,
  StoreDisplayFxRates,
} from "#lib/currency-helpers.js";
import {
  buildLocalApprovedCatalogBundle,
  type LocalApprovedSnapshotFile,
} from "#lib/server/local-approved-catalog.js";

export type PublicStoreAttributeDto = {
  id: string;
  label_ar: string;
  label_en: string;
  value_ar: string;
  value_en: string;
};

export type PublicStorePackageDto = {
  id: string;
  slug: string;
  name_ar: string;
  name_en: string;
  description_ar?: string | null;
  description_en?: string | null;
  duration_value?: number | null;
  duration_unit?: "day" | "month" | "year" | null;
  warranty_kind: string;
  warranty_days?: number | null;
  warranty_label_ar?: string | null;
  warranty_label_en?: string | null;
  activation_mode: string;
  account_type?: string | null;
  delivery_mode?: string | null;
  reliability_note_ar?: string | null;
  reliability_note_en?: string | null;
  credit_amount?: string | null;
  credit_currency?: string | null;
  price_amount: string;
  price_currency: string;
  available: boolean;
  stock_state: string;
  stock_kind?: "finite" | "unlimited" | "on_demand" | "removed" | null;
  available_quantity?: number | null;
  min_quantity?: number;
  max_quantity?: number | null;
  attributes?: PublicStoreAttributeDto[];
  featured: boolean;
  display_order: number;
};

export type PublicStoreProductDto = {
  id: string;
  slug: string;
  brand_slug?: string | null;
  aliases?: string[];
  image_url?: string | null;
  category_id: string;
  product_classification: string;
  name_ar: string;
  name_en: string;
  description_ar: string;
  description_en: string;
  featured: boolean;
  display_order: number;
  packages: PublicStorePackageDto[];
};

export type PublicStoreCategoryDto = {
  id: string;
  name_ar: string;
  name_en: string;
  kind: string;
  order: number;
};

export type PublishedStoreCatalogDto = {
  available: boolean;
  snapshot_version?: number | null;
  published_at?: string | null;
  categories: PublicStoreCategoryDto[];
  products: PublicStoreProductDto[];
};

export type PlatformCatalogFetchResult =
  | {
      status: "published";
      catalog: Catalog;
      snapshotVersion: number;
      publishedAt?: string;
      fxRates?: StoreDisplayFxRates;
      currencyMatrix?: CurrencyPriceMatrix;
    }
  | { status: "unpublished" }
  | { status: "unconfigured" }
  | { status: "error"; message: string };

const brandByKey = new Map<string, BrandAsset>();
for (const entry of brandAssets) {
  brandByKey.set(entry.slug.toLowerCase(), entry);
  brandByKey.set(entry.id.toLowerCase(), entry);
  for (const alias of entry.aliases ?? []) {
    const key = alias.trim().toLowerCase();
    if (key && !brandByKey.has(key)) {
      brandByKey.set(key, entry);
    }
  }
}

const categoryById = new Map<string, Category>();
for (const cat of brandCategories) {
  categoryById.set(cat.id.toLowerCase(), cat);
}

function findMatchingBrand(
  product: PublicStoreProductDto,
): BrandAsset | undefined {
  const keys = [product.brand_slug, product.slug, ...(product.aliases ?? [])];
  for (const raw of keys) {
    const key = raw?.trim().toLowerCase();
    if (!key) continue;
    const found = brandByKey.get(key);
    if (found) return found;
  }
  return undefined;
}

function buildFallbackBrand(nameEn: string): Brand {
  const words = nameEn.trim().split(/\s+/).filter(Boolean);
  const monogram =
    words.length >= 2
      ? `${words[0][0] ?? "M"}${words[1][0] ?? "V"}`.toUpperCase()
      : nameEn.trim().slice(0, 2).toUpperCase() || "MV";
  return {
    monogram,
    background: "#18181B",
    foreground: "#FAFAFA",
  };
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function buildMonogramSvg(brand: Brand): string {
  const letters = escapeXml((brand.monogram || "MV").slice(0, 3).toUpperCase());
  const bg = escapeXml(brand.background || "#18181B");
  const fg = escapeXml(brand.foreground || "#FAFAFA");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none"><rect width="64" height="64" rx="16" fill="${bg}"/><text x="32" y="38" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="22" font-weight="700" fill="${fg}">${letters}</text></svg>`;
}

function parsePositiveDecimal(
  raw: string | null | undefined,
): number | undefined {
  if (!raw) return undefined;
  const parsed = Number(raw.trim());
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

function mapActivationText(mode: string): Text | undefined {
  switch (mode) {
    case "account":
      return { ar: "حساب جاهز للتسليم", en: "Ready-to-use account" };
    case "slot":
      return { ar: "ملف شخصي مخصص ضمن اشتراك", en: "Dedicated profile / slot" };
    case "account_upgrade":
      return {
        ar: "ترقية على حسابك الشخصي",
        en: "Upgrade on your own account",
      };
    case "email_service":
      return {
        ar: "تفعيل عبر البريد الإلكتروني",
        en: "Email-based activation",
      };
    case "license_key":
      return {
        ar: "مفتاح ترخيص رقمي أصلي",
        en: "Official license / redeem key",
      };
    case "instant_code":
      return {
        ar: "كود رقمي للتسليم الفوري",
        en: "Instant digital redeem code",
      };
    case "token_topup":
      return { ar: "شحن رصيد / مفتاح API", en: "API credit / token top-up" };
    case "manual":
      return {
        ar: "تفعيل يدوي عبر فريق مالفيرس",
        en: "Manual activation by Mulverse team",
      };
    default:
      return undefined;
  }
}

function mapAccountTypeText(raw: string | null | undefined): Text | undefined {
  const trimmed = raw?.trim();
  if (!trimmed) return undefined;
  switch (trimmed.toLowerCase()) {
    case "private":
      return { ar: "حساب خاص مستقل", en: "Private dedicated account" };
    case "shared":
      return {
        ar: "حساب مشترك بملف منفصل",
        en: "Shared account (dedicated profile)",
      };
    case "family":
      return { ar: "دعوة عائلية / جماعية", en: "Family / team invite" };
    case "own_account":
      return { ar: "على حساب العميل", en: "Customer's own account" };
    default:
      return { ar: trimmed, en: trimmed };
  }
}

function mapDeliveryText(
  deliveryMode: string | null | undefined,
  stockState: string,
): Text | undefined {
  const trimmed = deliveryMode?.trim();
  if (trimmed) {
    switch (trimmed.toLowerCase()) {
      case "instant":
      case "auto":
      case "auto_code":
        return {
          ar: "تسليم فوري بعد تأكيد الدفع",
          en: "Fast delivery after payment confirmation",
        };
      case "manual":
      case "manual_whatsapp":
        return {
          ar: "تسليم يدوي عبر واتساب مالفيرس",
          en: "Manual fulfillment via Mulverse WhatsApp",
        };
      case "on_demand":
        return {
          ar: "تجهيز عند الطلب خلال دقائق",
          en: "Fulfilled on demand shortly after confirmation",
        };
      default:
        return { ar: trimmed, en: trimmed };
    }
  }
  if (stockState === "on_demand") {
    return {
      ar: "يُجهّز عند الطلب بعد تأكيد التحويل",
      en: "Prepared on demand after transfer confirmation",
    };
  }
  return undefined;
}

function mapWarranty(pkg: PublicStorePackageDto): Warranty | undefined {
  const kindRaw = (pkg.warranty_kind ?? "none").trim().toLowerCase();
  const label: Text | undefined =
    pkg.warranty_label_ar || pkg.warranty_label_en
      ? {
          ar:
            pkg.warranty_label_ar?.trim() ||
            pkg.warranty_label_en?.trim() ||
            "",
          en:
            pkg.warranty_label_en?.trim() ||
            pkg.warranty_label_ar?.trim() ||
            "",
        }
      : undefined;
  const duration =
    pkg.warranty_days && pkg.warranty_days > 0
      ? { value: pkg.warranty_days, unit: "day" as DurationUnit }
      : undefined;

  if (kindRaw === "none" && !label && !duration) {
    return { kind: "none" };
  }
  if (kindRaw === "full") {
    return { kind: "full", duration, label };
  }
  if (kindRaw === "partial" || kindRaw === "replacement") {
    return { kind: "limited", duration, label };
  }
  return duration
    ? { kind: "limited", duration, label }
    : { kind: "none", label };
}

function mapStock(pkg: PublicStorePackageDto): Stock {
  if (
    !pkg.available ||
    pkg.stock_state === "out_of_stock" ||
    pkg.stock_kind === "removed"
  ) {
    return { kind: "out-of-stock" };
  }
  if (pkg.stock_state === "unlimited" || pkg.stock_kind === "unlimited") {
    return { kind: "unlimited" };
  }
  if (pkg.stock_state === "on_demand" || pkg.stock_kind === "on_demand") {
    return { kind: "available" };
  }
  if (
    pkg.available_quantity !== null &&
    pkg.available_quantity !== undefined &&
    Number.isFinite(pkg.available_quantity)
  ) {
    const qty = Math.max(0, Math.floor(pkg.available_quantity));
    if (qty <= 0) return { kind: "out-of-stock" };
    return { kind: "limited", quantity: qty, lowStockThreshold: 5 };
  }
  return { kind: "available" };
}

function mapPackageToSubscription(
  pkg: PublicStorePackageDto,
): Subscription | null {
  const priceAmount = parsePositiveDecimal(pkg.price_amount);
  const priceCurrency = pkg.price_currency?.trim().toUpperCase();
  if (priceAmount === undefined || !priceCurrency) {
    return null;
  }

  const stock = mapStock(pkg);
  const isOrderable = pkg.available && stock.kind !== "out-of-stock";
  const creditAmount = parsePositiveDecimal(pkg.credit_amount);
  const creditCurrency = pkg.credit_currency?.trim().toUpperCase();
  const activationText = mapActivationText(pkg.activation_mode);
  const deliveryText = mapDeliveryText(pkg.delivery_mode, pkg.stock_state);
  const accountTypeText = mapAccountTypeText(pkg.account_type);
  const reliabilityText: Text | undefined =
    pkg.reliability_note_ar || pkg.reliability_note_en
      ? {
          ar:
            pkg.reliability_note_ar?.trim() ||
            pkg.reliability_note_en?.trim() ||
            "",
          en:
            pkg.reliability_note_en?.trim() ||
            pkg.reliability_note_ar?.trim() ||
            "",
        }
      : undefined;

  const fulfillment: FulfillmentPolicy | undefined =
    activationText || deliveryText || reliabilityText
      ? {
          activation: activationText,
          delivery: deliveryText,
          compensation: reliabilityText,
        }
      : undefined;

  const attributes: Attribute[] = [];
  if (accountTypeText) {
    attributes.push({
      id: "account-type",
      label: { ar: "نوع الحساب", en: "Account Type" },
      value: accountTypeText,
    });
  }
  if (activationText) {
    attributes.push({
      id: "activation",
      label: { ar: "طريقة التفعيل", en: "Activation" },
      value: activationText,
    });
  }
  if (deliveryText) {
    attributes.push({
      id: "delivery",
      label: { ar: "التسليم", en: "Delivery" },
      value: deliveryText,
    });
  }
  if (reliabilityText) {
    attributes.push({
      id: "reliability",
      label: { ar: "الموثوقية", en: "Reliability" },
      value: reliabilityText,
    });
  }
  for (const attr of pkg.attributes ?? []) {
    if (!attr.id || !attr.label_en || !attr.value_en) continue;
    attributes.push({
      id: attr.id,
      label: { ar: attr.label_ar || attr.label_en, en: attr.label_en },
      value: { ar: attr.value_ar || attr.value_en, en: attr.value_en },
    });
  }

  const minQuantity = Math.max(1, Math.floor(pkg.min_quantity ?? 1));
  const configuredMax =
    pkg.max_quantity !== null &&
    pkg.max_quantity !== undefined &&
    pkg.max_quantity >= minQuantity
      ? Math.floor(pkg.max_quantity)
      : undefined;
  const maxQuantity =
    stock.kind === "limited"
      ? configuredMax !== undefined
        ? Math.min(configuredMax, stock.quantity)
        : stock.quantity
      : configuredMax;

  return {
    id: pkg.slug,
    name: {
      ar: pkg.name_ar,
      en: pkg.name_en,
    },
    description:
      pkg.description_ar || pkg.description_en
        ? {
            ar: pkg.description_ar?.trim() || pkg.description_en?.trim() || "",
            en: pkg.description_en?.trim() || pkg.description_ar?.trim() || "",
          }
        : undefined,
    duration:
      pkg.duration_value && pkg.duration_value > 0 && pkg.duration_unit
        ? { value: pkg.duration_value, unit: pkg.duration_unit }
        : undefined,
    price: {
      amount: priceAmount,
      currency: priceCurrency,
    },
    creditValue:
      creditAmount !== undefined && creditCurrency
        ? { amount: creditAmount, currency: creditCurrency }
        : undefined,
    warranty: mapWarranty(pkg),
    stock,
    quantity: {
      min: minQuantity,
      max: maxQuantity,
    },
    attributes: attributes.length > 0 ? attributes : undefined,
    fulfillment,
    status: isOrderable ? "active" : "unavailable",
    featured: Boolean(pkg.featured),
    dataOrigin: "confirmed",
    order: pkg.display_order,
  };
}

/**
 * Pure mapper converting a sanitized `PublishedStoreCatalogDto` from Mulverse Platform
 * into the storefront `@mulverse/catalog` structure while preserving official Mulverse
 * brand SVG logos, colors, URLs, aliases, categories, and offer groups.
 */
export function mapPublishedCatalogToStore(
  payload: PublishedStoreCatalogDto,
): Catalog {
  const apps: App[] = [];
  const usedCategoryIds = new Set<string>();

  for (const prod of payload.products ?? []) {
    const subscriptions = sortOffersByLowestPrice(
      (prod.packages ?? [])
        .map(mapPackageToSubscription)
        .filter((s): s is Subscription => s !== null),
    );

    if (subscriptions.length === 0) continue;

    const matchedBrand = findMatchingBrand(prod);
    const mergedAliases = Array.from(
      new Set(
        [...(matchedBrand?.aliases ?? []), ...(prod.aliases ?? [])].filter(
          (a) => a && a.toLowerCase() !== prod.slug.toLowerCase(),
        ),
      ),
    );
    const mergedSearchTerms = Array.from(
      new Set(
        [
          ...(matchedBrand?.searchTerms ?? []),
          prod.slug,
          prod.name_en,
          prod.name_ar,
          ...mergedAliases,
        ].filter(Boolean),
      ),
    );

    const brandMeta = matchedBrand?.brand ?? buildFallbackBrand(prod.name_en);
    usedCategoryIds.add(prod.category_id);

    const activeOfferGroups =
      matchedBrand?.offerGroups &&
      matchedBrand.offerGroups.length > 0 &&
      subscriptions.some((sub) =>
        matchedBrand.offerGroups?.some((group) => group.id === sub.groupId),
      )
        ? matchedBrand.offerGroups
        : undefined;

    apps.push({
      id: matchedBrand?.id ?? prod.slug,
      slug: prod.slug,
      aliases: mergedAliases.length > 0 ? mergedAliases : undefined,
      name: {
        ar: prod.name_ar,
        en: prod.name_en,
      },
      description: {
        ar: prod.description_ar,
        en: prod.description_en,
      },
      categoryId: prod.category_id,
      status: "active",
      brand: brandMeta,
      offerGroups: activeOfferGroups,
      assets: {
        logoSvg:
          matchedBrand?.logoSvg ??
          (prod.image_url ? undefined : buildMonogramSvg(brandMeta)),
        images: prod.image_url
          ? [
              {
                id: "cover",
                src: prod.image_url,
                alt: { ar: prod.name_ar, en: prod.name_en },
              },
            ]
          : undefined,
      },
      searchTerms: mergedSearchTerms,
      subscriptions,
      featured: Boolean(prod.featured),
      order: prod.display_order,
    });
  }

  apps.sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));

  const categories: Category[] = [];
  const seenCategories = new Set<string>();
  for (const cat of payload.categories ?? []) {
    if (!usedCategoryIds.has(cat.id) || seenCategories.has(cat.id)) continue;
    seenCategories.add(cat.id);
    const preset = categoryById.get(cat.id.toLowerCase());
    categories.push({
      id: cat.id,
      name: { ar: cat.name_ar, en: cat.name_en },
      description: preset?.description,
      accent: preset?.accent ?? "#6366F1",
      kind: cat.kind === "api" ? "api" : "apps",
      order: cat.order ?? preset?.order ?? 100,
    });
  }
  for (const catId of usedCategoryIds) {
    if (seenCategories.has(catId)) continue;
    const preset = categoryById.get(catId.toLowerCase());
    if (preset) {
      categories.push(preset);
    }
  }
  categories.sort((a, b) => a.order - b.order);

  return {
    categories: categories.length > 0 ? categories : brandCategories,
    apps,
    isDemo: false,
  };
}

type CacheEntry = {
  result: PlatformCatalogFetchResult;
  expiresAt: number;
};

const CACHE_TTL_MS = 15_000;
const FETCH_TIMEOUT_MS = 4_000;
const catalogCache = new Map<string, CacheEntry>();
const inflightRequests = new Map<string, Promise<PlatformCatalogFetchResult>>();

export function clearPlatformCatalogCache(): void {
  catalogCache.clear();
  inflightRequests.clear();
}

export async function fetchPublishedPlatformCatalog(options: {
  apiBaseUrl?: string;
  fetchImpl?: typeof fetch;
  bypassCache?: boolean;
  timeoutMs?: number;
}): Promise<PlatformCatalogFetchResult> {
  const baseUrl = options.apiBaseUrl?.trim().replace(/\/+$/, "");
  if (!baseUrl) {
    return { status: "unconfigured" };
  }

  const now = Date.now();
  if (!options.bypassCache) {
    const cached = catalogCache.get(baseUrl);
    if (cached && cached.expiresAt > now) {
      return cached.result;
    }
    const pending = inflightRequests.get(baseUrl);
    if (pending) {
      return pending;
    }
  }

  const fetchFn = options.fetchImpl ?? globalThis.fetch;
  const endpoint = `${baseUrl}/api/v1/public/store/catalog`;

  const requestPromise = (async (): Promise<PlatformCatalogFetchResult> => {
    const controller = new AbortController();
    const timer = setTimeout(
      () => controller.abort(),
      options.timeoutMs ?? FETCH_TIMEOUT_MS,
    );
    try {
      const response = await fetchFn(endpoint, {
        method: "GET",
        headers: { Accept: "application/json" },
        signal: controller.signal,
      });
      if (!response.ok) {
        return {
          status: "error",
          message: `Public catalog API returned HTTP ${response.status}`,
        };
      }
      const payload =
        (await response.json()) as Partial<PublishedStoreCatalogDto>;
      if (
        !payload ||
        payload.available !== true ||
        !Array.isArray(payload.products)
      ) {
        return { status: "unpublished" };
      }

      const richPayload = payload as unknown as LocalApprovedSnapshotFile;
      const hasRichCuratedSchema =
        Boolean(richPayload.fx_rates) ||
        richPayload.products.some(
          (p) =>
            (Array.isArray(p.offer_groups) && p.offer_groups.length > 0) ||
            p.packages?.some(
              (k) => "guide_markdown_ar" in k || "compare_at_price" in k,
            ),
        );

      let catalog: Catalog;
      let fxRates: StoreDisplayFxRates | undefined;
      let currencyMatrix: CurrencyPriceMatrix | undefined;
      if (hasRichCuratedSchema) {
        const bundle = buildLocalApprovedCatalogBundle(richPayload, "YER");
        catalog = bundle.catalog;
        fxRates = bundle.fxRates;
        currencyMatrix = bundle.currencyMatrix;
      } else {
        catalog = mapPublishedCatalogToStore(
          payload as PublishedStoreCatalogDto,
        );
      }
      if (catalog.apps.length === 0) {
        return { status: "unpublished" };
      }

      const result: PlatformCatalogFetchResult = {
        status: "published",
        catalog,
        snapshotVersion: Number(payload.snapshot_version ?? 1),
        publishedAt: payload.published_at ?? undefined,
        fxRates,
        currencyMatrix,
      };
      if (!options.bypassCache) {
        catalogCache.set(baseUrl, {
          result,
          expiresAt: Date.now() + CACHE_TTL_MS,
        });
      }
      return result;
    } catch (err) {
      return {
        status: "error",
        message:
          err instanceof Error
            ? err.message
            : "Failed to fetch published catalog",
      };
    } finally {
      clearTimeout(timer);
      inflightRequests.delete(baseUrl);
    }
  })();

  if (!options.bypassCache) {
    inflightRequests.set(baseUrl, requestPromise);
  }

  return requestPromise;
}
