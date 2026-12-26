import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  formatStoreCreditAmount,
  formatStoreDuration,
} from "../../catalog-format.js";
import { normalizeAndSanitizeOffer } from "./normalizer.js";
import type { SupplierOfferRecord } from "./types.js";

function normalize(name: string, fields: Partial<SupplierOfferRecord> = {}) {
  return normalizeAndSanitizeOffer({
    id: "example",
    supplier_account_id: "example",
    external_product_id: "offer",
    name,
    wholesale_cost: "1",
    wholesale_currency: "USD",
    stock_kind: "on_demand",
    is_available: true,
    activation_mode: "unspecified",
    price_per: 1,
    min_quantity: 1,
    is_excluded: false,
    ...fields,
  });
}

describe("supplier plan identity and translation", () => {
  it("keeps token units, credit units and reset intervals separate", () => {
    const daily = normalize("Claude API 100K tokens/day 30 days");
    const total = normalize("Claude API 100K tokens 30 days");
    const credits = normalize("Claude API 100K credits/day 30 days");
    assert.equal(daily.creditCurrency, "TOKENS");
    assert.equal(credits.creditCurrency, "CREDITS");
    assert.equal(daily.creditPeriod, "day");
    assert.equal(total.creditPeriod, null);
    assert.equal(
      new Set([daily, total, credits].map((offer) => offer.variantKey)).size,
      3,
    );
    assert.match(daily.titleAr, /توكن\/يوم/);
    assert.match(credits.titleEn, /Credits\/day/);
    assert.match(credits.shortSummaryAr, /كريدت\/يوم/);
    assert.equal(total.groupId, "token-packs");
    assert.equal(daily.groupId, "recurring-quota");
    assert.equal(normalize("Claude API $50/day").creditPeriod, "day");
  });

  it("preserves the exact balance and explicitly supplied request limit in both languages", () => {
    const plan = normalize("Claude API 1.5M tokens 30 days");
    assert.equal(plan.creditAmount, 1_500_000);
    assert.match(plan.titleAr, /1\.5 مليون توكن/);
    assert.match(plan.titleEn, /1\.5M Tokens/);
    assert.equal(plan.durationValue, 30);
    const capped = normalize("Claude API $100 500 requests/day 30 days");
    assert.match(capped.titleAr, /500 طلب يوميًا/);
    assert.match(capped.titleEn, /500 requests\/day/);
    assert.equal(capped.creditAmount, 100);
    assert.equal(capped.creditPeriod, null);
    assert.equal(
      formatStoreCreditAmount({ amount: 1_500_000, currency: "TOKENS" }, "ar"),
      "1,500,000 توكن",
    );
    assert.equal(
      formatStoreCreditAmount({ amount: 1500, currency: "CREDITS" }, "en"),
      "1,500 Credits",
    );
  });

  it("does not infer specific brands from generic combo text", () => {
    const unknown = normalize("Spotify + Netflix 2 in 1 Combo 30 days");
    assert.equal(unknown.matchedProductSlug, null);
    assert.equal(unknown.offerCategory, "excluded");
    assert.equal(normalize("Cursor + Grok 2 in 1 Combo").isCombo, true);
    assert.equal(normalize("ChatGPT + Claude 1 month").isCombo, true);
  });

  it("separates warranty, plan duration and account ownership", () => {
    const plan = normalize("ChatGPT Plus 7 days warranty 1 month");
    assert.equal(plan.durationValue, 1);
    assert.equal(plan.durationUnit, "month");
    assert.equal(plan.warrantyDays, 7);
    assert.equal(
      normalize("Netflix Premium 7 days warranty").durationValue,
      null,
    );
    const shared = normalize("Netflix حساب مشترك لمدة ٣ أشهر");
    assert.equal(shared.accountType, "Shared Profile / Seat");
    assert.equal(shared.durationValue, 3);
    assert.equal(shared.durationUnit, "month");
    assert.match(shared.shortSummaryAr, /مشترك/);
    assert.equal(normalize("Netflix شهر واحد").durationValue, 1);
    assert.equal(normalize("Netflix شهرين").durationValue, 2);
    assert.equal(
      normalize("Netflix Premium 30 days ضمان ٧ أيام").warrantyDays,
      7,
    );
    const sla = normalize(
      "Netflix Premium 30 days - 24h support & delivery within 24 hours",
    );
    assert.equal(sla.durationValue, 30);
    assert.equal(sla.durationUnit, "day");
    const warrantyOnly = normalize(
      "ChatGPT Go 90 days warranty | giao trong 24h, hỗ trợ 24/7",
    );
    assert.equal(warrantyOnly.durationValue, null);
    assert.equal(warrantyOnly.warrantyDays, 90);
    const impossibleHour = normalize(
      "Netflix Premium 24h auto | warranty 30 days",
    );
    assert.equal(impossibleHour.durationValue, null);
    assert.equal(impossibleHour.warrantyDays, 30);

    const googlemailTrial = normalize(
      "ChatGPT GOOGLEMAIL FREE Trial has a 1-month offer - no warranty",
    );
    const gmailTrial = normalize(
      "ChatGPT GMAIL FREE Trial has a 1-month offer - no warranty",
    );
    assert.equal(googlemailTrial.isFreeTrial, true);
    assert.equal(googlemailTrial.groupId, "free-trial");
    assert.match(googlemailTrial.titleAr, /Trial/);
    assert.match(googlemailTrial.titleAr, /Googlemail/);
    assert.match(googlemailTrial.shortSummaryAr, /بعرض تجريبي/);
    assert.ok(!googlemailTrial.shortSummaryAr.includes("مجانية"));
    assert.notEqual(googlemailTrial.variantKey, gmailTrial.variantKey);
  });

  it("keeps region variants distinct and displays Cursor Pool once", () => {
    const us = normalize("Netflix Premium US 1 month");
    const uk = normalize("Netflix Premium UK 1 month");
    assert.notEqual(us.variantKey, uk.variantKey);
    assert.match(us.titleAr, /US/);
    assert.match(uk.titleEn, /UK/);
    const cursor = normalize("Cursor Pool 30 days");
    for (const title of [cursor.titleAr, cursor.titleEn]) {
      assert.equal(title.match(/Cursor Pool/g)?.length, 1);
    }
  });

  it("uses Arabic singular and dual forms without repeating digits", () => {
    for (const unit of ["hour", "day", "month", "year"] as const) {
      for (const value of [1, 2]) {
        assert.doesNotMatch(
          formatStoreDuration({ value, unit }, "ar") ?? "",
          /\d/,
        );
      }
    }
    assert.equal(
      formatStoreDuration({ value: 3, unit: "month" }, "ar"),
      "3 أشهر",
    );
    assert.equal(
      formatStoreDuration({ value: 1, unit: "month" }, "en"),
      "1 month",
    );
  });
});
