import { beforeEach, describe, expect, it } from "bun:test";
import {
  defaultStorePricingConfig,
  resolveStorePricingConfig,
  type StorePricingConfig,
} from "#lib/config/pricing-config.js";
import {
  getCachedCanbosoCatalog,
  invalidateCanbosoCache,
} from "./cache.js";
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
    expect(catalog.isDemo).toBe(false);
    expect(catalog.apps.length).toBe(2);

    const spotify = catalog.apps.find((a) => a.slug === "spotify");
    expect(spotify).toBeDefined();
    expect(spotify?.assets?.logoSvg).toContain("<svg");
    expect(spotify?.subscriptions[0]?.dataOrigin).toBe("confirmed");
    // $10 * 535 = 5350; +10% = 5885; ceil(100) = 5900 YER
    expect(spotify?.subscriptions[0]?.price).toEqual({
      amount: 5900,
      currency: "YER",
    });

    const custom = catalog.apps.find((a) => a.slug === "my-custom-tool");
    expect(custom).toBeDefined();
    // $2 * 535 = 1070; +10% = 1177; ceil(100) = 1200 YER
    expect(custom?.subscriptions[0]?.price).toEqual({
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

    expect(fetchCalls).toBe(1);
    expect(c1.apps.length).toBe(1);
    expect(c2).toBe(c1);
    expect(c3).toBe(c1);

    // Subsequent fresh hit does not trigger another fetch
    const c4 = await getCachedCanbosoCatalog(defaultStorePricingConfig, clientOptions);
    expect(fetchCalls).toBe(1);
    expect(c4).toBe(c1);
  });

  it("allows env overrides for exchange rate and default markup", () => {
    const resolved = resolveStorePricingConfig({
      MULVERSE_USD_TO_YER_RATE: "550",
      MULVERSE_DEFAULT_MARKUP_PERCENT: "12.5",
      MULVERSE_DISPLAY_CURRENCY: "YER",
    });
    expect(resolved.exchangeRates.USD_YER).toBe(550);
    expect(resolved.defaultMarkup).toEqual({ kind: "percent", value: 12.5 });
    expect(resolved.displayCurrency).toBe("YER");
  });

  it("detects visitor country via Geo-IP headers, respects cookie override, and shares raw cache across currencies", async () => {
    const yeConfig = resolveStorePricingConfig(
      {},
      { headers: new Headers({ "x-vercel-ip-country": "YE" }) },
    );
    expect(yeConfig.displayCurrency).toBe("YER");
    expect(yeConfig.visitorCountry).toBe("YE");
    expect(yeConfig.rounding.step).toBe(100);

    const saConfig = resolveStorePricingConfig(
      {},
      { headers: new Headers({ "cf-ipcountry": "SA" }) },
    );
    expect(saConfig.displayCurrency).toBe("SAR");
    expect(saConfig.rounding.step).toBe(1);

    const usConfig = resolveStorePricingConfig(
      {},
      { headers: new Headers({ "x-vercel-ip-country": "US" }) },
    );
    expect(usConfig.displayCurrency).toBe("USD");
    expect(usConfig.rounding.step).toBe(0.01);

    // Explicit cookie preference overrides Geo-IP country
    const overrideConfig = resolveStorePricingConfig(
      {},
      {
        headers: new Headers({ "x-vercel-ip-country": "YE" }),
        preferredCurrency: "USD",
      },
    );
    expect(overrideConfig.displayCurrency).toBe("USD");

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

    expect(fetchCalls).toBe(1);
    expect(yeCatalog.apps[0]?.subscriptions[0]?.price).toEqual({
      amount: 5900,
      currency: "YER",
    });
    // $10 * 3.75 = 37.5 SAR; +10% = 41.25 -> ceil(1) = 42 SAR
    expect(saCatalog.apps[0]?.subscriptions[0]?.price).toEqual({
      amount: 42,
      currency: "SAR",
    });
    // $10 + 10% = $11.00 USD
    expect(usCatalog.apps[0]?.subscriptions[0]?.price).toEqual({
      amount: 11,
      currency: "USD",
    });
  });

  it("maps Canboso Swagger Product schema (availability, promotions, VND, x-buyer-key)", async () => {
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

    expect(capturedUrl).toContain("/api/v2/telegram-buyer/products?key=tgb_swagger_key");
    expect(capturedBuyerKey).toBe("tgb_swagger_key");

    const chatgpt = catalog.apps.find((a) => a.slug === "chatgpt");
    expect(chatgpt).toBeDefined();
    expect(chatgpt?.subscriptions[0]?.stock).toEqual({
      kind: "limited",
      quantity: 60,
    });
    expect(chatgpt?.subscriptions[0]?.bulkDiscounts).toEqual([
      { minQuantity: 3, type: "percent", value: 10 },
    ]);
  });
});
