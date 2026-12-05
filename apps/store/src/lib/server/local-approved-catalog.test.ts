import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { hasActiveSupplierDeal } from "#lib/catalog-helpers.js";
import {
  buildCatalogWithLocalApprovedOverlay,
  type LocalApprovedSnapshotFile,
} from "./local-approved-catalog.js";

describe("local approved catalog overlay", () => {
  it("overlays YER 10% launch price, tiered official compareAtPrice, offerGroups, deal badges, and features onto all 102 brands", () => {
    const snapshot: LocalApprovedSnapshotFile = {
      available: true,
      snapshot_version: 2,
      published_at: "2026-12-05T00:00:00.000Z",
      products: [
        {
          slug: "qwen-api",
          offer_groups: [
            { id: "api-credits", label_ar: "أرصدة API ($)", label_en: "USD API Credits" },
            { id: "token-packs", label_ar: "باقات التوكنز", label_en: "Token Packs" },
          ],
          packages: [
            {
              id: "pkg-1",
              slug: "qwen-api-10",
              group_id: "api-credits",
              name_ar: "Qwen API — رصيد $10 — شهر واحد",
              name_en: "Qwen API — $10 Credit — 1 month",
              description_ar: "مفتاح رصيد برمجي (API) للمطورين برصيد $10.",
              description_en: "Developer API credit ($10) for apps.",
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
              compare_at_price: "6900",
              price_usd: "11.00",
              compare_at_price_usd: "12.55",
              stock_kind: "finite",
              available_quantity: 99,
              available: true,
              display_order: 1,
              is_deal: true,
              deal_badge_ar: "عرض مورد -15%",
              deal_badge_en: "Supplier Deal -15%",
              features_ar: ["النماذج المدعومة: Qwen 3.8 Max، DeepSeek"],
              features_en: ["Supported models: Qwen 3.8 Max, DeepSeek"],
              usage_guide_ar: "**مفتاح API للمطورين**\n1. استلم المفتاح عبر واتساب.",
              usage_guide_en: "**Developer API Key**\n1. Receive your key via WhatsApp.",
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
    assert.equal(qwen.offerGroups?.length, 2);
    assert.equal(qwen.subscriptions.length, 1);
    assert.equal(qwen.subscriptions[0]?.groupId, "api-credits");
    assert.equal(qwen.subscriptions[0]?.price?.amount, 6050);
    assert.equal(qwen.subscriptions[0]?.price?.currency, "YER");
    assert.equal(qwen.subscriptions[0]?.compareAtPrice?.amount, 6900);
    assert.equal(qwen.subscriptions[0]?.warranty?.kind, "full");
    assert.equal(qwen.subscriptions[0]?.bulkDiscounts?.[0]?.minQuantity, 5);
    assert.ok(qwen.subscriptions[0]?.details?.content);
    assert.equal(hasActiveSupplierDeal(qwen), true);

    const usdCatalog = buildCatalogWithLocalApprovedOverlay(snapshot, "USD");
    const qwenUsd = usdCatalog.apps.find((a) => a.slug === "qwen-api");
    assert.equal(qwenUsd?.subscriptions[0]?.price?.amount, 11);
    assert.equal(qwenUsd?.subscriptions[0]?.compareAtPrice?.amount, 12.55);
  });
});
