import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { brandAssets } from "@mulverse/catalog/brands";
import { resolveVisitorDisplayCurrency } from "#lib/config/pricing-config.js";
import {
  getActiveStoreCatalog,
  isCommercialProductionEnvironment,
  isPublicEnvironment,
  resolveActiveStoreCatalog,
} from "./store-mode.js";
import {
  isAllowedReadOnlySupplierPath,
  isSupplierCircuitOpen,
  resolveConfiguredSupplierAccounts,
} from "./suppliers/adapters.js";
import { shouldReadLocalEnv } from "./server-env.js";
import { clearLiveSupplierCache } from "./suppliers/live-sync.js";
import { normalizeAndSanitizeOffer } from "./suppliers/normalizer.js";
import {
  computeLiveOfferQuote,
  resolveLivePricingConfig,
} from "./suppliers/pricing.js";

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
    assert.equal(active.catalog.apps.length, brandAssets.length);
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
    assert.equal(localDev.catalog.apps.length, brandAssets.length);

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
      isAllowedReadOnlySupplierPath(
        "canboso",
        "/api/v2/telegram-buyer/products",
      ),
      true,
    );
    assert.equal(
      isAllowedReadOnlySupplierPath("canboso", "/api/v2/telegram-buyer/orders"),
      false,
    );
    assert.equal(
      isAllowedReadOnlySupplierPath("store_bat", "/api/reseller/products"),
      true,
    );
    assert.equal(
      isAllowedReadOnlySupplierPath("store_bat", "/api/reseller/purchase"),
      false,
    );
    assert.equal(isAllowedReadOnlySupplierPath("scoopy", "/products"), true);
    assert.equal(isAllowedReadOnlySupplierPath("scoopy", "/orders"), false);
  });

  it("applies progressive hybrid pricing with landed cost, floor, cap, and non-eroding launch compare-at", () => {
    const cfg = resolveLivePricingConfig({
      MULVERSE_USD_TO_YER_RATE: "590",
      MULVERSE_DISPLAY_USD_TO_YER_RATE: "590",
      MULVERSE_SAR_TO_YER_RATE: "145",
      MULVERSE_OP_FEE_PERCENT: "3",
      MULVERSE_OP_FEE_FIXED_YER: "0",
      MULVERSE_PROFIT_SCALE: "1",
      MULVERSE_MIN_PROFIT_YER: "300",
      MULVERSE_MAX_PROFIT_YER: "9000",
      MULVERSE_LAUNCH_DISCOUNT_PERCENT: "15",
    });

    assert.equal(cfg.usdToYer, 590);
    assert.equal(cfg.displayUsdToYer, 590);
    assert.equal(cfg.sarToYer, 145);
    assert.equal(cfg.opFeePercent, 3);
    assert.equal(cfg.minNetProfitYer, 300);
    assert.equal(cfg.maxNetProfitYer, 9000);
    assert.equal(cfg.launchDiscountPercent, 15);

    // 1. Small item ($0.50 = 295 YER base, ~304 YER landed): protected by 300 YER min profit floor -> 650 YER sell
    const tiny = computeLiveOfferQuote({
      wholesaleCost: 0.5,
      wholesaleCurrency: "USD",
      config: cfg,
    });
    assert.equal(tiny.pricingTier, "min-profit-floor");
    assert.ok(tiny.netProfitYer >= 300);
    assert.ok(tiny.sellPriceYer >= tiny.minFloorYer);
    assert.ok(tiny.officialPriceYer > tiny.sellPriceYer);

    // 2. Monotonicity across bracket boundaries ($4.95 vs $5.05, $19.95 vs $20.05): zero cliff inversions!
    const pairs = [
      [4.95, 5.05],
      [19.95, 20.05],
      [59.95, 60.05],
    ];
    for (const [low, high] of pairs) {
      const qLow = computeLiveOfferQuote({
        wholesaleCost: low,
        wholesaleCurrency: "USD",
        config: cfg,
      });
      const qHigh = computeLiveOfferQuote({
        wholesaleCost: high,
        wholesaleCurrency: "USD",
        config: cfg,
      });
      assert.ok(
        qLow.sellPriceYer <= qHigh.sellPriceYer,
        `Expected ${low} <= ${high}`,
      );
      assert.ok(qLow.officialPriceYer <= qHigh.officialPriceYer);
    }

    // 3. Mid-tier item ($10) vs Large item ($100): margin % scales down fairly while cash profit scales up
    const mid = computeLiveOfferQuote({
      wholesaleCost: 10,
      wholesaleCurrency: "USD",
      config: cfg,
    });
    const large = computeLiveOfferQuote({
      wholesaleCost: 100,
      wholesaleCurrency: "USD",
      config: cfg,
    });
    assert.equal(mid.pricingTier, "progressive");
    assert.equal(large.pricingTier, "progressive");
    assert.ok(mid.netMarginPercent > large.netMarginPercent);
    assert.ok(large.netProfitYer > mid.netProfitYer);
    assert.ok(large.netProfitYer <= 9000);

    // 4. Very large item ($200): profit capped at maxNetProfitYer (9000 YER + rounding) instead of exploding
    const mega = computeLiveOfferQuote({
      wholesaleCost: 200,
      wholesaleCurrency: "USD",
      config: cfg,
    });
    assert.equal(mega.pricingTier, "profit-cap");
    assert.ok(mega.netProfitYer <= 9050);

    // 5. Unsupported wholesale currency throws instead of silently assuming 1:1 USD
    assert.throws(() =>
      computeLiveOfferQuote({
        wholesaleCost: 100,
        wholesaleCurrency: "JPY",
        config: cfg,
      }),
    );

    // 6. Launch discount disabled (0): officialPrice === sellPrice, discountApplied === false
    const noLaunchCfg = resolveLivePricingConfig({
      MULVERSE_USD_TO_YER_RATE: "590",
      MULVERSE_LAUNCH_DISCOUNT_PERCENT: "0",
    });
    const noPromo = computeLiveOfferQuote({
      wholesaleCost: 10,
      wholesaleCurrency: "USD",
      config: noLaunchCfg,
    });
    assert.equal(noPromo.discountApplied, false);
    assert.equal(noPromo.sellPriceYer, noPromo.officialPriceYer);
  });

  it("detects visitor currency via cookie or Geo-IP with YER as the fallback default", () => {
    const headersFor = (country?: string) =>
      new Headers(country ? { "x-vercel-ip-country": country } : {});

    // No Geo-IP -> YER default
    assert.equal(
      resolveVisitorDisplayCurrency({ headers: headersFor() }).currency,
      "YER",
    );
    // Yemen -> YER
    assert.equal(
      resolveVisitorDisplayCurrency({ headers: headersFor("YE") }).currency,
      "YER",
    );
    // Saudi Arabia -> SAR
    assert.equal(
      resolveVisitorDisplayCurrency({ headers: headersFor("SA") }).currency,
      "SAR",
    );
    // Outside YE/SA -> USD (including AE, US)
    assert.equal(
      resolveVisitorDisplayCurrency({ headers: headersFor("US") }).currency,
      "USD",
    );
    assert.equal(
      resolveVisitorDisplayCurrency({ headers: headersFor("AE") }).currency,
      "USD",
    );
    // User cookie preference overrides Geo-IP
    assert.equal(
      resolveVisitorDisplayCurrency({
        headers: headersFor("US"),
        preferredCurrency: "YER",
      }).currency,
      "YER",
    );
  });

  it("loads local supplier settings only outside deployments and CI", () => {
    assert.equal(shouldReadLocalEnv({ NODE_ENV: "development" }), true);
    for (const env of [
      { NODE_ENV: "production" },
      { VERCEL: "1" },
      { VERCEL_ENV: "preview" },
      { CI: "true" },
      { MULVERSE_STORE_MODE: "production" },
      { MULVERSE_STORE_MODE: "commercial" },
    ])
      assert.equal(shouldReadLocalEnv(env), false);
  });

  it("does not restore withdrawn offers from a published platform catalog", async () => {
    let platformCalls = 0;
    const read = (result: number) =>
      resolveActiveStoreCatalog({
        env: {
          VERCEL_ENV: "production",
          CANBOSO_ACCOUNT_1_KEY: "dummy",
          MULVERSE_PLATFORM_API_URL: "https://platform.example.test",
        },
        fetchImpl: (async (url: RequestInfo | URL) => {
          if (String(url).includes("platform.example.test")) platformCalls++;
          return result === 200
            ? Response.json({ products: [] })
            : new Response(null, { status: result });
        }) as typeof fetch,
        bypassCatalogCache: true,
      });
    for (const status of [200, 403, 401]) {
      assert.equal((await read(status)).isCatalogUnavailable, true);
      assert.equal(platformCalls, 0);
    }
  });

  it("deduplicates supplier logins, trims keys and prefers the primary account", () => {
    const configured = resolveConfiguredSupplierAccounts({
      CANBOSO_ACCOUNT_1_KEY: " primary ",
      CANBOSO_API_KEY: "old",
      CANBOSO_ACCOUNT_2_KEY: "primary",
      CANBOSO_ACCOUNT_4_KEY: "   ",
      STOREBAT_KEY: "primary",
    });
    assert.deepEqual(
      configured.map(({ account }) => account.envKeyName),
      ["CANBOSO_ACCOUNT_1_KEY", "STOREBAT_KEY"],
    );
    assert.equal(
      resolveConfiguredSupplierAccounts({
        CANBOSO_ACCOUNT_1_KEY: "  ",
        CANBOSO_API_KEY: " fallback ",
      })[0].apiKey,
      "fallback",
    );
  });

  it("isolates rotated credentials, revokes unauthorized offers, and publishes forced refreshes", async () => {
    let calls = 0;
    let price = 5;
    let status = 200;
    const fetchImpl = (async () => {
      calls++;
      if (status !== 200) return new Response(null, { status });
      return Response.json({
        products: [
          {
            id: "c",
            name: "ChatGPT Plus 1 Month",
            price: { amount: price, currency: "USD" },
            stock: 10,
          },
        ],
      });
    }) as typeof fetch;
    const read = (key: string, bypassCatalogCache = false) =>
      resolveActiveStoreCatalog({
        env: { VERCEL_ENV: "production", CANBOSO_ACCOUNT_1_KEY: key },
        fetchImpl,
        bypassCatalogCache,
      });
    const first = await read("old-123456");
    price = 12;
    const rotated = await read("new-123456");
    assert.equal(calls, 2);
    const amount = (result: typeof first) =>
      result.catalog.apps.find((app) => app.slug === "chatgpt")
        ?.subscriptions[0]?.price?.amount;
    assert.notEqual(amount(first), amount(rotated));
    price = 18;
    const [refresh, shared] = await Promise.all([
      read("new-123456", true),
      read("new-123456", true),
    ]);
    assert.equal(calls, 3);
    assert.notEqual(amount(refresh), amount(rotated));
    assert.equal(amount(shared), amount(refresh));
    assert.equal(amount(await read("new-123456")), amount(refresh));
    assert.equal(calls, 3);
    status = 401;
    const rejected = await read("new-123456", true);
    assert.equal(rejected.isCatalogUnavailable, true);
    assert.equal(rejected.isCompleteSync, false);
    assert.equal(rejected.suppliersSynced, 0);
    assert.equal(rejected.suppliersConfigured, 1);
    assert.equal(rejected.supplierHealth?.[0]?.status, "http_401");
    assert.equal((await read("new-123456")).isCatalogUnavailable, true);
    assert.equal((await read("new-123456", true)).isCatalogUnavailable, true);
    assert.equal(calls, 4);
    status = 200;
    assert.equal((await read("fixed-123456")).isCompleteSync, true);
    assert.equal(calls, 5);
  });

  it("invalidates other pricing snapshots when a supplier revokes its catalog", async () => {
    let authorized = true;
    let calls = 0;
    const read = (rate: string, bypassCatalogCache = false) =>
      resolveActiveStoreCatalog({
        env: {
          VERCEL_ENV: "production",
          CANBOSO_ACCOUNT_1_KEY: "login",
          MULVERSE_USD_TO_YER_RATE: rate,
        },
        bypassCatalogCache,
        fetchImpl: (async () => {
          calls++;
          return authorized
            ? Response.json({
                products: [
                  {
                    id: "c",
                    name: "ChatGPT Plus 1 Month",
                    price: 5,
                    stock: 10,
                  },
                ],
              })
            : new Response(null, { status: 401 });
        }) as typeof fetch,
      });
    assert.equal((await read("550")).isCatalogUnavailable, false);
    assert.equal((await read("560")).isCatalogUnavailable, false);
    authorized = false;
    assert.equal((await read("550", true)).isCatalogUnavailable, true);
    assert.equal((await read("560")).isCatalogUnavailable, true);
    assert.equal(calls, 3);
  });

  it("reports degraded health when one of three login slots fails", async () => {
    const result = await resolveActiveStoreCatalog({
      env: {
        VERCEL_ENV: "production",
        CANBOSO_ACCOUNT_1_KEY: "one",
        CANBOSO_ACCOUNT_2_KEY: "two",
        STOREBAT_KEY: "store",
      },
      fetchImpl: (async (url: RequestInfo | URL) =>
        String(url).includes("storebat.sarl")
          ? new Response(null, { status: 403 })
          : Response.json({
              products: [
                { id: "c", name: "ChatGPT Plus 1 Month", price: 5, stock: 10 },
              ],
            })) as typeof fetch,
    });
    assert.equal(result.suppliersConfigured, 3);
    assert.equal(result.suppliersSynced, 2);
    assert.equal(result.isCompleteSync, false);
    assert.equal(
      result.supplierHealth?.find((entry) => !entry.ok)?.status,
      "http_403",
    );
  });

  it("clears empty supplier inventories and never restores them after a failed fetch", async () => {
    let status = 200;
    let empty = false;
    const fetchImpl = (async () =>
      status === 200
        ? Response.json({
            products: empty
              ? []
              : [
                  {
                    id: "c",
                    name: "ChatGPT Plus 1 Month",
                    price: 5,
                    stock: 10,
                  },
                ],
          })
        : new Response(null, { status })) as typeof fetch;
    const read = () =>
      resolveActiveStoreCatalog({
        env: { VERCEL_ENV: "production", CANBOSO_ACCOUNT_1_KEY: "dummy" },
        fetchImpl,
        bypassCatalogCache: true,
      });
    assert.equal((await read()).isCompleteSync, true);
    empty = true;
    const cleared = await read();
    assert.equal(cleared.isCatalogUnavailable, true);
    assert.equal(cleared.supplierHealth?.[0]?.status, "empty");
    status = 503;
    const failed = await read();
    assert.equal(failed.isCatalogUnavailable, true);
    assert.equal(failed.supplierHealth?.[0]?.fromCache, false);
    assert.equal(failed.supplierHealth?.[0]?.status, "http_503");
  });

  it("updates fulfillment descriptions when only activation changes", async () => {
    let mode = "manual";
    const read = async () => {
      const result = await resolveActiveStoreCatalog({
        env: { VERCEL_ENV: "production", STOREBAT_KEY: "dummy" },
        bypassCatalogCache: true,
        fetchImpl: (async () =>
          Response.json({
            products: [
              {
                id: "same",
                name: "ChatGPT Plus 1 Month",
                price: 5,
                stock: 10,
                delivery_type: mode,
              },
            ],
          })) as typeof fetch,
      });
      return result.catalog.apps.find((app) => app.slug === "chatgpt")
        ?.subscriptions[0]?.description;
    };
    const previous = await read();
    mode = "activation";
    const refreshed = await read();
    clearLiveSupplierCache();
    assert.ok(refreshed);
    assert.notDeepEqual(previous, refreshed);
    assert.deepEqual(refreshed, await read());
  });

  it("trips per-supplier circuit breaker on 401 auth failure so broken accounts do not stall subsequent syncs", async () => {
    let badAccountCalls = 0;
    const mockFetch = (async (input: string | URL | Request) => {
      const url = String(input);
      if (url.includes("storebat.sarl")) {
        badAccountCalls += 1;
        return new Response("Unauthorized", { status: 401 });
      }
      return new Response(
        JSON.stringify({
          success: true,
          products: [
            {
              productId: "cb-gpt-1m",
              name: "ChatGPT Plus 1 Month",
              price: { amount: 10, currency: "USD" },
              availability: { available: 10 },
            },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    }) as unknown as typeof fetch;

    const env = {
      VERCEL: "1",
      VERCEL_ENV: "production",
      NODE_ENV: "production",
      CANBOSO_ACCOUNT_1_KEY: "cb_ok_key",
      STOREBAT_KEY: "st_bad_key",
    };

    const first = await resolveActiveStoreCatalog({
      hostname: "store.mulverse.com",
      env,
      isDev: false,
      bypassCatalogCache: true,
      fetchImpl: mockFetch,
    });
    assert.equal(first.source, "live-suppliers");
    assert.equal(badAccountCalls, 1);
    assert.equal(isSupplierCircuitOpen("acc-storebat"), true);

    // Second forced sync skips acc-storebat completely without hitting network
    await resolveActiveStoreCatalog({
      hostname: "store.mulverse.com",
      env,
      isDev: false,
      bypassCatalogCache: true,
      fetchImpl: mockFetch,
    });
    assert.equal(badAccountCalls, 1);
  });

  it("syncs directly from configured suppliers without approved-catalog.json, strips supplier leaks, and caches via SWR", async () => {
    let fetchCalls = 0;
    const seenHeaders: Record<string, string | null> = {};

    const mockFetch = (async (
      input: string | URL | Request,
      init?: RequestInit,
    ) => {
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
      if (url.includes("storebat.sarl") || url.includes("batman.sarl")) {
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
      MULVERSE_PROFIT_PERCENT: "40",
      MULVERSE_LAUNCH_DISCOUNT_PERCENT: "25",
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

    assert.equal(first.catalog.apps.length, brandAssets.length);
    const liveSlugs = first.catalog.apps
      .filter((a) => a.subscriptions.length > 0)
      .map((a) => a.slug)
      .sort();
    assert.deepEqual(liveSlugs, ["chatgpt", "claude"]);

    // Verify compareAtPrice is emitted for discounted >=$2 offers
    const chatgptSub = first.catalog.apps.find((a) => a.slug === "chatgpt")
      ?.subscriptions[0];
    assert.ok(chatgptSub?.compareAtPrice);
    assert.ok(
      (chatgptSub?.compareAtPrice?.amount ?? 0) >
        (chatgptSub?.price?.amount ?? 0),
    );

    // Verify obfuscated supplier codes (mulverse-XX) are attached while real supplier names, domains, keys, and Telegram links are never leaked
    const serialized = JSON.stringify(first.catalog);
    const serializedLower = serialized.toLowerCase();
    assert.equal(serialized.includes("mulverse-DL"), true);
    assert.equal(serialized.includes("mulverse-ST"), true);
    assert.equal(serializedLower.includes("canboso"), false);
    assert.equal(serializedLower.includes("storebat"), false);
    assert.equal(serializedLower.includes("batman.sarl"), false);
    assert.equal(serializedLower.includes("storebat.sarl"), false);
    assert.equal(serializedLower.includes("cb_live_secret_1"), false);
    assert.equal(serializedLower.includes("sb_live_secret_2"), false);
    assert.equal(serializedLower.includes("t.me/"), false);
    assert.equal(serializedLower.includes("api test product"), false);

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
    assert.equal(
      second.catalog.apps.find((a) => a.slug === "chatgpt")?.subscriptions[0]
        ?.price?.currency,
      "SAR",
    );
  });

  it("retains per-supplier last-known-good offers when one supplier fails on refresh so products never disappear", async () => {
    clearLiveSupplierCache();
    let failCanboso = false;

    const flakyFetch = (async (input: string | URL | Request) => {
      const url = String(input);
      if (url.includes("canboso.com")) {
        if (failCanboso) {
          return new Response("Gateway Timeout", { status: 504 });
        }
        return new Response(
          JSON.stringify({
            products: [
              {
                id: "cb-gpt-1",
                name: "ChatGPT Plus 1 Month",
                description: "Personal upgrade",
                price: 5.0,
                stock: 10,
              },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }
      if (url.includes("storebat.sarl") || url.includes("batman.sarl")) {
        return new Response(
          JSON.stringify({
            products: [
              {
                id: "sb-claude-1",
                name: "Claude Pro 1 Month",
                description: "Private account",
                price: 8.0,
                stock: 6,
              },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }
      return new Response("Not Found", { status: 404 });
    }) as unknown as typeof fetch;

    const prodEnv = {
      VERCEL_ENV: "production",
      CANBOSO_ACCOUNT_1_KEY: "cb_retain_key_1",
      STOREBAT_KEY: "sb_retain_key_2",
    };

    const first = await resolveActiveStoreCatalog({
      hostname: "store.mulverse.com",
      env: prodEnv,
      isDev: false,
      fetchImpl: flakyFetch,
      bypassCatalogCache: true,
    });
    assert.deepEqual(
      first.catalog.apps
        .filter((a) => a.subscriptions.length > 0)
        .map((a) => a.slug)
        .sort(),
      ["chatgpt", "claude"],
    );
    assert.equal(first.suppliersSynced, 2);
    assert.equal(first.isCompleteSync, true);

    // Next sync: Canboso returns 504 while StoreBat succeeds -> Canboso's ChatGPT MUST remain retained!
    failCanboso = true;
    const second = await resolveActiveStoreCatalog({
      hostname: "store.mulverse.com",
      env: prodEnv,
      isDev: false,
      fetchImpl: flakyFetch,
      bypassCatalogCache: true,
    });
    assert.deepEqual(
      second.catalog.apps
        .filter((a) => a.subscriptions.length > 0)
        .map((a) => a.slug)
        .sort(),
      ["chatgpt", "claude"],
    );
    assert.equal(second.suppliersSynced, 1);
    assert.equal(second.isCompleteSync, false);
    assert.equal(
      second.catalog.apps.find((app) => app.slug === "chatgpt")
        ?.subscriptions[0]?.status,
      "unavailable",
    );
    const canbosoHealth = second.supplierHealth?.find(
      (s) => s.code === "mulverse-DL",
    );
    assert.equal(canbosoHealth?.ok, false);
    assert.equal(canbosoHealth?.fromCache, true);
  });

  it("syncs AIToolify Studio and preserves distinct out-of-stock plans alongside active plans", async () => {
    clearLiveSupplierCache();
    const oosMockFetch = (async (input: string | URL | Request) => {
      const url = String(input);
      if (url.includes("canboso.com")) {
        return new Response(
          JSON.stringify({
            success: true,
            products: [
              {
                productId: "cb-gpt-plus",
                name: "ChatGPT Plus 1 Month Private Account",
                description: "Instant account",
                price: { amount: 10, currency: "USD" },
                availability: { available: 5 },
              },
              {
                productId: "cb-gpt-pro-oos",
                name: "ChatGPT Pro 1 Month Private Account",
                description: "Currently out of stock",
                price: { amount: 100, currency: "USD" },
                availability: { available: 0 },
              },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }
      if (url.includes("storebat.sarl")) {
        return new Response(
          JSON.stringify({
            products: [
              {
                id: "st-gpt-plus-dup-oos",
                name: "ChatGPT Plus 1 Month Private Account",
                price: 12,
                currency: "USD",
                stock: 0,
              },
              {
                id: "st-coursera-1y",
                name: "Coursera Premium 12 Months",
                price: 3.5,
                currency: "USD",
                stock: 10,
              },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }
      return new Response("Not Found", { status: 404 });
    }) as unknown as typeof fetch;

    const res = await resolveActiveStoreCatalog({
      hostname: "store.mulverse.com",
      env: {
        VERCEL: "1",
        VERCEL_ENV: "production",
        NODE_ENV: "production",
        CANBOSO_ACCOUNT_2_KEY: "cb_hp_secret",
        STOREBAT_KEY: "st_live_secret",
      },
      isDev: false,
      fetchImpl: oosMockFetch,
      bypassCatalogCache: true,
    });

    assert.equal(res.suppliersSynced, 2);
    const serialized = JSON.stringify(res.catalog);
    assert.equal(serialized.includes("mulverse-HP"), true);
    assert.equal(serialized.includes("mulverse-ST"), true);

    const chatgpt = res.catalog.apps.find((a) => a.slug === "chatgpt");
    assert.ok(chatgpt);
    // Active ChatGPT Plus wins over duplicate OOS ChatGPT Plus, while distinct OOS ChatGPT Pro is preserved at the end
    assert.equal(chatgpt.subscriptions.length, 2);
    assert.equal(
      chatgpt.subscriptions[0]?.stock?.kind !== "out-of-stock",
      true,
    );
    assert.equal(chatgpt.subscriptions[1]?.stock?.kind, "out-of-stock");

    const coursera = res.catalog.apps.find((a) => a.slug === "coursera");
    assert.equal(coursera?.subscriptions.length, 1);
    assert.equal(coursera?.subscriptions[0]?.stock?.kind, "limited");
  });

  it("classifies Proton Unlimited and Canva Admin credential accounts accurately instead of instant codes", () => {
    const proton = normalizeAndSanitizeOffer({
      id: "acc-aitoolify:172",
      supplier_account_id: "acc-aitoolify",
      external_product_id: "172",
      name: "Proton Unlimited Bundles 1 Month FW",
      description:
        "Login: account.proton.me/login Full Mail Access: xxxx@proton.me DO NOT CHANGE MAIL",
      category_hint: "digital",
      wholesale_cost: "2.50",
      wholesale_currency: "USDT",
      reference_retail_price: "3.00",
      stock_kind: "finite",
      stock_quantity: 3,
      is_available: true,
      activation_mode: "unspecified",
      delivery_mode: "digital",
      price_per: 1,
      min_quantity: 1,
      is_excluded: false,
    });
    assert.equal(proton.matchedProductSlug, "proton");
    assert.equal(proton.accountType, "Private Account");
    assert.equal(proton.usageLimitAr, null);
    assert.equal(proton.titleAr.includes("استخدام غير محدود"), false);

    const canvaAdmin = normalizeAndSanitizeOffer({
      id: "acc-prodseller:canva-admin",
      supplier_account_id: "acc-prodseller",
      external_product_id: "canva-admin",
      name: "Canva Pro Admin (500 invitations)",
      description: "Full email access provided Format: Email | Password",
      category_hint: "design",
      wholesale_cost: "1.99",
      wholesale_currency: "USDT",
      stock_kind: "on_demand",
      is_available: true,
      activation_mode: "manual",
      delivery_mode: "instant",
      price_per: 1,
      min_quantity: 1,
      is_excluded: false,
    });
    assert.equal(canvaAdmin.matchedProductSlug, "canva");
    assert.equal(canvaAdmin.accountType, "Admin & Family Account");
  });
});
