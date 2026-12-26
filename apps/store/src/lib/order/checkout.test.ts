import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  type App,
  calculateOfferTotal,
  clampOrderQuantity,
  isOfferOrderable,
  type Subscription,
} from "@mulverse/catalog";
import type {
  SignedOrderLinkRequest,
  SignedOrderLinkResponse,
} from "#lib/client/store-client.js";
import { createStoreClient } from "#lib/client/store-client.js";
import { resolveDisplayFxRates } from "#lib/config/pricing-config.js";
import { storeCatalogClient } from "#lib/server/catalog-client.js";
import {
  buildSignedOrderPath,
  extractOrderCurrencyFromUrl,
  verifySignedOrderQuery,
  verifyV3OrderToken,
} from "#lib/server/order-signing.js";
import { POST } from "../../routes/api/order-link/+server.js";
import {
  checkoutTerms,
  orderDetails,
  selectCheckoutOffer,
  submitCheckoutOrder,
} from "./checkout.js";

const offer: Subscription = {
  id: "private-month",
  status: "active",
  order: 1,
  dataOrigin: "confirmed",
  name: { ar: "حساب خاص | شهر", en: "Private | Month" },
  duration: { unit: "month", value: 1 },
  warranty: { kind: "limited", duration: { value: 7, unit: "day" } },
  stock: { kind: "limited", quantity: 8 },
  quantity: { min: 2, step: 3, max: 10 },
  price: { currency: "YER", amount: 3000 },
  attributes: [{ id: "supplier-code", label: "Supplier", value: "mv-A" }],
};
const app: App = {
  id: "example",
  slug: "example",
  name: "Example",
  status: "active",
  order: 1,
  description: "",
  categoryId: "ai",
  searchTerms: [],
  brand: { monogram: "E", background: "#111", foreground: "#fff" },
  subscriptions: [offer],
};
const request: SignedOrderLinkRequest = {
  app: app.slug,
  offer: offer.id,
  qty: 2,
  currency: "YER",
  walletLabel: "A",
  expectedTerms: checkoutTerms(app, offer, calculateOfferTotal(offer, 2)!),
};
const link: SignedOrderLinkResponse = {
  url: "https://example.test/order?k=signed",
  signedPath: "/order?k=signed",
  orderId: "MV-261225-ABCD",
  telegramDispatched: true,
};

describe("checkout selection and stock constraints", () => {
  it("requires a new selection when an explicit plan has disappeared", () => {
    assert.equal(selectCheckoutOffer([offer], null), offer);
    assert.equal(selectCheckoutOffer([offer], offer.id), offer);
    assert.equal(selectCheckoutOffer([offer], "removed"), undefined);
    assert.equal(selectCheckoutOffer([offer], ""), undefined);
    assert.equal(selectCheckoutOffer([], null), undefined);
  });
  it("blocks contradictory limits even with positive stock", () => {
    for (const constrained of [
      { ...offer, quantity: { min: 5, max: 2 } },
      {
        ...offer,
        quantity: { min: 5 },
        stock: { kind: "limited" as const, quantity: 2 },
      },
    ]) {
      assert.equal(isOfferOrderable(app, constrained), false);
      assert.equal(clampOrderQuantity(constrained, 8), 0);
      assert.equal(calculateOfferTotal(constrained, 8), undefined);
    }
  });
  it("applies quantity increments after bounding the request to stock", () => {
    const stepped = {
      ...offer,
      stock: { kind: "limited" as const, quantity: 7 },
    };
    assert.equal(clampOrderQuantity(stepped, 100), 5);
    assert.equal(clampOrderQuantity(stepped, 1), 2);
    assert.equal(clampOrderQuantity(offer, 8), 8);
  });
  it("rejects an unavailable quantity or changed terms before issuing an order", async () => {
    const original = storeCatalogClient.resolveActiveCatalog;
    const originalVercel = process.env.VERCEL_ENV;
    const originalKey = process.env.MULVERSE_ORDER_SIGNING_SECRET;
    process.env.VERCEL_ENV = "preview";
    process.env.MULVERSE_ORDER_SIGNING_SECRET = "isolated-local-test-only";
    const originalBot = process.env.MULVERSE_TELEGRAM_BOT_TOKEN;
    process.env.MULVERSE_TELEGRAM_BOT_TOKEN = "";
    let current = offer;
    let forcedRefresh = false;
    storeCatalogClient.resolveActiveCatalog = async (options) => {
      forcedRefresh = options.bypassCatalogCache === true;
      return {
        catalog: {
          categories: [],
          apps: [{ ...app, subscriptions: [current] }],
        },
        source: "live-suppliers",
        isPreviewMode: false,
        allowSampleOrders: false,
        isCatalogUnavailable: false,
        fxRates: resolveDisplayFxRates({}),
        visitorCurrency: "YER",
        currencyMatrix: {},
      };
    };
    async function post(body: unknown) {
      const url = new URL("https://example.test/api/order-link");
      return await POST({
        url,
        request: new Request(url, {
          method: "POST",
          body: JSON.stringify(body),
        }),
      } as Parameters<typeof POST>[0]);
    }
    try {
      assert.equal((await post(null)).status, 400);
      assert.equal(
        (await post({ ...request, dispatch: true, expectedTerms: undefined }))
          .status,
        409,
      );
      assert.equal(
        (await post({ ...request, currency: "invalid" })).status,
        400,
      );
      assert.equal((await post({ ...request, qty: 1.1 })).status, 400);
      assert.equal((await post({ ...request, qty: 4 })).status, 409);
      assert.equal((await post({ ...request, qty: 20 })).status, 409);
      assert.equal((await post({ ...request, offer: "removed" })).status, 404);
      const response = await post({ ...request, dispatch: true });
      assert.equal(forcedRefresh, true);
      assert.equal(response.status, 200);
      const result = await response.json();
      assert.equal(result.telegramDispatched, false);
      assert.ok(result.orderId && result.url);
      current = { ...offer, price: { amount: 3500, currency: "YER" } };
      assert.equal((await post(request)).status, 409);
      current = {
        ...offer,
        attributes: [{ id: "supplier-code", label: "Supplier", value: "mv-B" }],
      };
      assert.equal((await post(request)).status, 409);
      current = { ...offer, dataOrigin: "sample" };
      assert.equal((await post(request)).status, 409);
      current = { ...offer, status: "unavailable" };
      assert.equal((await post(request)).status, 409);
      current = {
        ...offer,
        quantity: { min: 5 },
        stock: { kind: "limited", quantity: 2 },
      };
      assert.equal((await post({ ...request, qty: 8 })).status, 409);
    } finally {
      storeCatalogClient.resolveActiveCatalog = original;
      if (originalBot === undefined)
        delete process.env.MULVERSE_TELEGRAM_BOT_TOKEN;
      else process.env.MULVERSE_TELEGRAM_BOT_TOKEN = originalBot;
      if (originalVercel === undefined) delete process.env.VERCEL_ENV;
      else process.env.VERCEL_ENV = originalVercel;
      if (originalKey === undefined)
        delete process.env.MULVERSE_ORDER_SIGNING_SECRET;
      else process.env.MULVERSE_ORDER_SIGNING_SECRET = originalKey;
    }
  });
});

describe("checkout delivery", () => {
  function session() {
    const entries = new Map<string, string>();
    return {
      sessionStorage: {
        getItem: (key: string) => entries.get(key) ?? null,
        setItem: (key: string, value: string) => entries.set(key, value),
      },
    };
  }
  it("retries failed notifications and rechecks availability for successful retries", async () => {
    const browser = session();
    const calls: boolean[] = [];
    const create = async (input: SignedOrderLinkRequest) => {
      calls.push(Boolean(input.dispatch));
      return {
        ...link,
        orderId: String(calls.length),
        telegramDispatched: calls.length > 1 && !!input.dispatch,
      };
    };
    assert.equal(
      (await submitCheckoutOrder(request, create, browser))?.telegramDispatched,
      false,
    );
    assert.equal(
      (await submitCheckoutOrder(request, create, browser))?.orderId,
      "2",
    );
    assert.equal(
      (await submitCheckoutOrder(request, create, browser))?.orderId,
      "2",
    );
    assert.equal(
      await submitCheckoutOrder(request, async () => null, browser),
      null,
    );
    await submitCheckoutOrder(
      { ...request, walletLabel: "B" },
      create,
      browser,
    );
    await submitCheckoutOrder(
      { ...request, walletLabel: "B", expectedTerms: "updated" },
      create,
      browser,
    );
    assert.deepEqual(calls, [true, true, false, true, true]);
  });
  it("never falls back to a preview or unsigned URL after a failed request", async () => {
    const browser = session();
    assert.equal(
      await submitCheckoutOrder(
        request,
        async () => {
          throw new Error("offline");
        },
        browser,
      ),
      null,
    );
    assert.equal(
      await submitCheckoutOrder(
        request,
        async () => ({ ...link, url: "" }),
        browser,
      ),
      null,
    );
    assert.equal(
      await submitCheckoutOrder(
        request,
        async () => ({ ...link, orderId: "" }),
        browser,
      ),
      null,
    );
  });
});

describe("order receipts", () => {
  const env = { MULVERSE_ORDER_SIGNING_SECRET: "local-receipt-test-value" };
  const params = {
    orderId: "MV-261225-ABCD",
    appSlug: app.slug,
    offerId: offer.id,
    quantity: 2,
    currency: "YER" as const,
    unitAmount: 3000,
    totalAmount: 6000,
    issuedAt: 1700000100,
    warrantyDays: 7,
  };
  const details = orderDetails(app, offer, {
    ...calculateOfferTotal(offer, 2)!,
    bonusUnits: 1,
  });
  it("keeps original bilingual details and warranty after removal or a warranty change", () => {
    const url = new URL(
      buildSignedOrderPath({ ...params, details }, env),
      "https://example.test",
    );
    assert.equal(extractOrderCurrencyFromUrl(url), "YER");
    assert.equal(
      verifyV3OrderToken(url.searchParams.get("k"), env)?.details?.bonusUnits,
      1,
    );
    for (const apps of [
      [],
      [
        {
          ...app,
          subscriptions: [{ ...offer, warranty: { kind: "none" as const } }],
        },
      ],
    ]) {
      const result = verifySignedOrderQuery({
        url,
        catalog: { apps, categories: [] },
        env,
      });
      assert.ok(result.validSignature);
      assert.equal(result.offerId, offer.id);
      assert.equal(result.appSlug, app.slug);
      assert.equal(result.calculation?.bonusUnits, 1);
      assert.equal(result.calculation?.total, 6000);
      assert.deepEqual(result.details?.warranty, offer.warranty);
      assert.deepEqual(result.details?.offerName, offer.name);
    }
    url.searchParams.set("q", "9");
    assert.equal(
      verifySignedOrderQuery({
        url,
        catalog: { apps: [], categories: [] },
        env,
      }).validSignature,
      false,
    );
  });
  it("keeps the ID, original warranty and amounts of an archived v3 order", () => {
    const url = new URL(
      buildSignedOrderPath(params, env),
      "https://example.test",
    );
    const result = verifySignedOrderQuery({
      url,
      catalog: { apps: [], categories: [] },
      env,
    });
    assert.equal(result.validSignature, true);
    assert.equal(result.offerId, offer.id);
    assert.equal(result.warrantyDays, 7);
    assert.equal(result.calculation?.total, 6000);
  });
});

describe("catalog in the browser", () => {
  it("drops a previous healthy cache after a partial sync or withdrawal", async () => {
    const results = [
      { isCompleteSync: true, isCatalogUnavailable: false },
      { isCompleteSync: false, isCatalogUnavailable: false },
      { isCompleteSync: false, isCatalogUnavailable: true },
      { isCompleteSync: true, isCatalogUnavailable: false },
    ];
    const client = createStoreClient({
      fetchImpl: (async (_input: unknown, init?: RequestInit) => {
        if (results.length === 3) assert.equal(init?.cache, "no-store");
        return Response.json(results.shift());
      }) as typeof fetch,
    });
    assert.equal((await client.getCatalog("YER"))?.isCompleteSync, true);
    assert.equal((await client.getCatalog("YER"))?.isCompleteSync, true);
    assert.equal(
      (await client.getCatalog("YER", { bypassCache: true }))?.isCompleteSync,
      false,
    );
    assert.equal((await client.getCatalog("YER"))?.isCatalogUnavailable, true);
    assert.equal((await client.getCatalog("YER"))?.isCompleteSync, true);
    assert.equal(results.length, 0);
  });
});
