import type { App, Category } from "@mulverse/catalog";
import { getText } from "@mulverse/catalog";
import { findStoreApp, sortOffersByLowestPrice } from "#lib/catalog-helpers.js";
import { defaultStoreOrderConfig } from "#lib/config/order-config.js";
import {
  buildCanonicalUrl,
  STORE_CANONICAL_ORIGIN,
  STORE_OG_IMAGE_PATH,
} from "#lib/config/site-config.js";
import {
  getStorePolicyDocument,
  type StorePolicySlug,
} from "#lib/content/store-policies.js";
import type { StoreLocale } from "#lib/i18n.js";
import { m } from "#lib/paraglide/messages.js";
import {
  buildCatalogJsonLd,
  buildPolicyPageJsonLd,
  buildStoreHomeJsonLd,
} from "./structured-data.js";

export type StoreSeoOverride = {
  title?: string;
  description?: string;
  canonicalUrl?: string;
  ogUrl?: string;
  ogType?: "website" | "article" | "product";
  image?: string;
  imageWidth?: number;
  imageHeight?: number;
  imageAlt?: string;
  noindex?: boolean;
  keywords?: string;
  jsonLd?: Record<string, unknown> | null;
};

export type ResolvedStoreSeo = {
  title: string;
  description: string;
  siteName: string;
  canonicalUrl: string;
  ogUrl: string;
  ogType: "website" | "article" | "product";
  image: string;
  imageWidth: number;
  imageHeight: number;
  imageAlt: string;
  localeCode: "ar_YE" | "en_US";
  alternateLocaleCode: "ar_YE" | "en_US";
  robots: string;
  keywords: string;
  jsonLd: Record<string, unknown> | null;
};

const POLICY_SLUGS = new Set<StorePolicySlug>([
  "how-to-order",
  "warranty",
  "terms",
  "privacy",
]);

function isPolicySlug(value: string): value is StorePolicySlug {
  return POLICY_SLUGS.has(value as StorePolicySlug);
}

/**
 * Single source of truth for SvelteKit SEO across all routes.
 * Combines route-level defaults, live catalog context (SSR-first), and optional
 * `page.data.seo` overrides so `<SeoHead>` renders once in `+layout.svelte`
 * with zero duplicate `<meta>` tags.
 */
export function resolveStoreRouteSeo(params: {
  url: {
    pathname: string;
    search: string;
    searchParams: Pick<URLSearchParams, "get">;
  };
  locale: StoreLocale;
  siteOrigin?: string;
  isPreviewMode?: boolean;
  apps?: readonly App[];
  categories?: readonly Category[];
  orderApp?: App;
  orderOfferName?: string;
  override?: StoreSeoOverride;
}): ResolvedStoreSeo {
  const {
    url,
    locale,
    siteOrigin = STORE_CANONICAL_ORIGIN,
    isPreviewMode = false,
    apps = [],
    categories = [],
    orderApp,
    orderOfferName,
    override,
  } = params;

  const cleanOrigin = siteOrigin.replace(/\/+$/, "");
  const pathname = url.pathname || "/";
  const siteName = getText(
    defaultStoreOrderConfig.whatsapp.businessName,
    locale,
  );
  const defaultTitle = m.store_title({}, { locale });
  const defaultDescription = m.store_description({}, { locale });
  const defaultImage = buildCanonicalUrl(cleanOrigin, STORE_OG_IMAGE_PATH);
  const defaultKeywords =
    locale === "ar"
      ? "متجر مالفيرس, مالفيرس, اشتراكات رقمية, ChatGPT Plus, Claude Pro, Gemini, Cursor, Canva Pro, Netflix, YouTube Premium, مفاتيح API, اشتراكات الذكاء الاصطناعي, اليمن, السعودية"
      : "Mulverse Store, Mulverse, digital subscriptions, ChatGPT Plus, Claude Pro, Gemini, Cursor, Canva Pro, Netflix, YouTube Premium, developer API keys, AI subscriptions, Yemen, Saudi Arabia";

  const isCheckout = pathname.startsWith("/checkout");
  const isOrder = pathname.startsWith("/order");
  const isCatalog = pathname.startsWith("/catalog");
  const slugSegment = pathname.replace(/^\/+|\/+$/g, "");

  let title: string = defaultTitle;
  let description: string = defaultDescription;
  let canonicalUrl = buildCanonicalUrl(cleanOrigin, pathname);
  let ogUrl = canonicalUrl;
  const noindex = isPreviewMode || isCheckout || isOrder;
  let jsonLd: Record<string, unknown> | null = null;

  if (pathname === "/") {
    title = defaultTitle;
    description = defaultDescription;
    jsonLd = buildStoreHomeJsonLd(cleanOrigin, locale);
  } else if (isCatalog) {
    const appSlug = url.searchParams.get("app")?.trim();
    const categoryId = url.searchParams.get("category")?.trim();
    const matchedApp = appSlug ? findStoreApp(apps, appSlug) : undefined;
    const matchedCategory = categoryId
      ? categories.find((entry) => entry.id === categoryId)
      : undefined;

    if (matchedApp) {
      title = `${getText(matchedApp.name, locale)} — ${siteName}`;
      description = getText(matchedApp.description, locale);
      canonicalUrl = `${cleanOrigin}/catalog?app=${encodeURIComponent(matchedApp.slug)}`;
      ogUrl = canonicalUrl;
    } else if (matchedCategory) {
      title = `${getText(matchedCategory.name, locale)} — ${siteName}`;
      description = matchedCategory.description
        ? getText(matchedCategory.description, locale)
        : m.catalog_description({}, { locale });
      canonicalUrl = `${cleanOrigin}/catalog?category=${encodeURIComponent(matchedCategory.id)}`;
      ogUrl = canonicalUrl;
    } else {
      title = m.catalog_title({}, { locale });
      description = m.catalog_description({}, { locale });
    }

    jsonLd = buildCatalogJsonLd({
      origin: cleanOrigin,
      apps,
      locale,
      pageTitle: title,
      pageDescription: description,
    });
  } else if (isCheckout) {
    const appSlug = url.searchParams.get("app")?.trim();
    const offerId = url.searchParams.get("offer")?.trim();
    const matchedApp = appSlug ? findStoreApp(apps, appSlug) : undefined;
    const orderedOffers = matchedApp
      ? sortOffersByLowestPrice(matchedApp.subscriptions)
      : [];
    const matchedOffer =
      orderedOffers.find((entry) => entry.id === offerId) ?? orderedOffers[0];

    title = matchedApp
      ? `${getText(matchedApp.name, locale)} — ${siteName}`
      : `${m.checkout_title({}, { locale })} — ${siteName}`;
    description = matchedOffer
      ? `${getText(matchedOffer.name, locale)} · ${defaultDescription}`
      : defaultDescription;
    ogUrl = `${canonicalUrl}${url.search}`;
  } else if (isOrder) {
    title = orderApp
      ? `${getText(orderApp.name, locale)} — ${siteName}`
      : defaultTitle;
    description = orderOfferName
      ? `${orderOfferName} · ${defaultDescription}`
      : defaultDescription;
    ogUrl = `${canonicalUrl}${url.search}`;
  } else if (isPolicySlug(slugSegment)) {
    const doc = getStorePolicyDocument(slugSegment, locale);
    title = `${doc.title} — ${siteName}`;
    description = doc.lead;
    jsonLd = buildPolicyPageJsonLd({
      origin: cleanOrigin,
      path: `/${slugSegment}`,
      title: doc.title,
      description: doc.lead,
      locale,
    });
  }

  const finalTitle = override?.title ?? title;
  const finalDescription = override?.description ?? description;
  const finalCanonicalUrl = override?.canonicalUrl ?? canonicalUrl;
  const finalOgUrl = override?.ogUrl ?? ogUrl;
  const finalNoindex = override?.noindex ?? noindex;
  const finalImage = override?.image ?? defaultImage;

  return {
    title: finalTitle,
    description: finalDescription,
    siteName,
    canonicalUrl: finalCanonicalUrl,
    ogUrl: finalOgUrl,
    ogType: override?.ogType ?? "website",
    image: finalImage,
    imageWidth: override?.imageWidth ?? 1200,
    imageHeight: override?.imageHeight ?? 630,
    imageAlt: override?.imageAlt ?? finalTitle,
    localeCode: locale === "ar" ? "ar_YE" : "en_US",
    alternateLocaleCode: locale === "ar" ? "en_US" : "ar_YE",
    robots: finalNoindex
      ? "noindex, nofollow, noarchive"
      : "index, follow, max-image-preview:large, max-snippet:-1",
    keywords: override?.keywords ?? defaultKeywords,
    jsonLd:
      override && "jsonLd" in override ? (override.jsonLd ?? null) : jsonLd,
  };
}
