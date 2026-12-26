import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { getText } from "@mulverse/catalog";
import {
  clearLiveSupplierCache,
  getLiveSyncedStoreCatalog,
} from "./live-sync.js";

type Product = {
  id: string;
  name: string;
  price?: number;
  stock?: number;
  warranty?: string;
  deliveryType?: string;
  minQuantity?: number;
  maxQuantity?: number | null;
};

async function plans(products: Product[], account = 1) {
  const result = await getLiveSyncedStoreCatalog({
    env: { [`CANBOSO_ACCOUNT_${account}_KEY`]: "fixture-only" },
    bypassCache: true,
    fetchImpl: (async () =>
      Response.json({
        products: products.map((p) => ({ price: 10, stock: 8, ...p })),
      })) as typeof fetch,
  });
  assert.ok(result);
  return result.catalog.apps.flatMap((app) => app.subscriptions);
}

describe("live package identity", () => {
  afterEach(clearLiveSupplierCache);

  it("rounds fractional inventory down and treats a null maximum as unspecified", async () => {
    const [plan] = await plans([
      { id: "a", name: "ChatGPT Plus 1 month", stock: 1.8, maxQuantity: null },
    ]);
    assert.equal(plan.stock?.kind, "limited");
    assert.equal(plan.stock.quantity, 1);
    assert.equal(plan.quantity?.max, undefined);
  });

  it("keeps the same plan link when the supplier and external ID change", async () => {
    const name = "ChatGPT Plus 1 Month";
    const first = await plans([{ id: "a", name }]);
    const second = await plans([{ id: "b", name, price: 13 }], 2);
    assert.equal(first.length, 1);
    assert.equal(second.length, 1);
    assert.equal(first[0].id, second[0].id);
    assert.notEqual(first[0].price?.amount, second[0].price?.amount);
  });

  it("prefers a fresh supplier over a cheaper cached offer during an outage", async () => {
    let offline = false;
    const sync = async () => {
      const bundle = await getLiveSyncedStoreCatalog({
        env: {
          CANBOSO_ACCOUNT_1_KEY: "fixture-cheap",
          CANBOSO_ACCOUNT_2_KEY: "fixture-expensive",
        },
        bypassCache: true,
        fetchImpl: (async (_input: unknown, init?: RequestInit) => {
          const cheap =
            new Headers(init?.headers).get("x-buyer-key") === "fixture-cheap";
          if (offline && cheap) return new Response(null, { status: 503 });
          return Response.json({
            products: [
              {
                id: cheap ? "a" : "b",
                name: "Netflix Premium 1 Month",
                price: cheap ? 5 : 15,
                stock: 8,
              },
            ],
          });
        }) as typeof fetch,
      });
      assert.ok(bundle);
      const offers = bundle.catalog.apps.flatMap((app) => app.subscriptions);
      assert.equal(offers.length, 1);
      return offers[0];
    };
    const first = await sync();
    offline = true;
    const next = await sync();
    assert.equal(next.id, first.id);
    assert.equal(next.status, "active");
    assert.ok(
      next.price && first.price && next.price.amount > first.price.amount,
    );
  });

  it("keeps regional offers distinct and merges equivalent listings", async () => {
    const us = "Netflix Premium US 1 month";
    const uk = "Netflix Premium UK 1 month";
    const offers = await plans([
      { id: "a", name: us },
      { id: "b", name: uk },
      { id: "c", name: us, stock: 0 },
      { id: "d", name: uk, price: 14 },
    ]);
    assert.equal(offers.length, 2);
    assert.equal(new Set(offers.map((o) => o.id)).size, 2);
    assert.ok(offers.every((o) => o.status === "active"));
    assert.ok(offers.some((o) => getText(o.name, "en").includes("UK")));
    assert.ok(offers.some((o) => getText(o.name, "en").includes("US")));
  });

  it("shows distinct warranty, delivery and order terms under the same title", async () => {
    const name = "Netflix Premium 1 Month";
    const offers = await plans([
      { id: "a", name, deliveryType: "manual" },
      { id: "b", name, deliveryType: "manual", warranty: "full warranty" },
      { id: "c", name, deliveryType: "code" },
      { id: "d", name, deliveryType: "code", minQuantity: 2 },
    ]);
    assert.equal(offers.length, 4);
    assert.equal(new Set(offers.map((o) => getText(o.name, "ar"))).size, 4);
    assert.equal(new Set(offers.map((o) => getText(o.name, "en"))).size, 4);
    assert.ok(offers.some((o) => getText(o.name, "ar").includes("ضمان كامل")));
    assert.ok(offers.some((o) => getText(o.name, "ar").includes("تسليم يدوي")));
    assert.ok(
      offers.some((o) => getText(o.name, "ar").includes("الحد الأدنى 2")),
    );
    const accountType = offers[0].attributes?.find(
      (a) => a.id === "account-type",
    );
    assert.match(getText(accountType?.value ?? "", "ar"), /حساب/);
  });

  it("selects the supplier able to deliver the minimum", async () => {
    const name = "Netflix Premium 1 Month";
    const unavailable = { id: "a", name, minQuantity: 5, stock: 2, price: 2 };
    const [soldOut] = await plans([unavailable]);
    assert.equal(soldOut.stock?.kind, "out-of-stock");
    const offers = await plans([
      unavailable,
      { id: "b", name, minQuantity: 5, stock: 8, price: 12 },
    ]);
    assert.equal(offers.length, 1);
    assert.equal(offers[0].stock?.kind, "limited");
    assert.equal(offers[0].stock.quantity, 8);
    assert.equal(offers[0].id, soldOut.id);
  });

  it("distinguishes units and periodic quotas without promising a lump-sum balance", async () => {
    const offers = await plans([
      { id: "a", name: "Claude API 100K tokens/day 30 days" },
      { id: "b", name: "Claude API 100K tokens 30 days" },
      { id: "c", name: "Claude API 100K credits/day 30 days" },
      { id: "d", name: "Claude API 100K credits 30 days" },
    ]);
    assert.equal(offers.length, 4);
    assert.equal(new Set(offers.map((o) => getText(o.name, "en"))).size, 4);
    assert.deepEqual(
      offers
        .flatMap((o) => (o.creditValue ? [o.creditValue.currency] : []))
        .sort(),
      ["CREDITS", "TOKENS"],
    );
  });
});
