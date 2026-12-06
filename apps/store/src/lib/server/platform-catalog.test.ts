import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { defaultStoreOrderConfig } from "#lib/config/order-config.js";
import { evaluateOrderEligibility } from "#lib/order/order-flow.js";
import {
  clearPlatformCatalogCache,
  fetchPublishedPlatformCatalog,
  mapPublishedCatalogToStore,
  type PublishedStoreCatalogDto,
} from "./platform-catalog.js";
import { resolveActiveStoreCatalog } from "./store-mode.js";

const samplePublishedSnapshot: PublishedStoreCatalogDto = {
  available: true,
  snapshot_version: 4,
  published_at: "2026-12-04T05:00:00Z",
  categories: [
    {
      id: "ai",
      name_ar: "أدوات الذكاء الاصطناعي",
      name_en: "AI Tools",
      kind: "apps",
      order: 1,
    },
    {
      id: "music",
      name_ar: "الموسيقى والصوت",
      name_en: "Music & Audio",
      kind: "apps",
      order: 4,
    },
  ],
  products: [
    {
      id: "11111111-1111-1111-1111-111111111111",
      slug: "chatgpt",
      brand_slug: "chatgpt",
      aliases: ["openai-chatgpt"],
      image_url: null,
      category_id: "ai",
      product_classification: "standard_digital",
      name_ar: "ChatGPT Plus",
      name_en: "ChatGPT Plus",
      description_ar: "اشتراك ذكاء اصطناعي احترافي",
      description_en: "Professional AI assistant subscription",
      featured: true,
      display_order: 1,
      packages: [
        {
          id: "22222222-2222-2222-2222-222222222222",
          slug: "plus-1m-private",
          name_ar: "بلس شهر (حساب خاص)",
          name_en: "Plus 1 Month (Private)",
          description_ar: "تفعيل كامل بضمان",
          description_en: "Full warranty activation",
          duration_value: 1,
          duration_unit: "month",
          warranty_kind: "full",
          warranty_days: 30,
          warranty_label_ar: "ضمان 30 يوم كامل",
          warranty_label_en: "Full 30-day warranty",
          activation_mode: "account",
          account_type: "private",
          delivery_mode: "instant",
          reliability_note_ar: "تسليم مستقر ومضمون",
          reliability_note_en: "Stable guaranteed fulfillment",
          credit_amount: null,
          credit_currency: null,
          price_amount: "7750",
          price_currency: "YER",
          available: true,
          stock_state: "in_stock",
          stock_kind: "finite",
          available_quantity: 9,
          min_quantity: 1,
          max_quantity: 3,
          attributes: [
            {
              id: "region",
              label_ar: "المنطقة",
              label_en: "Region",
              value_ar: "عالمي",
              value_en: "Global",
            },
          ],
          featured: true,
          display_order: 1,
        },
        {
          id: "33333333-3333-3333-3333-333333333333",
          slug: "plus-1y-oos",
          name_ar: "بلس سنة (نفد مؤقتاً)",
          name_en: "Plus 1 Year (Sold Out)",
          duration_value: 1,
          duration_unit: "year",
          warranty_kind: "full",
          warranty_days: 365,
          activation_mode: "account_upgrade",
          price_amount: "79000",
          price_currency: "YER",
          available: false,
          stock_state: "out_of_stock",
          stock_kind: "finite",
          available_quantity: 0,
          min_quantity: 1,
          max_quantity: 1,
          featured: false,
          display_order: 2,
        },
      ],
    },
    {
      id: "44444444-4444-4444-4444-444444444444",
      slug: "spotify",
      brand_slug: "spotify",
      aliases: [],
      category_id: "music",
      product_classification: "standard_digital",
      name_ar: "سبوتيفاي",
      name_en: "Spotify",
      description_ar: "موسيقى بلا حدود",
      description_en: "Unlimited music streaming",
      featured: false,
      display_order: 2,
      packages: [
        {
          id: "55555555-5555-5555-5555-555555555555",
          slug: "ind-1m-ondemand",
          name_ar: "فردي شهر (عند الطلب)",
          name_en: "Individual 1 Month (On Demand)",
          duration_value: 1,
          duration_unit: "month",
          warranty_kind: "partial",
          warranty_days: 25,
          activation_mode: "manual",
          delivery_mode: "manual_whatsapp",
          price_amount: "3200",
          price_currency: "YER",
          available: true,
          stock_state: "on_demand",
          stock_kind: "on_demand",
          available_quantity: null,
          min_quantity: 1,
          max_quantity: null,
          featured: false,
          display_order: 1,
        },
        {
          id: "66666666-6666-6666-6666-666666666666",
          slug: "family-unlimited",
          name_ar: "عائلي شهر (متوفر دائماً)",
          name_en: "Family 1 Month (Unlimited)",
          duration_value: 1,
          duration_unit: "month",
          warranty_kind: "full",
          warranty_days: 30,
          activation_mode: "email_service",
          price_amount: "4500",
          price_currency: "YER",
          available: true,
          stock_state: "unlimited",
          stock_kind: "unlimited",
          available_quantity: null,
          min_quantity: 1,
          max_quantity: 5,
          featured: false,
          display_order: 2,
        },
      ],
    },
  ],
};

describe("Phase 4 storefront published catalog integration", () => {
  it("preserves Mulverse SVG brand assets, aliases, stock states, and order eligibility", () => {
    const catalog = mapPublishedCatalogToStore(samplePublishedSnapshot);
    assert.equal(catalog.apps.length, 2);
    assert.equal(catalog.categories.length, 2);

    const chatgpt = catalog.apps.find((a) => a.slug === "chatgpt");
    assert.ok(chatgpt);
    // Preserves official Mulverse ChatGPT SVG brand logo & aliases
    assert.ok(chatgpt.assets?.logoSvg?.includes("<svg"));
    assert.ok(chatgpt.aliases?.includes("openai-chatgpt"));
    assert.equal(chatgpt.subscriptions.length, 2);
    // Unassigned static offerGroups must not hide published Commerce packages in AppDetailsSheet
    assert.equal(chatgpt.offerGroups, undefined);

    const activePkg = chatgpt.subscriptions[0];
    assert.equal(activePkg.id, "plus-1m-private");
    assert.equal(activePkg.dataOrigin, "confirmed");
    assert.deepEqual(activePkg.price, { amount: 7750, currency: "YER" });
    assert.deepEqual(activePkg.stock, {
      kind: "limited",
      quantity: 9,
      lowStockThreshold: 5,
    });
    assert.deepEqual(activePkg.quantity, { min: 1, max: 3 });
    assert.equal(activePkg.status, "active");
    assert.ok(activePkg.attributes?.some((a) => a.id === "account-type"));
    assert.ok(activePkg.attributes?.some((a) => a.id === "region"));

    // Existing Jeeb / Jawali + WhatsApp checkout eligibility succeeds for confirmed in-stock package
    const jeebMethod = defaultStoreOrderConfig.paymentMethods.find(
      (m) => m.id === "jeeb",
    );
    const activeEligibility = evaluateOrderEligibility({
      app: chatgpt,
      offer: activePkg,
      method: jeebMethod,
      config: defaultStoreOrderConfig,
      allowSampleOrders: false,
    });
    assert.equal(activeEligibility.canSubmitFinancialOrder, true);
    assert.equal(activeEligibility.blockReasons.length, 0);

    // Out-of-stock package is blocked cleanly from financial checkout
    const oosPkg = chatgpt.subscriptions[1];
    assert.deepEqual(oosPkg.stock, { kind: "out-of-stock" });
    assert.equal(oosPkg.status, "unavailable");
    const oosEligibility = evaluateOrderEligibility({
      app: chatgpt,
      offer: oosPkg,
      method: jeebMethod,
      config: defaultStoreOrderConfig,
      allowSampleOrders: false,
    });
    assert.equal(oosEligibility.canSubmitFinancialOrder, false);
    assert.ok(oosEligibility.blockReasons.includes("out-of-stock"));

    // Distinguishes on-demand ("available" + delivery policy) vs unlimited ("unlimited")
    const spotify = catalog.apps.find((a) => a.slug === "spotify");
    assert.ok(spotify);
    assert.ok(spotify.assets?.logoSvg?.includes("<svg"));
    assert.deepEqual(spotify.subscriptions[0].stock, { kind: "available" });
    assert.ok(spotify.subscriptions[0].fulfillment?.delivery);
    assert.deepEqual(spotify.subscriptions[1].stock, { kind: "unlimited" });

    // Customer-facing catalog never exposes internal supplier/profit/cost terminology
    const serialized = JSON.stringify(catalog);
    assert.equal(serialized.includes("wholesale"), false);
    assert.equal(serialized.includes("net_profit"), false);
    assert.equal(serialized.includes("canboso"), false);
    assert.equal(serialized.includes("store_bat"), false);

    // Genuinely new custom/manual product without a built-in brand asset receives crisp SVG monogram fallback
    const customCatalog = mapPublishedCatalogToStore({
      available: true,
      snapshot_version: 5,
      categories: [
        {
          id: "productivity",
          name_ar: "الإنتاجية",
          name_en: "Productivity",
          kind: "apps",
          order: 6,
        },
      ],
      products: [
        {
          id: "77777777-7777-7777-7777-777777777777",
          slug: "mulverse-concierge",
          brand_slug: null,
          aliases: [],
          image_url: null,
          category_id: "productivity",
          product_classification: "standard_digital",
          name_ar: "خدمة مالفيرس الخاصة",
          name_en: "Mulverse Concierge",
          description_ar: "إدارة مخصصة",
          description_en: "Managed manual service",
          featured: true,
          display_order: 1,
          packages: [
            {
              id: "88888888-8888-8888-8888-888888888888",
              slug: "vip-code",
              name_ar: "كود فوري",
              name_en: "Instant Code",
              warranty_kind: "full",
              warranty_days: 30,
              activation_mode: "instant_code",
              price_amount: "9500",
              price_currency: "YER",
              available: true,
              stock_state: "on_demand",
              stock_kind: "on_demand",
              min_quantity: 1,
              featured: true,
              display_order: 1,
            },
          ],
        },
      ],
    });
    assert.equal(customCatalog.apps.length, 1);
    assert.ok(customCatalog.apps[0].assets?.logoSvg?.includes("<svg"));
    assert.ok(customCatalog.apps[0].assets?.logoSvg?.includes("MC"));
    assert.ok(customCatalog.apps[0].subscriptions[0].fulfillment?.activation);
  });

  it("loads published snapshot via resolveActiveStoreCatalog and fails closed when unpublished or unreachable", async () => {
    clearPlatformCatalogCache();

    // 1. Published snapshot succeeds in production mode with zero preview/sample fallback
    const publishedFetch: typeof fetch = async (input) => {
      assert.equal(
        String(input),
        "https://api.mulverse.test/api/v1/public/store/catalog",
      );
      return new Response(JSON.stringify(samplePublishedSnapshot), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    };
    const live = await resolveActiveStoreCatalog({
      hostname: "store.mulverse.com",
      env: {
        VERCEL: "1",
        VERCEL_ENV: "production",
        NODE_ENV: "production",
        MULVERSE_PLATFORM_API_URL: "https://api.mulverse.test",
      },
      isDev: false,
      fetchImpl: publishedFetch,
      bypassCatalogCache: true,
    });
    assert.equal(live.isCatalogUnavailable, false);
    assert.equal(live.isPreviewMode, false);
    assert.equal(live.allowSampleOrders, false);
    assert.equal(live.snapshotVersion, 4);
    assert.equal(live.catalog.apps.length, 2);

    // 2. Unpublished snapshot (`available: false`) fails closed in production mode
    const unpublishedFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          available: false,
          snapshot_version: null,
          published_at: null,
          categories: [],
          products: [],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    const unpub = await resolveActiveStoreCatalog({
      hostname: "store.mulverse.com",
      env: {
        VERCEL: "1",
        VERCEL_ENV: "production",
        NODE_ENV: "production",
        MULVERSE_PLATFORM_API_URL: "https://api.mulverse.test",
      },
      isDev: false,
      fetchImpl: unpublishedFetch,
      bypassCatalogCache: true,
    });
    assert.equal(unpub.isCatalogUnavailable, true);
    assert.equal(unpub.catalog.apps.length, 0);

    // 3. Platform API outage fails closed without throwing
    const errorFetch: typeof fetch = async () => {
      throw new Error("ECONNREFUSED");
    };
    const errRes = await fetchPublishedPlatformCatalog({
      apiBaseUrl: "https://api.mulverse.test",
      fetchImpl: errorFetch,
      bypassCache: true,
    });
    assert.equal(errRes.status, "error");
  });
});
