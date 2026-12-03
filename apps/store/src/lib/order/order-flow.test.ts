import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  calculateOfferTotal,
  getApp,
  getSubscription,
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
  it("blocks financial transfer for unpriced or reference offers even when payment config is set", () => {
    const chatgpt = getApp("chatgpt");
    const vipOffer = getSubscription("chatgpt", "plus-vip-gpay-1m");
    if (!chatgpt || !vipOffer) {
      throw new Error("Expected ChatGPT fixtures are missing.");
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

    // Unpriced reference offer (supplier cost separated) stays non-orderable for financial transfer, while allowing honest WhatsApp inquiry
    const unpricedEligibility = evaluateOrderEligibility({
      app: chatgpt,
      offer: vipOffer,
      method: fullyConfigured.paymentMethods[0],
      config: fullyConfigured,
    });
    assert.equal(unpricedEligibility.isOfferAvailable, false);
    assert.equal(unpricedEligibility.isOfferConfirmed, false);
    assert.equal(unpricedEligibility.canSubmitFinancialOrder, false);
    assert.equal(unpricedEligibility.canInquireOnWhatsapp, true);

    const inquiryMsg = formatOrderSummaryMessage({
      app: chatgpt,
      offer: vipOffer,
      quantity: 2,
      method: fullyConfigured.paymentMethods[0],
      locale: "ar",
      config: fullyConfigured,
    });
    assert.ok(inquiryMsg.includes("ChatGPT"));
    assert.ok(inquiryMsg.includes("قيد التأكيد"));
    assert.ok(inquiryMsg.includes("2"));

    // Even if a retail USD price is temporarily set while dataOrigin is still "reference", transfer remains blocked
    const refPricedOffer = {
      ...vipOffer,
      status: "active" as const,
      price: { amount: 8, currency: "USD" },
    };
    const refEligibility = evaluateOrderEligibility({
      app: chatgpt,
      offer: refPricedOffer,
      method: fullyConfigured.paymentMethods[0],
      config: fullyConfigured,
    });
    assert.equal(refEligibility.isOfferAvailable, true);
    assert.equal(refEligibility.isOfferConfirmed, false);
    assert.equal(refEligibility.canSubmitFinancialOrder, false);
    assert.equal(refEligibility.canInquireOnWhatsapp, true);
    assert.deepEqual(refEligibility.blockReasons, ["offer-not-confirmed"]);
  });

  it("requires confirmed commercial USD offer AND configured WhatsApp AND configured wallet method", () => {
    const chatgpt = getApp("chatgpt");
    const vipOffer = getSubscription("chatgpt", "plus-vip-gpay-1m");
    if (!chatgpt || !vipOffer) {
      throw new Error("Expected ChatGPT fixtures are missing.");
    }

    const confirmedOffer = {
      ...vipOffer,
      status: "active" as const,
      price: { amount: 8, currency: "USD" },
      dataOrigin: "confirmed" as const,
    };

    const blockedByWallet = evaluateOrderEligibility({
      app: chatgpt,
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
      app: chatgpt,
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
  it("formats order details with product, plan, duration, quantity, total, USD currency, wallet, and safe URL", () => {
    const chatgpt = getApp("chatgpt");
    const vipOffer = getSubscription("chatgpt", "plus-vip-gpay-1m");
    if (!chatgpt || !vipOffer) {
      throw new Error("Expected ChatGPT fixtures are missing.");
    }
    const retailOffer = {
      ...vipOffer,
      status: "active" as const,
      price: { amount: 8, currency: "USD" },
    };
    const calc = calculateOfferTotal(retailOffer, 5);
    if (!calc) {
      throw new Error("Expected calculation for quantity 5.");
    }
    const jawali = defaultStoreOrderConfig.paymentMethods[1];

    const arMessage = formatOrderSummaryMessage({
      app: chatgpt,
      offer: retailOffer,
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
    assert.ok(arMessage.includes("$39.60"));
    assert.ok(arMessage.includes("USD"));
    assert.ok(arMessage.includes("محفظة جوالي"));
    assert.ok(arMessage.includes("user@example.com"));
    assert.ok(arMessage.includes("غير مؤكد تجاريًا"));

    const enMessage = formatOrderSummaryMessage({
      app: chatgpt,
      offer: retailOffer,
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
