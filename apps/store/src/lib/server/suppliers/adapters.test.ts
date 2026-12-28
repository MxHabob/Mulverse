import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import {
  DEFAULT_SUPPLIER_ACCOUNTS,
  fetchLiveSupplierProducts,
} from "./adapters.js";
import type { LiveSupplierAccount, SupplierKind } from "./types.js";
import {
  clearLiveSupplierCache,
  getLiveSyncedStoreCatalog,
} from "./live-sync.js";

const account = DEFAULT_SUPPLIER_ACCOUNTS[0];
const base = {
  id: "direct",
  name: "ChatGPT Plus 1 Month",
  price: 5,
  stock: 10,
};
const read = (payload: unknown) =>
  getLiveSyncedStoreCatalog({
    env: { [account.envKeyName]: "fixture" },
    fetchImpl: (async () => Response.json(payload)) as typeof fetch,
    bypassCache: true,
  });

describe("read-only supplier data ingestion", () => {
  beforeEach(() => clearLiveSupplierCache());

  it("recovers valid alternatives and counts every discarded row in a partial payload", async () => {
    const products = [
      base,
      { ...base, id: "text", name: { en: "", ar: base.name } },
      { ...base, id: "title", name: "", title: base.name },
      { ...base, id: "id", productId: "" },
      { ...base, id: "cost", price: "", cost: 5 },
      { id: "missing", name: base.name, stock: 10 },
      null,
    ];
    const parsed = await fetchLiveSupplierProducts({
      account,
      apiKey: "fixture",
      fetchImpl: (async () =>
        Response.json({ data: { products } })) as typeof fetch,
    });
    assert.deepEqual(
      parsed.offers.map((offer) => offer.externalProductId),
      ["direct", "text", "title", "id", "cost"],
    );
    const result = await read({ data: { products } });
    assert.equal(result?.isCompleteSync, false);
    assert.equal(result?.suppliersSynced, 0);
    const health = result?.supplierHealth[0];
    assert.equal(health?.status, "partial_payload");
    assert.equal(health?.ok, false);
    assert.equal(health?.receivedCount, 7);
    assert.equal(health?.rejectedCount, 2);
    assert.equal(health?.offerCount, 5);
    assert.ok(result?.catalog.apps.some((app) => app.subscriptions.length));
  });

  it("rejects malformed prices and identifiers without guessing fallback costs", async () => {
    const result = await read({
      products: [
        { ...base, id: {}, price: 4 },
        { ...base, id: "invalid", price: "unknown", cost: 4 },
        { ...base, id: "zero", price: 0, cost: 4 },
        { ...base, id: "negative", price: -1, cost: 4 },
      ],
    });
    assert.equal(result?.isCompleteSync, false);
    assert.equal(result?.supplierHealth[0].status, "invalid_payload");
    assert.equal(result?.supplierHealth[0].receivedCount, 4);
    assert.equal(result?.supplierHealth[0].rejectedCount, 4);
    assert.equal(result?.totalOffers, 0);
  });

  it("supports the list envelopes used by the local clients without making speculative page requests", async () => {
    for (const body of [
      [base],
      { data: [base] },
      { items: [base] },
      { products: [base] },
      { data: { services: [base] } },
    ]) {
      let calls = 0;
      const result = await fetchLiveSupplierProducts({
        account,
        apiKey: "fixture",
        fetchImpl: (async (url: RequestInfo | URL, init?: RequestInit) => {
          calls++;
          assert.equal(new URL(String(url)).search, "");
          assert.equal(init?.method, "GET");
          return Response.json(body);
        }) as typeof fetch,
      });
      assert.equal(calls, 1);
      assert.equal(result.offers.length, 1);
    }
  });

  it("distinguishes an explicit empty inventory from a malformed response", async () => {
    const result = await read({ data: { products: [] } });
    assert.equal(result?.supplierHealth[0].status, "empty");
    assert.equal(result?.supplierHealth[0].receivedCount, 0);
    for (const body of [
      { success: false, data: [] },
      { data: { ok: false, products: [] } },
      { message: "error" },
    ]) {
      const rejected = await read(body);
      assert.equal(rejected?.supplierHealth[0].status, "invalid_payload");
    }
  });

  it("uses a single timeout budget for body delivery, retries and backoff", async () => {
    let calls = 0;
    const result = await fetchLiveSupplierProducts({
      account,
      apiKey: "fixture",
      timeoutMs: 60,
      maxRetries: 1,
      fetchImpl: (async (_url: RequestInfo | URL, init?: RequestInit) => {
        calls++;
        return new Response(
          new ReadableStream({
            start(controller) {
              init?.signal?.addEventListener(
                "abort",
                () =>
                  controller.error(new DOMException("Aborted", "AbortError")),
                { once: true },
              );
            },
          }),
        );
      }) as typeof fetch,
    });
    assert.equal(result.ok, false);
    assert.match(result.error ?? "", /timeout/i);
    assert.equal(calls, 1);
    assert.ok(result.latencyMs < 1500);
  });

  it("retries a fast temporary failure within the same catalog deadline", async () => {
    let calls = 0;
    const result = await fetchLiveSupplierProducts({
      account,
      apiKey: "fixture",
      timeoutMs: 2000,
      fetchImpl: (async () =>
        ++calls === 1
          ? new Response(null, { status: 503 })
          : Response.json({ products: [base] })) as typeof fetch,
    });
    assert.equal(result.ok, true);
    assert.equal(calls, 2);
    assert.equal(result.offers.length, 1);
  });
});

function fixtureAccount(kind: SupplierKind): LiveSupplierAccount {
  return {
    id: `acc-fixture-${kind}`,
    supplierKind: kind,
    accountLabel: kind,
    baseUrl: "https://supplier.example",
    authMode: "header_x_api_key",
    defaultCurrency: "USD",
    envKeyName: `FIXTURE_${kind}`,
  };
}

const fetchFixture = (kind: SupplierKind, payload: unknown) =>
  fetchLiveSupplierProducts({
    account: fixtureAccount(kind),
    apiKey: "fixture",
    fetchImpl: (async () => Response.json(payload)) as typeof fetch,
  });

describe("supplier adapter fixtures", () => {
  beforeEach(() => clearLiveSupplierCache());

  it("canboso: maps nested price/availability and skips rows without cost or id", async () => {
    const result = await fetchFixture("canboso", {
      data: {
        products: [
          {
            productId: "cb-1",
            name: "ChatGPT Plus 1 Month",
            description: "Supplier note",
            category: "AI",
            price: { amount: "4.50", currency: "usd" },
            originalPrice: "20",
            availability: { available: 7 },
            warranty: "30 days",
            minQuantity: 2,
            promotions: [{ qty: 5, price: 4 }],
          },
          { id: "cb-2", title: "Netflix Premium", price: 3, available: false },
          { id: "cb-bad", name: "No cost" },
          { name: "No id", price: 2 },
        ],
      },
    });
    assert.equal(result.ok, true);
    assert.equal(result.offers.length, 2);
    const [first, second] = result.offers;
    assert.equal(first.externalProductId, "cb-1");
    assert.equal(first.wholesaleCost, "4.50");
    assert.equal(first.wholesaleCurrency, "USD");
    assert.equal(first.stockKind, "finite");
    assert.equal(first.stockQuantity, 7);
    assert.equal(first.isAvailable, true);
    assert.equal(first.warrantySummary, "30 days");
    assert.equal(first.minQuantity, 2);
    assert.match(first.promotionsJson ?? "", /"qty":5/);
    assert.equal(second?.externalProductId, "cb-2");
    assert.equal(second?.isAvailable, false);
    assert.equal(second?.stockKind, "on_demand");
  });

  it("sajid_official: maps input_type to activation mode and rejects link boosters", async () => {
    const result = await fetchFixture("sajid_official", {
      data: [
        {
          service_id: "sj-1",
          name: "Claude Pro 1 Month",
          unit_price: "12",
          currency: "usd",
          input_type: "accounts",
          stock: 4,
          price_per: 1,
        },
        {
          service_id: "sj-2",
          name: "Spotify Code",
          unit_price: "5",
          input_type: "quantity",
          stock: 10,
        },
        {
          service_id: "sj-3",
          name: "Boost",
          unit_price: "1",
          input_type: "link",
          stock: 99,
        },
        { service_id: "sj-4", name: "No price" },
      ],
    });
    assert.equal(result.ok, true);
    assert.equal(result.offers.length, 3);
    const byId = Object.fromEntries(
      result.offers.map((o) => [o.externalProductId, o]),
    );
    assert.equal(byId["sj-1"]?.activationMode, "account_upgrade");
    assert.equal(byId["sj-1"]?.wholesaleCurrency, "USD");
    assert.equal(byId["sj-2"]?.activationMode, "instant_code");
    assert.equal(byId["sj-3"]?.isAvailable, false);
    assert.equal(byId["sj-3"]?.deliveryMode, "link");
  });

  it("pai_world: shares the Nexa contract and reads price_per/min/max", async () => {
    const result = await fetchFixture("pai_world", {
      data: {
        services: [
          {
            id: "pw-1",
            name: "Notion Plus Annual",
            unit_price: 9,
            input_type: "quantity",
            stock: null,
            price_per: 2,
            min_quantity: 3,
            max_quantity: 50,
          },
        ],
      },
    });
    assert.equal(result.ok, true);
    assert.equal(result.offers.length, 1);
    const offer = result.offers[0];
    assert.equal(offer?.wholesaleCost, "9");
    assert.equal(offer?.pricePer, 2);
    assert.equal(offer?.minQuantity, 3);
    assert.equal(offer?.maxQuantity, 50);
    assert.equal(offer?.stockKind, "on_demand");
    assert.equal(offer?.isAvailable, true);
  });

  it("store_bat: flags api_test rows as excluded and reads warranty days", async () => {
    const result = await fetchFixture("store_bat", {
      data: {
        products: [
          {
            id: "sb-1",
            name: "YouTube Premium 4 Months",
            price_usd: "15.5",
            standard_price_usd: "30",
            stock: 5,
            delivery_type: "activation",
            warranty_days: 15,
            price_tiers: [{ min: 2, price: 14 }],
          },
          {
            id: "sb-test",
            name: "API Test",
            price_usd: "1",
            delivery_type: "api_test",
            api_test: true,
          },
        ],
      },
    });
    assert.equal(result.ok, true);
    const [real, test] = result.offers;
    assert.equal(real?.warrantyDays, 15);
    assert.equal(real?.warrantyKind, "full");
    assert.equal(real?.activationMode, "account_upgrade");
    assert.equal(real?.referenceRetailPrice, "30");
    assert.match(real?.promotionsJson ?? "", /"min":2/);
    assert.equal(test?.isExcluded, true);
    assert.equal(test?.isAvailable, false);
    assert.equal(test?.exclusionReason, "storebat_synthetic_api_test_product");
  });

  it("scoopy: reads VND prices, stock_status and warranty object", async () => {
    const result = await fetchFixture("scoopy", {
      data: [
        {
          id: "sc-1",
          name: "Canva Pro 1 Year",
          price_vnd: "120000",
          stock: 3,
          stock_status: "in_stock",
          delivery_mode: "stock",
          warranty: { mode: "full", days: 30, summary: "30d" },
        },
        {
          id: "sc-2",
          name: "Sold out",
          price_vnd: "50000",
          stock: 2,
          stock_status: "sold_out",
        },
        {
          id: "sc-3",
          name: "Topup",
          price_vnd: "70000",
          stock: 1,
          delivery_mode: "code_service",
        },
      ],
    });
    assert.equal(result.ok, true);
    assert.equal(result.offers.length, 3);
    const byId = Object.fromEntries(
      result.offers.map((o) => [o.externalProductId, o]),
    );
    assert.equal(byId["sc-1"]?.wholesaleCurrency, "VND");
    assert.equal(byId["sc-1"]?.isAvailable, true);
    assert.equal(byId["sc-1"]?.warrantyDays, 30);
    assert.equal(byId["sc-1"]?.activationMode, "instant_code");
    assert.equal(byId["sc-2"]?.isAvailable, false);
    assert.equal(byId["sc-3"]?.activationMode, "token_topup");
  });

  it("prod_seller: maps USDT cost, inStock and email activation", async () => {
    const result = await fetchFixture("prod_seller", {
      data: {
        products: [
          {
            id: "ps-1",
            name: "Figma Pro 1 Month",
            price: "8",
            publicPrice: "15",
            inStock: true,
            requiresEmailActivation: true,
            delivery: { type: "email" },
          },
          { id: "ps-2", name: "Out of stock", price: "8", inStock: false },
        ],
      },
    });
    assert.equal(result.ok, true);
    assert.equal(result.offers.length, 2);
    const [first, second] = result.offers;
    assert.equal(first?.wholesaleCurrency, "USDT");
    assert.equal(first?.activationMode, "email_service");
    assert.equal(first?.deliveryMode, "email");
    assert.equal(first?.referenceRetailPrice, "15");
    assert.equal(first?.isAvailable, true);
    assert.equal(second?.isAvailable, false);
    assert.equal(second?.activationMode, "manual");
  });

  it("ai_toolify: treats unlimited stock as available and slot types as instant", async () => {
    const result = await fetchFixture("ai_toolify", {
      data: {
        products: [
          {
            id: "at-1",
            name: "Adobe Creative Cloud",
            your_cost: "25",
            price_usdt: "40",
            is_unlimited: true,
            type: "slot",
          },
          {
            id: "at-2",
            name: "Code item",
            cost: "3",
            stock_quantity: 0,
            requires_email: true,
          },
          { id: "at-3", name: "No cost" },
        ],
      },
    });
    assert.equal(result.ok, true);
    assert.equal(result.offers.length, 2);
    const byId = Object.fromEntries(
      result.offers.map((o) => [o.externalProductId, o]),
    );
    assert.equal(byId["at-1"]?.stockKind, "unlimited");
    assert.equal(byId["at-1"]?.isAvailable, true);
    assert.equal(byId["at-1"]?.activationMode, "slot");
    assert.equal(byId["at-1"]?.referenceRetailPrice, "40");
    assert.equal(byId["at-2"]?.isAvailable, false);
    assert.equal(byId["at-2"]?.activationMode, "email_service");
  });
});
