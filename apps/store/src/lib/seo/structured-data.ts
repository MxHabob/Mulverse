import type { App } from "@mulverse/catalog";
import { getText, isOfferOrderable } from "@mulverse/catalog";
import { mulverse } from "@mulverse/content/company";
import {
  defaultStoreOrderConfig,
  formatWhatsappDisplay,
} from "#lib/config/order-config.js";
import {
  buildCanonicalUrl,
  buildStoreProductUrl,
  STORE_LOGO_IMAGE_PATH,
  STORE_OG_IMAGE_PATH,
} from "#lib/config/site-config.js";
import type { StoreLocale } from "#lib/i18n.js";
import { m } from "#lib/paraglide/messages.js";

/**
 * Serializes a JSON-LD object safely for embedding inside a `<script type="application/ld+json">`
 * tag in Svelte `<svelte:head>` without any risk of script tag breakout.
 */
export function serializeJsonLd(schema: Record<string, unknown>): string {
  return JSON.stringify(schema).replace(/</g, "\\u003c");
}

export function buildJsonLdScriptTag(schema: Record<string, unknown>): string {
  return `<script type="application/ld+json">${serializeJsonLd(schema)}</script>`;
}

export function buildStoreHomeJsonLd(
  origin: string,
  locale: StoreLocale,
): Record<string, unknown> {
  const cleanOrigin = origin.replace(/\/+$/, "");
  const homeUrl = buildCanonicalUrl(cleanOrigin, "/");
  const catalogUrl = buildCanonicalUrl(cleanOrigin, "/catalog");
  const logoUrl = buildCanonicalUrl(cleanOrigin, STORE_LOGO_IMAGE_PATH);
  const ogImageUrl = buildCanonicalUrl(cleanOrigin, STORE_OG_IMAGE_PATH);
  const storeName = getText(
    defaultStoreOrderConfig.whatsapp.businessName,
    locale,
  );
  const description = m.store_description({}, { locale });
  const supportPhone = formatWhatsappDisplay(
    defaultStoreOrderConfig.whatsapp.phoneE164,
  );
  const paymentAccepted = defaultStoreOrderConfig.paymentMethods
    .filter((method) => method.enabled)
    .map((method) => getText(method.name, "en"))
    .join(", ");
  const sameAs = mulverse.socialLinks.map((link) => link.url);

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": "https://www.mulverse.com/#organization",
        name: mulverse.name,
        description: mulverse.description,
        knowsAbout: mulverse.services.map((service) => service.label),
        alternateName: [
          getText(defaultStoreOrderConfig.whatsapp.businessName, "ar"),
          getText(defaultStoreOrderConfig.whatsapp.businessName, "en"),
        ],
        url: "https://www.mulverse.com/",
        logo: {
          "@type": "ImageObject",
          url: logoUrl,
          width: 256,
          height: 256,
        },
        image: ogImageUrl,
        sameAs,
        ...(supportPhone
          ? {
              contactPoint: [
                {
                  "@type": "ContactPoint",
                  contactType: "customer support",
                  telephone: supportPhone,
                  availableLanguage: ["Arabic", "English"],
                },
              ],
            }
          : {}),
      },
      {
        "@type": "OnlineStore",
        "@id": `${cleanOrigin}/#store`,
        name: storeName,
        description,
        url: homeUrl,
        image: ogImageUrl,
        logo: logoUrl,
        currenciesAccepted: "YER, SAR, USD",
        ...(paymentAccepted ? { paymentAccepted } : {}),
        parentOrganization: {
          "@id": "https://www.mulverse.com/#organization",
        },
      },
      {
        "@type": "WebSite",
        "@id": `${cleanOrigin}/#website`,
        name: storeName,
        url: homeUrl,
        inLanguage: locale === "ar" ? "ar" : "en",
        publisher: {
          "@id": "https://www.mulverse.com/#organization",
        },
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${catalogUrl}?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };
}

export function buildCatalogJsonLd(params: {
  origin: string;
  apps: readonly App[];
  locale: StoreLocale;
  pageTitle: string;
  pageDescription: string;
}): Record<string, unknown> {
  const { origin, apps, locale, pageTitle, pageDescription } = params;
  const cleanOrigin = origin.replace(/\/+$/, "");
  const ogImageUrl = buildCanonicalUrl(cleanOrigin, STORE_OG_IMAGE_PATH);
  const homeUrl = buildCanonicalUrl(cleanOrigin, "/");
  const catalogUrl = buildCanonicalUrl(cleanOrigin, "/catalog");

  const itemListElements: Record<string, unknown>[] = [];

  for (const app of apps) {
    if (app.status !== "active") continue;
    const orderablePriced = app.subscriptions.filter(
      (sub) => isOfferOrderable(app, sub) && sub.price && sub.price.amount > 0,
    );
    if (orderablePriced.length === 0) continue;

    const prices = orderablePriced
      .map((sub) => sub.price!.amount)
      .filter((n) => Number.isFinite(n) && n > 0);
    if (prices.length === 0) continue;

    const lowPrice = Math.min(...prices);
    const highPrice = Math.max(...prices);
    const currency = orderablePriced[0].price!.currency.toUpperCase();

    itemListElements.push({
      "@type": "ListItem",
      position: itemListElements.length + 1,
      item: {
        "@type": "Product",
        name: getText(app.name, locale),
        description: getText(app.description, locale),
        url: `${catalogUrl}?app=${encodeURIComponent(app.slug)}`,
        image: ogImageUrl,
        brand: {
          "@type": "Brand",
          name: getText(app.name, "en"),
        },
        offers: {
          "@type": "AggregateOffer",
          lowPrice: String(lowPrice),
          highPrice: String(highPrice),
          priceCurrency: currency,
          offerCount: orderablePriced.length,
          availability: "https://schema.org/InStock",
        },
      },
    });

    if (itemListElements.length >= 24) break;
  }

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${catalogUrl}#webpage`,
        url: catalogUrl,
        name: pageTitle,
        description: pageDescription,
        inLanguage: locale === "ar" ? "ar" : "en",
        isPartOf: { "@id": `${cleanOrigin}/#website` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: getText(
              defaultStoreOrderConfig.whatsapp.businessName,
              locale,
            ),
            item: homeUrl,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: m.store_nav_apps({}, { locale }),
            item: catalogUrl,
          },
        ],
      },
      ...(itemListElements.length > 0
        ? [
            {
              "@type": "ItemList",
              name: pageTitle,
              numberOfItems: itemListElements.length,
              itemListElement: itemListElements,
            },
          ]
        : []),
    ],
  };
}

export function buildProductJsonLd(params: {
  origin: string;
  app: App;
  locale: StoreLocale;
}): Record<string, unknown> {
  const { origin, app, locale } = params;
  const cleanOrigin = origin.replace(/\/+$/, "");
  const productUrl = buildStoreProductUrl(cleanOrigin, app.slug);
  const productId = `${productUrl}#product`;
  const catalogUrl = buildCanonicalUrl(cleanOrigin, "/catalog");
  const homeUrl = buildCanonicalUrl(cleanOrigin, "/");
  const name = getText(app.name, locale);
  const description = getText(app.description, locale);
  const pricesByCurrency = new Map<string, number[]>();

  for (const subscription of app.subscriptions) {
    const price = subscription.price;
    if (
      !price ||
      !Number.isFinite(price.amount) ||
      price.amount <= 0 ||
      !isOfferOrderable(app, subscription)
    ) {
      continue;
    }

    const currency = price.currency.toUpperCase();
    const prices = pricesByCurrency.get(currency) ?? [];
    prices.push(price.amount);
    pricesByCurrency.set(currency, prices);
  }

  const offers = [...pricesByCurrency].map(([currency, prices]) => ({
    "@type": "AggregateOffer",
    url: productUrl,
    priceCurrency: currency,
    lowPrice: String(Math.min(...prices)),
    highPrice: String(Math.max(...prices)),
    offerCount: prices.length,
    availability: "https://schema.org/InStock",
  }));

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${productUrl}#webpage`,
        url: productUrl,
        name,
        description,
        inLanguage: locale === "ar" ? "ar" : "en",
        isPartOf: { "@id": `${cleanOrigin}/#website` },
        mainEntity: { "@id": productId },
      },
      {
        "@type": "Product",
        "@id": productId,
        name,
        description,
        image: buildCanonicalUrl(cleanOrigin, STORE_OG_IMAGE_PATH),
        sku: app.slug,
        brand: {
          "@type": "Brand",
          name: getText(app.name, "en"),
        },
        ...(offers.length > 0 ? { offers } : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: getText(
              defaultStoreOrderConfig.whatsapp.businessName,
              locale,
            ),
            item: homeUrl,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: m.store_nav_apps({}, { locale }),
            item: catalogUrl,
          },
          {
            "@type": "ListItem",
            position: 3,
            name,
            item: productUrl,
          },
        ],
      },
    ],
  };
}

export function buildPolicyPageJsonLd(params: {
  origin: string;
  path: string;
  title: string;
  description: string;
  locale: StoreLocale;
}): Record<string, unknown> {
  const { origin, path, title, description, locale } = params;
  const cleanOrigin = origin.replace(/\/+$/, "");
  const pageUrl = buildCanonicalUrl(cleanOrigin, path);
  const homeUrl = buildCanonicalUrl(cleanOrigin, "/");

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: title,
        description,
        inLanguage: locale === "ar" ? "ar" : "en",
        isPartOf: { "@id": `${cleanOrigin}/#website` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: getText(
              defaultStoreOrderConfig.whatsapp.businessName,
              locale,
            ),
            item: homeUrl,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: title,
            item: pageUrl,
          },
        ],
      },
    ],
  };
}
