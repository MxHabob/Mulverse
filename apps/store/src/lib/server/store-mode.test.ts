import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import {
  getActiveStoreCatalog,
  isCommercialProductionEnvironment,
  isPublicEnvironment,
  resolveActiveStoreCatalog,
} from "./store-mode.js";
import { isAllowedReadOnlySupplierPath } from "./suppliers/adapters.js";
import { clearLiveSupplierCache } from "./suppliers/live-sync.js";
import { computeLiveOfferQuote, resolveLivePricingConfig } from "./suppliers/pricing.js";

describe("store environment & direct live supplier sync", () => {
  beforeEach(() => {
    clearLiveSupplierCache();
  });

  it("blocks preview catalog and sample sales in Vercel production", () => {
    const env = {
      VERCEL: "1",
      VERCEL_ENV: "production",
      NODE_ENV: "production",
    };
    assert.equal(isCommercialProductionEnvironment(env), true);
    assert.equal(
      isPublicEnvironment({
        hostname: "store.mulverse.com",
        env,
        isDev: false,
      }),
      true,
    );

    const active = getActiveStoreCatalog({
      hostname: "store.mulverse.com",
      env,
      isDev: false,
    });
    assert.equal(active.isPreviewMode, false);
    assert.equal(active.allowSampleOrders, false);
    assert.equal(active.catalog.apps.length, 151);
  });

  it("blocks selling default/sample plans in Vercel preview and built public environments by default", () => {
    const previewEnv = {
      VERCEL: "1",
      VERCEL_ENV: "preview",
      NODE_ENV: "production",
    };
    assert.equal(isCommercialProductionEnvironment(previewEnv), false);
    assert.equal(
      isPublicEnvironment({
        hostname: "mulverse-git-feat.vercel.app",
        env: previewEnv,
        isDev: false,
      }),
      true,
    );

    const previewResult = getActiveStoreCatalog({
      hostname: "mulverse-git-feat.vercel.app",
      env: previewEnv,
      isDev: false,
    });
    assert.equal(previewResult.isPreviewMode, false);
    assert.equal(previewResult.allowSampleOrders, false);

    const stagingVisualPreview = getActiveStoreCatalog({
      hostname: "staging.mulverse.com",
      env: { ...previewEnv, MULVERSE_STORE_MODE: "preview" },
      isDev: false,
    });
    assert.equal(stagingVisualPreview.isPreviewMode, true);
    assert.equal(stagingVisualPreview.allowSampleOrders, false);

    const builtResult = getActiveStoreCatalog({
      hostname: "localhost",
      env: { NODE_ENV: "production" },
      isDev: false,
    });
    assert.equal(builtResult.isPreviewMode, false);
    assert.equal(builtResult.allowSampleOrders, false);
  });

  it("blocks sample sales on non-loopback hosts even during dev", () => {
    const devTunnel = getActiveStoreCatalog({
      hostname: "demo.trycloudflare.com",
      env: { NODE_ENV: "development" },
      isDev: true,
    });
    assert.equal(devTunnel.isPreviewMode, false);
    assert.equal(devTunnel.allowSampleOrders, false);
  });

  it("allows local loopback preview catalog when running in local dev without supplier keys", () => {
    const localDev = getActiveStoreCatalog({
      hostname: "localhost",
      env: { NODE_ENV: "development" },
      isDev: true,
    });
    assert.equal(localDev.isPreviewMode, true);
    assert.equal(localDev.allowSampleOrders, true);
    assert.equal(localDev.catalog.apps.length, 151);

    const localDevOptOut = getActiveStoreCatalog({
      hostname: "127.0.0.1",
      env: { NODE_ENV: "development", MULVERSE_ALLOW_SAMPLE_ORDERS: "false" },
      isDev: true,
    });
    assert.equal(localDevOptOut.isPreviewMode, true);
    assert.equal(localDevOptOut.allowSampleOrders, false);
  });

  it("fails closed in production when no supplier keys and no Platform API are configured", async () => {
    const resolved = await resolveActiveStoreCatalog({
      hostname: "store.mulverse.com",
      env: {
        VERCEL: "1",
        VERCEL_ENV: "production",
        NODE_ENV: "production",
      },
      isDev: false,
    });
    assert.equal(resolved.source, "unavailable");
    assert.equal(resolved.isPreviewMode, false);
    assert.equal(resolved.allowSampleOrders, false);
    assert.equal(resolved.isCatalogUnavailable, true);
    assert.equal(resolved.catalog.apps.length, 0);
  });

  it("enforces strictly read-only supplier product paths and blocks purchase/order paths", () => {
    assert.equal(
      isAllowedReadOnlySupplierPath("canboso", "/api/v2/telegram-buyer/products"),
      true,
    );
    assert.equal(
      isAllowedReadOnlySupplierPath("canboso", "/api/v2/telegram-buyer/orders"),
      false,
    );
    assert.equal(isAllowedReadOnlySupplierPath("store_bat", "/api/reseller/products"), true);
    assert.equal(isAllowedReadOnlySupplierPath("store_bat", "/api/reseller/purchase"), false);
    assert.equal(isAllowedReadOnlySupplierPath("scoopy", "/products"), true);
    assert.equal(isAllowedReadOnlySupplierPath("scoopy", "/orders"), false);
  });

  it("applies env-driven FX rates and a single unified flat profit percentage accurately", () => {
    const cfg = resolveLivePricingConfig({
      MULVERSE_USD_TO_YER_RATE: "600",
      MULVERSE_SAR_TO_YER_RATE: "150",
      MULVERSE_PROFIT_PERCENT: "10",
    });

    assert.equal(cfg.usdToYer, 600);
    assert.equal(cfg.sarToYer, 150);
    assert.equal(cfg.usdToSar, 4);
    assert.equal(cfg.profitPercent, 10);

    // $10 wholesale -> base 6000 YER + flat 10% profit = 6600 YER
    const quote = computeLiveOfferQuote({
      wholesaleCost: 10,
      wholesaleCurrency: "USD",
      config: cfg,
    });
    assert.equal(quote.baseCostYer, 6000);
    assert.equal(quote.sellPriceYer, 6600);
    assert.equal(quote.sellPriceSar, 44);
    assert.equal(quote.sellPriceUsd, 11);
  });

  it("syncs directly from configured suppliers without approved-catalog.json, strips supplier leaks, and caches via SWR", async () => {
    let fetchCalls = 0;
    const seenHeaders: Record<string, string | null> = {};

    const mockFetch = (async (input: string | URL | Request, init?: RequestInit) => {
      fetchCalls += 1;
      const url = String(input);
      const headers = new Headers(init?.headers);
      if (url.includes("canboso.com")) {
        seenHeaders.canboso = headers.get("x-buyer-key");
        assert.equal(url.includes("key="), false);
        return new Response(
          JSON.stringify({
            success: true,
            products: [
              {
                productId: "cb-gpt-1m",
                name: "ChatGPT Plus 1 Month Private Account",
                description: "Contact @supplier_bot on t.me/fake for support",
                price: { amount: 10, currency: "USD" },
                availability: { available: 25 },
                warranty: "30 days full warranty",
              },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }
      if (url.includes("batman.sarl")) {
        seenHeaders.storebat = headers.get("x-reseller-key");
        return new Response(
          JSON.stringify({
            products: [
              {
                id: "sb-claude-1m",
                name: "Claude Pro 1 Month",
                description: "Official Claude Pro access",
                price_usd: "12",
                stock: 10,
                warranty_days: 30,
                delivery_type: "stock",
              },
              {
                id: "sb-test",
                name: "API Test Product",
                price_usd: "1",
                stock: 5,
                api_test: true,
                delivery_type: "api_test",
              },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }
      return new Response("Not Found", { status: 404 });
    }) as unknown as typeof fetch;

    const prodEnv = {
      VERCEL: "1",
      VERCEL_ENV: "production",
      NODE_ENV: "production",
      CANBOSO_ACCOUNT_1_KEY: "cb_live_secret_1",
      STOREBAT_KEY: "sb_live_secret_2",
      MULVERSE_USD_TO_YER_RATE: "550",
      MULVERSE_SAR_TO_YER_RATE: "140",
      MULVERSE_PROFIT_PERCENT: "10",
    };

    const first = await resolveActiveStoreCatalog({
      hostname: "store.mulverse.com",
      env: prodEnv,
      isDev: false,
      fetchImpl: mockFetch,
    });

    assert.equal(first.source, "live-suppliers");
    assert.equal(first.isPreviewMode, false);
    assert.equal(first.isCatalogUnavailable, false);
    assert.equal(first.suppliersSynced, 2);
    assert.equal(first.fxRates.usdToYer, 550);
    assert.equal(first.fxRates.sarToYer, 140);
    assert.equal(seenHeaders.canboso, "cb_live_secret_1");
    assert.equal(seenHeaders.storebat, "sb_live_secret_2");
    assert.equal(fetchCalls, 2);

    const slugs = first.catalog.apps.map((a) => a.slug).sort();
    assert.deepEqual(slugs, ["chatgpt", "claude"]);

    // Verify strict sanitization: zero supplier names, keys, or Telegram links leaked to customer catalog
    const serialized = JSON.stringify(first.catalog).toLowerCase();
    assert.equal(serialized.includes("canboso"), false);
    assert.equal(serialized.includes("batman.sarl"), false);
    assert.equal(serialized.includes("cb_live_secret_1"), false);
    assert.equal(serialized.includes("sb_live_secret_2"), false);
    assert.equal(serialized.includes("t.me/"), false);
    assert.equal(serialized.includes("api test product"), false);

    // Second request within fresh TTL must hit in-memory SWR cache with zero extra upstream calls
    const second = await resolveActiveStoreCatalog({
      hostname: "store.mulverse.com",
      env: prodEnv,
      isDev: false,
      preferredCurrency: "SAR",
      fetchImpl: mockFetch,
    });
    assert.equal(second.source, "live-suppliers");
    assert.equal(fetchCalls, 2);
    assert.equal(second.visitorCurrency, "SAR");
    assert.equal(second.catalog.apps[0]?.subscriptions[0]?.price?.currency, "SAR");
  });
});
