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
} from "./suppliers/adapters.js";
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

  it("applies unified markup with monotonic min-profit floor and launch discount across all price points", () => {
    const cfg = resolveLivePricingConfig({
      MULVERSE_USD_TO_YER_RATE: "590",
      MULVERSE_DISPLAY_USD_TO_YER_RATE: "535",
      MULVERSE_SAR_TO_YER_RATE: "145",
      MULVERSE_PROFIT_PERCENT: "40",
      MULVERSE_MIN_PROFIT_YER: "150",
      MULVERSE_LAUNCH_DISCOUNT_PERCENT: "25",
    });

    assert.equal(cfg.usdToYer, 590);
    assert.equal(cfg.displayUsdToYer, 535);
    assert.equal(cfg.sarToYer, 145);
    assert.equal(cfg.profitPercent, 40);
    assert.equal(cfg.minNetProfitYer, 150);
    assert.equal(cfg.launchDiscountPercent, 25);

    // 1. Very low-cost item ($0.20 = 118 YER at 590): +40% = 165.2 YER, but minNetProfitYer (150) -> 268 YER -> 300 YER
    const tiny = computeLiveOfferQuote({
      wholesaleCost: 0.2,
      wholesaleCurrency: "USD",
      config: cfg,
    });
    assert.equal(tiny.pricingTier, "min-profit-floor");
    assert.equal(tiny.officialMarkupPercent, 40);
    assert.equal(tiny.officialPriceYer, 300);
    assert.equal(tiny.sellPriceYer, 300);
    assert.equal(tiny.discountApplied, false);

    // 2. Previously "micro" boundary ($1.95 vs $2.05): monotonic ordering, no cliff inversion!
    const belowTwo = computeLiveOfferQuote({
      wholesaleCost: 1.95,
      wholesaleCurrency: "USD",
      config: cfg,
    });
    const aboveTwo = computeLiveOfferQuote({
      wholesaleCost: 2.05,
      wholesaleCurrency: "USD",
      config: cfg,
    });
    assert.ok(belowTwo.officialPriceYer <= aboveTwo.officialPriceYer);
    assert.ok(belowTwo.sellPriceYer <= aboveTwo.sellPriceYer);
    assert.equal(belowTwo.discountApplied, true);
    assert.equal(aboveTwo.discountApplied, true);

    // 3. Standard item ($10 USDT = 5900 YER wholesale at 590):
    // +40% = 8260 -> 8300 YER official; -25% = 6225 -> 6250 YER sell
    // Display USD uses displayUsdToYer (535): 6250 / 535 = 11.682 -> 11.70 USD (preserving YER value at 535!)
    const std = computeLiveOfferQuote({
      wholesaleCost: 10,
      wholesaleCurrency: "USD",
      config: cfg,
    });
    assert.equal(std.pricingTier, "standard");
    assert.equal(std.officialMarkupPercent, 40);
    assert.equal(std.discountApplied, true);
    assert.equal(std.baseCostYer, 5900);
    assert.equal(std.officialPriceYer, 8300);
    assert.equal(std.sellPriceYer, 6250);
    assert.equal(std.sellPriceUsd, 11.7);
    assert.ok(std.sellPriceUsd * cfg.displayUsdToYer >= std.sellPriceYer);
    assert.equal(std.discountPercent, 25);

    // 4. Zero-loss safety guard: even if MULVERSE_PROFIT_PERCENT=10 with 25% discount, NEVER sells below +5% net profit or minNetProfitYer
    const lowMarginCfg = resolveLivePricingConfig({
      MULVERSE_USD_TO_YER_RATE: "590",
      MULVERSE_DISPLAY_USD_TO_YER_RATE: "535",
      MULVERSE_SAR_TO_YER_RATE: "145",
      MULVERSE_PROFIT_PERCENT: "10",
      MULVERSE_MIN_PROFIT_YER: "150",
      MULVERSE_LAUNCH_DISCOUNT_PERCENT: "25",
    });
    const protectedQuote = computeLiveOfferQuote({
      wholesaleCost: 10,
      wholesaleCurrency: "USD",
      config: lowMarginCfg,
    });
    assert.ok(protectedQuote.sellPriceYer >= 5900 * 1.05);
    assert.ok(protectedQuote.sellPriceYer <= protectedQuote.officialPriceYer);

    // 5. Launch discount disabled (0): all items sell at exact official prices with zero discount
    const noLaunchCfg = resolveLivePricingConfig({
      MULVERSE_USD_TO_YER_RATE: "590",
      MULVERSE_DISPLAY_USD_TO_YER_RATE: "535",
      MULVERSE_SAR_TO_YER_RATE: "145",
      MULVERSE_PROFIT_PERCENT: "40",
      MULVERSE_MIN_PROFIT_YER: "150",
      MULVERSE_LAUNCH_DISCOUNT_PERCENT: "0",
    });
    const noPromo = computeLiveOfferQuote({
      wholesaleCost: 10,
      wholesaleCurrency: "USD",
      config: noLaunchCfg,
    });
    assert.equal(noPromo.discountApplied, false);
    assert.equal(noPromo.sellPriceYer, 8300);
    assert.equal(noPromo.officialPriceYer, 8300);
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

  it("trips per-supplier circuit breaker on 401 auth failure so broken accounts do not stall subsequent syncs", async () => {
    let badAccountCalls = 0;
    const mockFetch = (async (input: string | URL | Request) => {
      const url = String(input);
      if (url.includes("prodseller.com")) {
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
      PRODSELLER_KEY: "ps_bad_key",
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
    assert.equal(isSupplierCircuitOpen("acc-prodseller"), true);

    // Second forced sync skips acc-prodseller completely without hitting network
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
    assert.equal(first.fxRates.usdToYer, 535);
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

    // Verify obfuscated supplier codes (mulverse-<FIRST><LAST>) are attached while real supplier names, domains, keys, and Telegram links are never leaked
    const serialized = JSON.stringify(first.catalog);
    const serializedLower = serialized.toLowerCase();
    assert.equal(serialized.includes("mulverse-RE"), true);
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
    assert.equal(second.suppliersSynced, 2);
    const canbosoHealth = second.supplierHealth?.find(
      (s) => s.code === "mulverse-RE",
    );
    assert.equal(canbosoHealth?.ok, true);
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
      if (url.includes("aitoolifystudio.io")) {
        return new Response(
          JSON.stringify({
            products: [
              {
                id: "at-gpt-plus-dup-oos",
                name: "ChatGPT Plus 1 Month Private Account",
                your_cost: "11",
                price_usdt: "12",
                stock_quantity: 0,
              },
              {
                id: "at-coursera-1y",
                name: "Coursera Premium 12 Months",
                your_cost: "2.99",
                price_usdt: "3.50",
                stock_quantity: 10,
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
        CANBOSO_ACCOUNT_4_KEY: "cb_novasub_secret",
        AITOOLIFY_KEY: "at_live_secret",
      },
      isDev: false,
      fetchImpl: oosMockFetch,
      bypassCatalogCache: true,
    });

    assert.equal(res.suppliersSynced, 2);
    const serialized = JSON.stringify(res.catalog);
    assert.equal(serialized.includes("mulverse-NL"), true);
    assert.equal(serialized.includes("mulverse-AS"), true);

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
