import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildCatalogWithLocalApprovedOverlay,
  type LocalApprovedSnapshotFile,
} from "./local-approved-catalog.js";

describe("local approved catalog overlay", () => {
  it("overlays YER 10% launch price, crossed-out 20% official price, warranty, and technical features onto all 102 brands", () => {
    const snapshot: LocalApprovedSnapshotFile = {
      available: true,
      snapshot_version: 1,
      published_at: "2026-12-05T00:00:00.000Z",
      products: [
        {
          slug: "qwen-api",
          packages: [
            {
              id: "pkg-1",
              slug: "qwen-api-10",
              name_ar: "Qwen API — رصيد $10 — شهر واحد",
              name_en: "Qwen API — $10 Credit — 1 month",
              description_ar: "النماذج المدعومة: Qwen 3.8 Max، DeepSeek",
              description_en: "Supported models: Qwen 3.8 Max, DeepSeek",
              duration_value: 1,
              duration_unit: "month",
              warranty_kind: "full",
              warranty_days: 30,
              warranty_label_ar: "ضمان كامل (30 يوم)",
              warranty_label_en: "Full warranty (30 days)",
              credit_amount: "10",
              credit_currency: "USD",
              price_amount: "6050",
              price_currency: "YER",
              compare_at_price: "6600",
              price_usd: "11.00",
              compare_at_price_usd: "12.00",
              stock_kind: "finite",
              available_quantity: 99,
              available: true,
              display_order: 1,
              features_ar: ["النماذج المدعومة: Qwen 3.8 Max، DeepSeek"],
              features_en: ["Supported models: Qwen 3.8 Max, DeepSeek"],
              bulk_discounts: [{ min_quantity: 5, percent: 5 }],
            },
          ],
        },
      ],
    };

    const yerCatalog = buildCatalogWithLocalApprovedOverlay(snapshot, "YER");
    assert.equal(yerCatalog.apps.length, 102);
    const qwen = yerCatalog.apps.find((a) => a.slug === "qwen-api");
    assert.ok(qwen);
    assert.equal(qwen.subscriptions.length, 1);
    assert.equal(qwen.subscriptions[0]?.price?.amount, 6050);
    assert.equal(qwen.subscriptions[0]?.price?.currency, "YER");
    assert.equal(qwen.subscriptions[0]?.compareAtPrice?.amount, 6600);
    assert.equal(qwen.subscriptions[0]?.warranty?.kind, "full");
    assert.equal(qwen.subscriptions[0]?.bulkDiscounts?.[0]?.minQuantity, 5);

    const usdCatalog = buildCatalogWithLocalApprovedOverlay(snapshot, "USD");
    const qwenUsd = usdCatalog.apps.find((a) => a.slug === "qwen-api");
    assert.equal(qwenUsd?.subscriptions[0]?.price?.amount, 11);
    assert.equal(qwenUsd?.subscriptions[0]?.compareAtPrice?.amount, 12);
  });
});
