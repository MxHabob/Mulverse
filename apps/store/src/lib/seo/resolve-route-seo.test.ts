import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { type App, type Category, outOfStock } from "@mulverse/catalog";
import { filterAndSortStoreApps } from "#lib/catalog-helpers.js";
import { getLocalizedStoreHref } from "#lib/i18n.js";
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

  it("resolves home route with indexable robots, wide OG image, and Organization + WebSite SearchAction JSON-LD", () => {
    const seo = resolveStoreRouteSeo({
      url: new URL("https://store.mulverse.com/ar"),
      locale: "ar",
      siteOrigin: "https://store.mulverse.com",
      apps: sampleApps,
      categories: sampleCategories,
    });

    assert.equal(seo.canonicalUrl, "https://store.mulverse.com/");
    assert.equal(
      seo.image,
      "https://store.mulverse.com/brand/mulverse-og-wide.png",
    );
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
    assert.equal(seo.imageAlt, "ChatGPT");
    assert.ok(seo.robots.includes("index, follow"));
    assert.ok(seo.jsonLd);
    const serialized = serializeJsonLd(seo.jsonLd!);
    assert.ok(serialized.includes('"@type":"Product"'));
    assert.ok(serialized.includes("AggregateOffer"));
    assert.ok(serialized.includes("4350"));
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

  it("filters out-of-stock apps only when inStockOnly is enabled while keeping them at the bottom by default", () => {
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
      inStockOnly: false,
      sort: "featured",
      locale: "ar",
    });
    assert.deepEqual(
      allVisible.map((app) => app.id),
      ["chatgpt", "cursor"],
    );

    const availableOnly = filterAndSortStoreApps(
      [outOfStockApp, sampleApps[0]],
      {
        categories: sampleCategories,
        query: "",
        typeFilter: "all",
        inStockOnly: true,
        sort: "featured",
        locale: "ar",
      },
    );
    assert.deepEqual(
      availableOnly.map((app) => app.id),
      ["chatgpt"],
    );
  });
});
