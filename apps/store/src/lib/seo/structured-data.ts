import type { App } from "@mulverse/catalog";
import { getText, isOfferOrderable } from "@mulverse/catalog";
import { mulverse } from "@mulverse/content/company";
import {
  defaultStoreOrderConfig,
  formatWhatsappDisplay,
} from "#lib/config/order-config.js";
import {
  buildCanonicalUrl,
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
        "@id": `${cleanOrigin}/#organization`,
        name: mulverse.name,
        alternateName: [
          getText(defaultStoreOrderConfig.whatsapp.businessName, "ar"),
          getText(defaultStoreOrderConfig.whatsapp.businessName, "en"),
        ],
        url: cleanOrigin,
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
        url: cleanOrigin,
        image: ogImageUrl,
        logo: logoUrl,
        currenciesAccepted: "YER, SAR, USD",
        ...(paymentAccepted ? { paymentAccepted } : {}),
        parentOrganization: { "@id": `${cleanOrigin}/#organization` },
      },
      {
        "@type": "WebSite",
        "@id": `${cleanOrigin}/#website`,
        name: storeName,
        url: cleanOrigin,
        inLanguage: locale === "ar" ? "ar" : "en",
        publisher: { "@id": `${cleanOrigin}/#organization` },
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${cleanOrigin}/catalog?q={search_term_string}`,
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
        url: `${cleanOrigin}/catalog?app=${encodeURIComponent(app.slug)}`,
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
        "@id": `${cleanOrigin}/catalog#webpage`,
        url: `${cleanOrigin}/catalog`,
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
            item: `${cleanOrigin}/`,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: m.store_nav_apps({}, { locale }),
            item: `${cleanOrigin}/catalog`,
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
            item: `${cleanOrigin}/`,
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
