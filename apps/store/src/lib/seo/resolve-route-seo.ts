import type { App, Category } from "@mulverse/catalog";
import { getText } from "@mulverse/catalog";
import {
  formatStoreDuration,
  formatStorePrice,
  formatStoreWarranty,
  resolveOfferDataOrigin,
} from "#lib/catalog-format.js";
import { findStoreApp, sortOffersByLowestPrice } from "#lib/catalog-helpers.js";
import { defaultStoreOrderConfig } from "#lib/config/order-config.js";
import {
  buildCanonicalUrl,
  buildStoreProductUrl,
  STORE_CANONICAL_ORIGIN,
  stripStoreLocale,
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
  buildProductJsonLd,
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
  jsonLd?: Record<string, unknown> | null;
};

export type ResolvedStoreSeo = {
  title: string;
  description: string;
  siteName: string;
  canonicalUrl: string;
  ogUrl: string;
  ogType: "website" | "article" | "product";
  image?: string;
  imageWidth?: number;
  imageHeight?: number;
  imageAlt?: string;
  localeCode: "ar_YE" | "en_US";
  robots: string;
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
  const pathname = stripStoreLocale(url.pathname);
  const siteName = getText(
    defaultStoreOrderConfig.whatsapp.businessName,
    locale,
  );
  const defaultTitle = m.store_title({}, { locale });
  const defaultDescription = m.store_description({}, { locale });
  const isCheckout =
    pathname === "/checkout" || pathname.startsWith("/checkout/");
  const isOrder = pathname === "/order" || pathname.startsWith("/order/");
  const isCatalog = pathname === "/catalog" || pathname.startsWith("/catalog/");
  const slugSegment = pathname.replace(/^\/+|\/+$/g, "");

  let title: string = defaultTitle;
  let description: string = defaultDescription;
  let canonicalUrl = buildCanonicalUrl(cleanOrigin, pathname);
  let ogUrl = canonicalUrl;
  let ogType: ResolvedStoreSeo["ogType"] = "website";
  let productImageAlt: string | undefined;
  const noindex = isPreviewMode || isCheckout || isOrder;
  let jsonLd: Record<string, unknown> | null = null;

  if (pathname === "/") {
    title = defaultTitle;
    description = defaultDescription;
    jsonLd = buildStoreHomeJsonLd(cleanOrigin, locale);
  } else if (isCatalog) {
    const appSlug = url.searchParams.get("app")?.trim();
    const offerId = url.searchParams.get("offer")?.trim();
    const categoryId = url.searchParams.get("category")?.trim();
    const matchedApp = appSlug ? findStoreApp(apps, appSlug) : undefined;
    const matchedOffer =
      matchedApp && offerId
        ? matchedApp.subscriptions.find(
            (sub) => sub.id === offerId && sub.status !== "unavailable",
          )
        : undefined;
    const matchedCategory = categoryId
      ? categories.find((entry) => entry.id === categoryId)
      : undefined;

    if (matchedApp) {
      const appName = getText(matchedApp.name, locale);
      const baseDescription = getText(matchedApp.description, locale);
      canonicalUrl = buildStoreProductUrl(cleanOrigin, matchedApp.slug);
      ogUrl = matchedOffer
        ? buildStoreProductUrl(cleanOrigin, matchedApp.slug, matchedOffer.id)
        : canonicalUrl;
      ogType = "product";
      productImageAlt = appName;

      if (matchedOffer) {
        const offerName = getText(matchedOffer.name, locale);
        title = `${appName} · ${offerName} — ${siteName}`;
        const canDisplayPrice =
          resolveOfferDataOrigin(matchedOffer) === "confirmed" || isPreviewMode;
        const pricePart = canDisplayPrice
          ? formatStorePrice(matchedOffer.price, locale)
          : undefined;
        const durationPart = formatStoreDuration(matchedOffer.duration, locale);
        const warrantyPart =
          resolveOfferDataOrigin(matchedOffer) === "confirmed"
            ? formatStoreWarranty(matchedOffer.warranty, locale)
            : undefined;
        const parts = [
          pricePart,
          durationPart,
          warrantyPart,
          baseDescription,
        ].filter((part): part is string =>
          Boolean(part && part.trim().length > 0),
        );
        description = parts.join(" · ");
      } else {
        title = `${appName} — ${siteName}`;
        description = baseDescription;
      }
    } else if (matchedCategory) {
      title = `${getText(matchedCategory.name, locale)} — ${siteName}`;
      description = matchedCategory.description
        ? getText(matchedCategory.description, locale)
        : m.catalog_description({}, { locale });
      canonicalUrl = `${buildCanonicalUrl(cleanOrigin, "/catalog")}?category=${encodeURIComponent(matchedCategory.id)}`;
      ogUrl = canonicalUrl;
    } else {
      title = m.catalog_title({}, { locale });
      description = m.catalog_description({}, { locale });
    }

    const catalogApps = matchedApp
      ? [matchedApp]
      : matchedCategory
        ? apps.filter((app) => app.categoryId === matchedCategory.id)
        : apps;

    jsonLd = matchedApp
      ? buildProductJsonLd({
          origin: cleanOrigin,
          app: matchedApp,
          locale,
        })
      : buildCatalogJsonLd({
          origin: cleanOrigin,
          apps: catalogApps,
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
  const finalImage = override?.image ?? `${cleanOrigin}/brand/store-og.jpg`;

  return {
    title: finalTitle,
    description: finalDescription,
    siteName,
    canonicalUrl: finalCanonicalUrl,
    ogUrl: finalOgUrl,
    ogType: override?.ogType ?? ogType,
    image: finalImage,
    imageWidth: finalImage ? (override?.imageWidth ?? 1200) : undefined,
    imageHeight: finalImage ? (override?.imageHeight ?? 630) : undefined,
    imageAlt: finalImage
      ? (override?.imageAlt ?? productImageAlt ?? finalTitle)
      : undefined,
    localeCode: locale === "ar" ? "ar_YE" : "en_US",
    robots: finalNoindex
      ? "noindex, nofollow, noarchive"
      : "index, follow, max-image-preview:large, max-snippet:-1",
    jsonLd:
      override && "jsonLd" in override ? (override.jsonLd ?? null) : jsonLd,
  };
}
