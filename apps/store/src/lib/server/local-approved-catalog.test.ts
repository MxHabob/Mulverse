import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { brandAssets } from "@mulverse/catalog/brands";
import {
  getAppSupplierDealSummary,
  getBestSupplierDealOffer,
  hasActiveSupplierDeal,
} from "#lib/catalog-helpers.js";
import { withOfferDisplayCurrency } from "#lib/currency-helpers.js";
import {
  buildCatalogWithLocalApprovedOverlay,
  buildLocalApprovedCatalogBundle,
  type LocalApprovedSnapshotFile,
} from "./local-approved-catalog.js";

describe("local approved catalog overlay", () => {
  it("overlays YER, SAR (140 YER), and USD (535 YER) launch prices, tiered compareAtPrice, offerGroups, and hides unpriced brands by default", () => {
    const snapshot: LocalApprovedSnapshotFile = {
      available: true,
      snapshot_version: 19,
      published_at: "2026-12-05T00:00:00.000Z",
      fx_rates: { usd_to_yer: 535, sar_to_yer: 140, usd_to_sar: 3.82 },
      products: [
        {
          slug: "qwen-api",
          offer_groups: [
            {
              id: "api-credits",
              label_ar: "أرصدة API",
              label_en: "API Credits",
            },
            {
              id: "token-packs",
              label_ar: "باقات التوكنز (Tokens)",
              label_en: "Token Packs",
            },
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
              price_amount: "5900",
              price_currency: "YER",
              compare_at_price: "6700",
              price_sar: "42.5",
              compare_at_price_sar: "48",
              price_usd: "11.05",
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
              usage_guide_ar:
                "**مفتاح API للمطورين**\n1. استلم المفتاح عبر واتساب.",
              usage_guide_en:
                "**Developer API Key**\n1. Receive your key via WhatsApp.",
              bulk_discounts: [{ min_quantity: 5, percent: 5 }],
            },
          ],
        },
      ],
    };

    const yerCatalog = buildCatalogWithLocalApprovedOverlay(snapshot, "YER");
    assert.equal(yerCatalog.apps.length, 1);
    const allBrandsCatalog = buildCatalogWithLocalApprovedOverlay(
      snapshot,
      "YER",
      {
        includeUnpricedBrands: true,
      },
    );
    assert.equal(allBrandsCatalog.apps.length, brandAssets.length);
    const qwen = yerCatalog.apps.find((a) => a.slug === "qwen-api");
    assert.ok(qwen);
    assert.equal(qwen.offerGroups?.length, 2);
    assert.equal(qwen.subscriptions.length, 1);
    assert.equal(qwen.subscriptions[0]?.groupId, "api-credits");
    assert.equal(qwen.subscriptions[0]?.price?.amount, 5900);
    assert.equal(qwen.subscriptions[0]?.price?.currency, "YER");
    assert.equal(qwen.subscriptions[0]?.compareAtPrice?.amount, 6700);
    assert.equal(qwen.subscriptions[0]?.warranty?.kind, "full");
    assert.equal(qwen.subscriptions[0]?.bulkDiscounts?.[0]?.minQuantity, 5);
    assert.ok(qwen.subscriptions[0]?.details?.content);
    assert.equal(hasActiveSupplierDeal(qwen), true);
    assert.equal(
      getAppSupplierDealSummary(qwen, "ar")?.label,
      "عرض مورد -15%",
    );
    assert.equal(
      getAppSupplierDealSummary(qwen, "en")?.label,
      "Supplier Deal -15%",
    );
    assert.ok(!qwen.subscriptions[0]?.badges?.includes("new"));

    const sarCatalog = buildCatalogWithLocalApprovedOverlay(snapshot, "SAR");
    const qwenSar = sarCatalog.apps.find((a) => a.slug === "qwen-api");
    assert.equal(qwenSar?.subscriptions[0]?.price?.currency, "SAR");
    assert.equal(qwenSar?.subscriptions[0]?.price?.amount, 42.5);
    assert.equal(qwenSar?.subscriptions[0]?.compareAtPrice?.amount, 48);

    const usdCatalog = buildCatalogWithLocalApprovedOverlay(snapshot, "USD");
    const qwenUsd = usdCatalog.apps.find((a) => a.slug === "qwen-api");
    assert.equal(qwenUsd?.subscriptions[0]?.price?.currency, "USD");
    assert.equal(qwenUsd?.subscriptions[0]?.price?.amount, 11.05);
    assert.equal(qwenUsd?.subscriptions[0]?.compareAtPrice?.amount, 12.55);

    // Currency matrix & 0.25 SAR sub-10 rounding + lossless zero-lag offer conversion
    const smallBundle = buildLocalApprovedCatalogBundle(
      {
        available: true,
        fx_rates: { usd_to_yer: 535, sar_to_yer: 140, usd_to_sar: 3.82 },
        products: [
          {
            slug: "qwen-api",
            packages: [
              {
                id: "pkg-small",
                slug: "small-pack",
                name_ar: "باقة صغيرة",
                name_en: "Small Pack",
                price_amount: "300",
                compare_at_price: "400",
                price_currency: "YER",
                available: true,
                stock_kind: "unlimited",
                min_quantity: 1,
                display_order: 1,
              },
            ],
          },
        ],
      },
      "YER",
    );
    const smallApp = smallBundle.catalog.apps[0]!;
    const smallSub = smallApp.subscriptions[0]!;
    assert.equal(smallSub.price?.amount, 300);
    const sarConverted = withOfferDisplayCurrency({
      appId: smallApp.id,
      offer: smallSub,
      targetCurrency: "SAR",
      matrix: smallBundle.currencyMatrix,
      fxRates: smallBundle.fxRates,
    });
    assert.equal(sarConverted.price?.currency, "SAR");
    assert.equal(sarConverted.price?.amount, 2.25);
    assert.equal(sarConverted.compareAtPrice?.amount, 3);
    const usdConverted = withOfferDisplayCurrency({
      appId: smallApp.id,
      offer: smallSub,
      targetCurrency: "USD",
      matrix: smallBundle.currencyMatrix,
      fxRates: smallBundle.fxRates,
    });
    assert.equal(usdConverted.price?.currency, "USD");
    assert.equal(usdConverted.price?.amount, 0.6);
  });

  it("adds new supplier deals immediately and removes deals as soon as supplier stops or stock hits zero", () => {
    const baseSnapshot = {
      available: true,
      fx_rates: { usd_to_yer: 590, sar_to_yer: 145, usd_to_sar: 4.07 },
    };

    const withLiveDeal = buildLocalApprovedCatalogBundle(
      {
        ...baseSnapshot,
        products: [
          {
            slug: "cursor",
            packages: [
              {
                id: "std-plan",
                slug: "cursor-std",
                name_ar: "Cursor Pro — شهر",
                name_en: "Cursor Pro — 1 Month",
                price_amount: "1650",
                price_currency: "YER",
                available: true,
                stock_kind: "unlimited",
                min_quantity: 1,
                display_order: 1,
                is_deal: false,
              },
              {
                id: "deal-plan",
                slug: "cursor-deal",
                name_ar: "Cursor Pro — عرض خاص",
                name_en: "Cursor Pro — Special Deal",
                price_amount: "24350",
                compare_at_price: "32450",
                price_currency: "YER",
                available: true,
                stock_kind: "finite",
                available_quantity: 4,
                min_quantity: 1,
                display_order: 2,
                is_deal: true,
                deal_badge_ar: "خصم خاص -15%",
                deal_badge_en: "Special Deal -15%",
              },
            ],
          },
        ],
      },
      "YER",
    );

    const cursorActive = withLiveDeal.catalog.apps.find(
      (a) => a.slug === "cursor",
    );
    assert.ok(cursorActive);
    assert.equal(hasActiveSupplierDeal(cursorActive), true);
    const dealMatch = getBestSupplierDealOffer(cursorActive, "ar");
    assert.ok(dealMatch);
    assert.equal(dealMatch.offer.id, "cursor-deal");
    assert.equal(dealMatch.offer.price?.amount, 24350);
    assert.equal(dealMatch.offer.compareAtPrice?.amount, 32450);
    assert.equal(dealMatch.dealKind, "supplier_discount");

    // 1) Deal goes out of stock at supplier -> disappears immediately from deals even though std-plan stays active
    const oosDealBundle = buildLocalApprovedCatalogBundle(
      {
        ...baseSnapshot,
        products: [
          {
            slug: "cursor",
            packages: [
              {
                id: "std-plan",
                slug: "cursor-std",
                name_ar: "Cursor Pro — شهر",
                name_en: "Cursor Pro — 1 Month",
                price_amount: "1650",
                price_currency: "YER",
                available: true,
                stock_kind: "unlimited",
                min_quantity: 1,
                display_order: 1,
                is_deal: false,
              },
              {
                id: "deal-plan",
                slug: "cursor-deal",
                name_ar: "Cursor Pro — عرض خاص",
                name_en: "Cursor Pro — Special Deal",
                price_amount: "24350",
                compare_at_price: "32450",
                price_currency: "YER",
                available: false,
                stock_kind: "finite",
                available_quantity: 0,
                min_quantity: 1,
                display_order: 2,
                is_deal: true,
                deal_badge_ar: "خصم خاص -15%",
                deal_badge_en: "Special Deal -15%",
              },
            ],
          },
        ],
      },
      "YER",
    );
    const cursorOosDeal = oosDealBundle.catalog.apps.find(
      (a) => a.slug === "cursor",
    );
    assert.ok(cursorOosDeal);
    assert.equal(hasActiveSupplierDeal(cursorOosDeal), false);
    assert.equal(getBestSupplierDealOffer(cursorOosDeal, "ar"), undefined);

    // 2) Supplier ends the deal promo -> disappears immediately from deals
    const promoEndedBundle = buildLocalApprovedCatalogBundle(
      {
        ...baseSnapshot,
        products: [
          {
            slug: "cursor",
            packages: [
              {
                id: "deal-plan",
                slug: "cursor-deal",
                name_ar: "Cursor Pro — عادي",
                name_en: "Cursor Pro — Standard",
                price_amount: "24350",
                price_currency: "YER",
                available: true,
                stock_kind: "finite",
                available_quantity: 4,
                min_quantity: 1,
                display_order: 1,
                is_deal: false,
              },
            ],
          },
        ],
      },
      "YER",
    );
    const cursorEnded = promoEndedBundle.catalog.apps.find(
      (a) => a.slug === "cursor",
    );
    assert.ok(cursorEnded);
    assert.equal(hasActiveSupplierDeal(cursorEnded), false);
    assert.equal(getBestSupplierDealOffer(cursorEnded, "ar"), undefined);
  });
});
