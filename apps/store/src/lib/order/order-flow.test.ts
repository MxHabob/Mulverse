import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  calculateOfferTotal,
  getApp,
  getSubscription,
  starterCatalog,
} from "@mulverse/catalog";
import {
  defaultStoreOrderConfig,
  isPaymentMethodConfigured,
  normalizeWhatsappPhone,
  type StoreOrderConfig,
} from "../config/order-config.js";
import {
  buildWhatsappOrderUrl,
  evaluateOrderEligibility,
  formatOrderSummaryMessage,
} from "./order-flow.js";

describe("default store order configuration safety", () => {
  it("configures official WhatsApp inquiry desk while keeping wallet account numbers unfabricated", () => {
    assert.equal(defaultStoreOrderConfig.whatsapp.phoneE164, "967773871345");
    assert.equal(
      normalizeWhatsappPhone(defaultStoreOrderConfig.whatsapp.phoneE164),
      "967773871345",
    );

    assert.deepEqual(
      defaultStoreOrderConfig.paymentMethods.map((m) => m.id),
      ["jeeb", "jawali"],
    );

    for (const method of defaultStoreOrderConfig.paymentMethods) {
      assert.equal(isPaymentMethodConfigured(method), false);
      for (const field of method.fields) {
        assert.equal(field.value, null);
      }
    }
  });
});

describe("order eligibility gatekeeping", () => {
  it("blocks financial transfer for reference and sample offers while allowing WhatsApp inquiry", () => {
    const chatgpt = getApp("chatgpt");
    const vipOffer = getSubscription("chatgpt", "plus-vip-gpay-1m");
    const netflix = getApp("netflix");
    const netflixMonthly = getSubscription("netflix", "monthly");
    if (!chatgpt || !vipOffer || !netflix || !netflixMonthly) {
      throw new Error("Expected test catalog entries are missing.");
    }

    const fullyConfigured: StoreOrderConfig = {
      whatsapp: {
        phoneE164: "967773871345",
        businessName: {
          ar: "مكتب طلبات مولفيرس",
          en: "Mulverse Order Desk",
        },
      },
      paymentMethods: defaultStoreOrderConfig.paymentMethods.map((method) => ({
        ...method,
        fields: method.fields.map((f) => ({
          ...f,
          value: "configured-value",
        })),
      })),
    };

    const refEligibility = evaluateOrderEligibility({
      app: chatgpt,
      offer: vipOffer,
      method: fullyConfigured.paymentMethods[0],
      config: fullyConfigured,
    });
    assert.equal(refEligibility.isOfferAvailable, true);
    assert.equal(refEligibility.isOfferConfirmed, false);
    assert.equal(refEligibility.offerOrigin, "reference");
    assert.equal(refEligibility.canSubmitFinancialOrder, false);
    assert.equal(refEligibility.canInquireOnWhatsapp, true);
    assert.deepEqual(refEligibility.blockReasons, ["offer-not-confirmed"]);

    const sampleEligibility = evaluateOrderEligibility({
      app: netflix,
      offer: netflixMonthly,
      method: fullyConfigured.paymentMethods[0],
      config: fullyConfigured,
    });
    assert.equal(sampleEligibility.offerOrigin, "sample");
    assert.equal(sampleEligibility.canSubmitFinancialOrder, false);
    assert.equal(sampleEligibility.canInquireOnWhatsapp, true);
    assert.deepEqual(sampleEligibility.blockReasons, ["offer-not-confirmed"]);
  });

  it("requires confirmed commercial offer AND configured WhatsApp AND configured wallet method", () => {
    const baseApp = starterCatalog.apps[0];
    const confirmedOffer = {
      ...baseApp.subscriptions[0],
      status: "active" as const,
      dataOrigin: "confirmed" as const,
    };
    const activeApp = {
      ...baseApp,
      status: "active" as const,
      subscriptions: [confirmedOffer],
    };

    const blockedByWallet = evaluateOrderEligibility({
      app: activeApp,
      offer: confirmedOffer,
      method: defaultStoreOrderConfig.paymentMethods[0],
      config: defaultStoreOrderConfig,
    });
    assert.equal(blockedByWallet.isOfferConfirmed, true);
    assert.equal(blockedByWallet.isWhatsappConfigured, true);
    assert.equal(blockedByWallet.canSubmitFinancialOrder, false);
    assert.equal(blockedByWallet.canInquireOnWhatsapp, true);
    assert.deepEqual(blockedByWallet.blockReasons, [
      "payment-method-unconfigured",
    ]);

    const configured: StoreOrderConfig = {
      whatsapp: {
        phoneE164: "+967 773 871 345",
        businessName: {
          ar: "مكتب طلبات مولفيرس",
          en: "Mulverse Order Desk",
        },
      },
      paymentMethods: defaultStoreOrderConfig.paymentMethods.map((method) => ({
        ...method,
        fields: method.fields.map((f) => ({
          ...f,
          value: "ACCT-001",
        })),
      })),
    };
    const allowed = evaluateOrderEligibility({
      app: activeApp,
      offer: confirmedOffer,
      method: configured.paymentMethods[1],
      config: configured,
    });
    assert.equal(allowed.canSubmitFinancialOrder, true);
    assert.equal(allowed.canInquireOnWhatsapp, true);
    assert.deepEqual(allowed.blockReasons, []);
  });
});

describe("WhatsApp URL and bilingual summary composer", () => {
  it("formats order details with product, plan, duration, quantity, total, currency, wallet, and safe URL", () => {
    const chatgpt = getApp("chatgpt");
    const vipOffer = getSubscription("chatgpt", "plus-vip-gpay-1m");
    if (!chatgpt || !vipOffer) {
      throw new Error("Expected ChatGPT fixtures are missing.");
    }
    const calc = calculateOfferTotal(vipOffer, 5);
    if (!calc) {
      throw new Error("Expected calculation for quantity 5.");
    }
    const jawali = defaultStoreOrderConfig.paymentMethods[1];

    const arMessage = formatOrderSummaryMessage({
      app: chatgpt,
      offer: vipOffer,
      calculation: calc,
      method: jawali,
      accountHandle: "user@example.com",
      note: "تفعيل سريع",
      locale: "ar",
      config: defaultStoreOrderConfig,
    });

    assert.ok(arMessage.includes("ChatGPT"));
    assert.ok(arMessage.includes("GPT Plus Gpay"));
    assert.ok(arMessage.includes("شهر واحد"));
    assert.ok(arMessage.includes("5"));
    assert.ok(arMessage.includes("$24.75"));
    assert.ok(arMessage.includes("USD"));
    assert.ok(arMessage.includes("محفظة جوالي"));
    assert.ok(arMessage.includes("user@example.com"));
    assert.ok(arMessage.includes("غير مؤكد تجاريًا"));

    const enMessage = formatOrderSummaryMessage({
      app: chatgpt,
      offer: vipOffer,
      calculation: calc,
      method: jawali,
      locale: "en",
      config: defaultStoreOrderConfig,
    });
    assert.ok(enMessage.includes("Mulverse Order Desk"));
    assert.ok(enMessage.includes("USD"));
    assert.ok(enMessage.includes("Jawali Wallet"));

    assert.equal(buildWhatsappOrderUrl(null, arMessage), null);
    const waUrl = buildWhatsappOrderUrl(
      defaultStoreOrderConfig.whatsapp.phoneE164,
      arMessage,
    );
    assert.ok(waUrl?.startsWith("https://wa.me/967773871345?text="));
  });
});
