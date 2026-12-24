import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { type App, type Category, outOfStock } from "@mulverse/catalog";
import { filterAndSortStoreApps } from "#lib/catalog-helpers.js";
import { buildStoreProductUrl } from "#lib/config/site-config.js";
import { getLocalizedStoreHref } from "#lib/i18n.js";
import {
  buildProductSharePayload,
  buildSocialShareLinks,
} from "#lib/share/product-share.js";
import { resolveStoreRouteSeo } from "./resolve-route-seo.js";
import { serializeJsonLd } from "./structured-data.js";

const sampleCategories: Category[] = [
  {
    id: "ai",
    name: { ar: "الذكاء الاصطناعي", en: "AI & Assistants" },
    description: { ar: "أدوات الذكاء الاصطناعي", en: "AI tools and plans" },
    accent: "#6366f1",
    order: 1,
  },
];

const sampleApps: App[] = [
  {
    id: "chatgpt",
    slug: "chatgpt",
    name: { ar: "ChatGPT", en: "ChatGPT" },
    description: {
      ar: "باقات ChatGPT Plus وBusiness",
      en: "ChatGPT Plus & Business plans",
    },
    categoryId: "ai",
    status: "active",
    brand: { monogram: "GP", background: "#111", foreground: "#fff" },
    searchTerms: ["chatgpt"],
    order: 1,
    subscriptions: [
      {
        id: "chatgpt-plus-1m",
        name: { ar: "ChatGPT Plus — شهر واحد", en: "ChatGPT Plus — 1 Month" },
        price: { amount: 4350, currency: "YER" },
        duration: { value: 1, unit: "month" },
        stock: { kind: "available" },
        warranty: { kind: "full" },
        status: "active",
        dataOrigin: "confirmed",
        order: 1,
      },
    ],
  },
];

describe("Single-Layout Store SEO resolver", () => {
  it("keeps internal links language-free while preserving external URLs", () => {
    assert.equal(
      getLocalizedStoreHref("/catalog?app=chatgpt#details", "en"),
      "/catalog?app=chatgpt#details",
    );
    assert.equal(
      getLocalizedStoreHref("/ar/catalog?app=chatgpt", "ar"),
      "/catalog?app=chatgpt",
    );
    assert.equal(
      getLocalizedStoreHref("https://example.com/en/catalog", "en"),
      "https://example.com/en/catalog",
    );
  });

  it("resolves the home route with the default store share image", () => {
    const seo = resolveStoreRouteSeo({
      url: new URL("https://store.mulverse.com/ar"),
      locale: "ar",
      siteOrigin: "https://store.mulverse.com",
      apps: sampleApps,
      categories: sampleCategories,
    });

    assert.equal(seo.canonicalUrl, "https://store.mulverse.com/");
    assert.equal(seo.image, "https://store.mulverse.com/brand/store-og.jpg");
    assert.equal(seo.imageWidth, 1200);
    assert.equal(seo.imageHeight, 630);
    assert.ok(seo.robots.includes("index, follow"));
    assert.ok(seo.jsonLd);
    const serialized = serializeJsonLd(seo.jsonLd!);
    assert.ok(serialized.includes("SearchAction"));
    assert.ok(serialized.includes("OnlineStore"));
    assert.ok(!serialized.includes("</script>"));
  });

  it("resolves dynamic /catalog?app=chatgpt with product title, canonical URL, and Product AggregateOffer JSON-LD", () => {
    const seo = resolveStoreRouteSeo({
      url: new URL(
        "https://store.mulverse.com/ar/catalog?app=chatgpt&utm_source=share",
      ),
      locale: "ar",
      siteOrigin: "https://store.mulverse.com",
      apps: sampleApps,
      categories: sampleCategories,
    });

    assert.equal(seo.title, "ChatGPT — مالفيرس");
    assert.equal(
      seo.canonicalUrl,
      "https://store.mulverse.com/catalog?app=chatgpt",
    );
    assert.equal(seo.ogUrl, seo.canonicalUrl);
    assert.equal(seo.ogType, "product");
    assert.equal(seo.image, "https://store.mulverse.com/brand/store-og.jpg");
    assert.equal(seo.imageAlt, "ChatGPT");
    assert.ok(seo.robots.includes("index, follow"));
    assert.ok(seo.jsonLd);
    const serialized = serializeJsonLd(seo.jsonLd!);
    assert.ok(serialized.includes('"@type":"Product"'));
    assert.ok(serialized.includes("AggregateOffer"));
    assert.ok(serialized.includes("4350"));
    assert.ok(!serialized.includes("mulverse-og-wide.png"));
    assert.ok(!serialized.includes("utm_source"));
  });

  it("marks /checkout and /order as noindex while preserving unique per-product ogUrl for WhatsApp previews", () => {
    const checkoutSeo = resolveStoreRouteSeo({
      url: new URL(
        "https://store.mulverse.com/ar/checkout?app=chatgpt&offer=chatgpt-plus-1m",
      ),
      locale: "ar",
      siteOrigin: "https://store.mulverse.com",
      apps: sampleApps,
      categories: sampleCategories,
    });

    assert.equal(checkoutSeo.title, "ChatGPT — مالفيرس");
    assert.ok(checkoutSeo.description.includes("ChatGPT Plus"));
    assert.equal(checkoutSeo.robots, "noindex, nofollow, noarchive");
    assert.equal(
      checkoutSeo.ogUrl,
      "https://store.mulverse.com/checkout?app=chatgpt&offer=chatgpt-plus-1m",
    );
    assert.equal(checkoutSeo.jsonLd, null);
  });

  it("supports clean page.data.seo overrides for future routes", () => {
    const overridden = resolveStoreRouteSeo({
      url: new URL("https://store.mulverse.com/en/warranty"),
      locale: "en",
      siteOrigin: "https://store.mulverse.com",
      override: {
        title: "Custom Warranty Title",
        description: "Custom description",
        noindex: true,
      },
    });

    assert.equal(overridden.title, "Custom Warranty Title");
    assert.equal(overridden.description, "Custom description");
    assert.equal(overridden.robots, "noindex, nofollow, noarchive");
    assert.ok(overridden.jsonLd);
  });

  it("canonicalizes unknown catalog filters to the clean catalog landing page", () => {
    const seo = resolveStoreRouteSeo({
      url: new URL("https://store.mulverse.com/en/catalog?category=unknown"),
      locale: "en",
      siteOrigin: "https://store.mulverse.com",
      apps: sampleApps,
      categories: sampleCategories,
    });

    assert.equal(seo.canonicalUrl, "https://store.mulverse.com/catalog");
  });

  it("keeps out-of-stock apps visible at the bottom without an availability-only filter", () => {
    const outOfStockApp: App = {
      ...sampleApps[0],
      id: "cursor",
      slug: "cursor",
      name: { ar: "Cursor", en: "Cursor" },
      order: 0,
      subscriptions: [
        {
          ...sampleApps[0].subscriptions[0],
          id: "cursor-pro-1m",
          stock: outOfStock(),
        },
      ],
    };

    const allVisible = filterAndSortStoreApps([outOfStockApp, sampleApps[0]], {
      categories: sampleCategories,
      query: "",
      typeFilter: "all",
      sort: "featured",
      locale: "ar",
    });
    assert.deepEqual(
      allVisible.map((app) => app.id),
      ["chatgpt", "cursor"],
    );
  });

  it("cleans product share URLs, enriches offer-specific OG metadata, and builds clean social share targets without supplier leaks", () => {
    const appWithTwoPlans: App = {
      id: "proton",
      slug: "proton",
      name: { ar: "Proton", en: "Proton" },
      description: {
        ar: "خدمات الأمان والخصوصية من Proton.",
        en: "Proton privacy and security suite.",
      },
      categoryId: "security",
      status: "active",
      brand: { monogram: "PR", background: "#6D4AFF", foreground: "#fff" },
      searchTerms: ["proton"],
      order: 1,
      subscriptions: [
        {
          id: "proton-basic-1m",
          name: { ar: "Proton Basic — 1 شهر", en: "Proton Basic — 1 Month" },
          price: { amount: 1900, currency: "YER" },
          duration: { value: 1, unit: "month" },
          stock: { kind: "available" },
          warranty: { kind: "limited", duration: { value: 25, unit: "day" } },
          status: "active",
          dataOrigin: "confirmed",
          order: 1,
        },
        {
          id: "proton-unlimited-1m",
          name: {
            ar: "Proton Unlimited — 1 شهر واحد",
            en: "Proton Unlimited — 1 Month",
          },
          price: { amount: 2400, currency: "YER" },
          compareAtPrice: { amount: 3150, currency: "YER" },
          duration: { value: 1, unit: "month" },
          stock: { kind: "available" },
          warranty: { kind: "limited", duration: { value: 30, unit: "day" } },
          status: "active",
          dataOrigin: "confirmed",
          attributes: [
            {
              id: "supplier-code",
              label: { ar: "المزود", en: "Provider" },
              value: { ar: "mulverse-HP", en: "mulverse-HP" },
            },
          ],
          order: 2,
        },
      ],
    };

    // Clean canonical & package URL normalization
    assert.equal(
      buildStoreProductUrl(
        "https://store.mulverse.com/ar/catalog?x=1",
        "proton",
        "proton-unlimited-1m",
      ),
      "https://store.mulverse.com/catalog?app=proton&offer=proton-unlimited-1m",
    );
    assert.equal(
      buildStoreProductUrl("https://store.mulverse.com/", "proton"),
      "https://store.mulverse.com/catalog?app=proton",
    );

    // Exact selected offer share payload & zero supplier code leak
    const sharePayload = buildProductSharePayload({
      app: appWithTwoPlans,
      offer: appWithTwoPlans.subscriptions[1],
      includeOffer: true,
      siteOrigin: "https://store.mulverse.com",
      locale: "ar",
    });
    assert.equal(
      sharePayload.url,
      "https://store.mulverse.com/catalog?app=proton&offer=proton-unlimited-1m",
    );
    assert.ok(sharePayload.title.includes("Proton Unlimited"));
    assert.ok(sharePayload.message.includes("2,400"));
    assert.ok(sharePayload.message.includes("24%"));
    assert.ok(!sharePayload.message.includes("mulverse-HP"));

    const socialLinks = buildSocialShareLinks(sharePayload);
    assert.ok(socialLinks.whatsapp.startsWith("https://wa.me/?text="));
    assert.ok(socialLinks.telegram.startsWith("https://t.me/share/url?url="));
    assert.ok(socialLinks.x.startsWith("https://x.com/intent/tweet?url="));
    assert.ok(
      socialLinks.facebook.startsWith(
        "https://www.facebook.com/sharer/sharer.php?u=",
      ),
    );
    const decodedTg = new URL(socialLinks.telegram);
    assert.equal(decodedTg.searchParams.get("url"), sharePayload.url);
    assert.ok(!decodedTg.searchParams.get("text")?.includes("https://"));

    // Crawler SEO enrichment when shared ?offer=... URL is visited
    const offerSeo = resolveStoreRouteSeo({
      url: new URL(
        "https://store.mulverse.com/ar/catalog?app=proton&offer=proton-unlimited-1m&utm_source=whatsapp",
      ),
      locale: "ar",
      siteOrigin: "https://store.mulverse.com",
      apps: [appWithTwoPlans],
      categories: sampleCategories,
    });
    assert.ok(offerSeo.title.includes("Proton Unlimited"));
    assert.ok(offerSeo.description.includes("2,400"));
    assert.equal(
      offerSeo.canonicalUrl,
      "https://store.mulverse.com/catalog?app=proton",
    );
    assert.equal(
      offerSeo.ogUrl,
      "https://store.mulverse.com/catalog?app=proton&offer=proton-unlimited-1m",
    );
  });
});
