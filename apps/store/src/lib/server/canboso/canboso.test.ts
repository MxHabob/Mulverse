import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import {
  defaultStorePricingConfig,
  resolveStorePricingConfig,
  type StorePricingConfig,
} from "#lib/config/pricing-config.js";
import {
  getCachedCanbosoCatalog,
  invalidateCanbosoCache,
} from "./cache.js";
import * as canbosoClient from "./client.js";
import { mapCanbosoProductsToCatalog } from "./mapper.js";
import type { CanbosoRawProduct } from "./types.js";

describe("canboso integration", () => {
  beforeEach(() => {
    invalidateCanbosoCache();
  });

  it("maps supplier products to verified brand logos and applies flexible FX pricing", () => {
    const raw: CanbosoRawProduct[] = [
      {
        id: "cb-spotify-1m",
        name: "Spotify Premium 1 Month",
        price: 10,
        currency: "USD",
        durationDays: 30,
        stock: 15,
      },
      {
        id: "cb-custom-tool",
        name: "My Custom Tool",
        price: { amount: 2, currency: "USD" },
        inStock: true,
      },
      {
        id: "cb-hidden",
        name: "Hidden Product",
        price: 5,
        currency: "USD",
      },
    ];

    const config: StorePricingConfig = {
      ...defaultStorePricingConfig,
      displayCurrency: "YER",
      exchangeRates: { USD_YER: 535 },
      defaultMarkup: { kind: "percent", value: 10 },
      rounding: { step: 100, mode: "ceil" },
      productOverrides: {
        "cb-hidden": { enabled: false },
      },
    };

    const catalog = mapCanbosoProductsToCatalog(raw, config);
    assert.equal(catalog.isDemo, false);
    assert.equal(catalog.apps.length, 2);

    const spotify = catalog.apps.find((a) => a.slug === "spotify");
    assert.ok(spotify);
    assert.ok(spotify.assets?.logoSvg?.includes("<svg"));
    assert.equal(spotify.subscriptions[0]?.dataOrigin, "confirmed");
    // $10 * 535 = 5350; +10% = 5885; ceil(100) = 5900 YER
    assert.deepEqual(spotify.subscriptions[0]?.price, {
      amount: 5900,
      currency: "YER",
    });

    const custom = catalog.apps.find((a) => a.slug === "my-custom-tool");
    assert.ok(custom);
    // $2 * 535 = 1070; +10% = 1177; ceil(100) = 1200 YER
    assert.deepEqual(custom.subscriptions[0]?.price, {
      amount: 1200,
      currency: "YER",
    });
  });

  it("deduplicates concurrent requests (single-flight) and serves fresh cache hits", async () => {
    let fetchCalls = 0;
    const mockFetch = (async () => {
      fetchCalls += 1;
      return new Response(
        JSON.stringify({
          data: [
            { id: "p1", name: "Spotify 1M", price: 5, currency: "USD" },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }) as unknown as typeof fetch;

    const clientOptions = {
      apiKey: "tgb_test_key",
      fetchFn: mockFetch,
    };

    const [c1, c2, c3] = await Promise.all([
      getCachedCanbosoCatalog(defaultStorePricingConfig, clientOptions),
      getCachedCanbosoCatalog(defaultStorePricingConfig, clientOptions),
      getCachedCanbosoCatalog(defaultStorePricingConfig, clientOptions),
    ]);

    assert.equal(fetchCalls, 1);
    assert.equal(c1.apps.length, 1);
    assert.equal(c2, c1);
    assert.equal(c3, c1);

    // Subsequent fresh hit does not trigger another fetch
    const c4 = await getCachedCanbosoCatalog(defaultStorePricingConfig, clientOptions);
    assert.equal(fetchCalls, 1);
    assert.equal(c4, c1);
  });

  it("allows env overrides for exchange rate and default markup", () => {
    const resolved = resolveStorePricingConfig({
      MULVERSE_USD_TO_YER_RATE: "550",
      MULVERSE_DEFAULT_MARKUP_PERCENT: "12.5",
      MULVERSE_DISPLAY_CURRENCY: "YER",
    });
    assert.equal(resolved.exchangeRates.USD_YER, 550);
    assert.deepEqual(resolved.defaultMarkup, { kind: "percent", value: 12.5 });
    assert.equal(resolved.displayCurrency, "YER");
  });

  it("detects visitor country via Geo-IP headers, respects cookie override, and shares raw cache across currencies", async () => {
    const yeConfig = resolveStorePricingConfig(
      {},
      { headers: new Headers({ "x-vercel-ip-country": "YE" }) },
    );
    assert.equal(yeConfig.displayCurrency, "YER");
    assert.equal(yeConfig.visitorCountry, "YE");
    assert.equal(yeConfig.rounding?.step, 100);

    const saConfig = resolveStorePricingConfig(
      {},
      { headers: new Headers({ "cf-ipcountry": "SA" }) },
    );
    assert.equal(saConfig.displayCurrency, "SAR");
    assert.equal(saConfig.rounding?.step, 1);

    const usConfig = resolveStorePricingConfig(
      {},
      { headers: new Headers({ "x-vercel-ip-country": "US" }) },
    );
    assert.equal(usConfig.displayCurrency, "USD");
    assert.equal(usConfig.rounding?.step, 0.01);

    // Explicit cookie preference overrides Geo-IP country
    const overrideConfig = resolveStorePricingConfig(
      {},
      {
        headers: new Headers({ "x-vercel-ip-country": "YE" }),
        preferredCurrency: "USD",
      },
    );
    assert.equal(overrideConfig.displayCurrency, "USD");

    // Multi-currency requests share a single upstream API fetch
    let fetchCalls = 0;
    const mockFetch = (async () => {
      fetchCalls += 1;
      return new Response(
        JSON.stringify({
          data: [{ id: "p1", name: "Spotify 1M", price: 10, currency: "USD" }],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }) as unknown as typeof fetch;

    const clientOptions = { apiKey: "tgb_test_key", fetchFn: mockFetch };
    const [yeCatalog, saCatalog, usCatalog] = await Promise.all([
      getCachedCanbosoCatalog(yeConfig, clientOptions),
      getCachedCanbosoCatalog(saConfig, clientOptions),
      getCachedCanbosoCatalog(usConfig, clientOptions),
    ]);

    assert.equal(fetchCalls, 1);
    assert.deepEqual(yeCatalog.apps[0]?.subscriptions[0]?.price, {
      amount: 5900,
      currency: "YER",
    });
    // $10 * 3.75 = 37.5 SAR; +10% = 41.25 -> ceil(1) = 42 SAR
    assert.deepEqual(saCatalog.apps[0]?.subscriptions[0]?.price, {
      amount: 42,
      currency: "SAR",
    });
    // $10 + 10% = $11.00 USD
    assert.deepEqual(usCatalog.apps[0]?.subscriptions[0]?.price, {
      amount: 11,
      currency: "USD",
    });
  });

  it("maps Canboso Swagger Product schema (availability, promotions, VND, x-buyer-key) read-only via headers", async () => {
    let capturedUrl = "";
    let capturedBuyerKey = "";
    const mockFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      capturedUrl = String(input);
      const headers = new Headers(init?.headers);
      capturedBuyerKey = headers.get("x-buyer-key") ?? "";
      return new Response(
        JSON.stringify({
          success: true,
          lang: "en",
          walletCurrency: "USD",
          products: [
            {
              productId: "64f0c0f2b90c2b4c5a123456",
              name: "ChatGPT Plus",
              productType: "account",
              price: { amount: 10, currency: "USD" },
              availability: { available: 60, sold: 40 },
              promotions: [
                { type: "bulk_discount", minQty: 3, percent: 10 },
              ],
              purchaseRequirements: {},
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }) as unknown as typeof fetch;

    const catalog = await getCachedCanbosoCatalog(defaultStorePricingConfig, {
      apiKey: "tgb_swagger_key",
      fetchFn: mockFetch,
    });

    assert.match(capturedUrl, /\/api\/v2\/telegram-buyer\/products$/);
    assert.equal(capturedUrl.includes("key="), false);
    assert.equal(capturedUrl.includes("tgb_swagger_key"), false);
    assert.equal(capturedBuyerKey, "tgb_swagger_key");
    assert.equal("purchaseCanbosoProduct" in canbosoClient, false);

    const chatgpt = catalog.apps.find((a) => a.slug === "chatgpt");
    assert.ok(chatgpt);
    assert.deepEqual(chatgpt.subscriptions[0]?.stock, {
      kind: "limited",
      quantity: 60,
    });
    assert.deepEqual(chatgpt.subscriptions[0]?.bulkDiscounts, [
      { minQuantity: 3, type: "percent", value: 10 },
    ]);
  });
});
