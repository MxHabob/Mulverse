import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  calculateOfferTotal,
  getApp,
  getSubscription,
  type App,
  type Catalog,
  type Subscription,
} from "@mulverse/catalog";
import {
  defaultStoreOrderConfig,
  formatWhatsappDisplay,
  getWalletNumber,
  isPaymentMethodConfigured,
  normalizeWhatsappPhone,
  type StoreOrderConfig,
} from "../config/order-config.js";
import {
  buildWhatsappOrderUrl,
  evaluateOrderEligibility,
  formatOrderInquiryMessage,
  formatOrderSummaryMessage,
  formatReceiptFileSize,
  formatTransferDetailsText,
  validateReceiptImageFile,
} from "./order-flow.js";
import {
  buildSignedOrderPath,
  verifySignedOrderQuery,
} from "../server/order-signing.js";
import {
  detectReceiptImageFormat,
  isTrustedVercelBlobUrl,
  resolveReceiptDisplayUrl,
} from "../server/receipt-storage.js";

describe("default store order configuration", () => {
  it("configures official WhatsApp, Jaib (773871345), and Jawali (773871345) requiring only the account number", () => {
    assert.equal(defaultStoreOrderConfig.whatsapp.phoneE164, "967773871345");
    assert.equal(
      normalizeWhatsappPhone(defaultStoreOrderConfig.whatsapp.phoneE164),
      "967773871345",
    );
    assert.equal(
      formatWhatsappDisplay(defaultStoreOrderConfig.whatsapp.phoneE164),
      "+967773871345",
    );

    assert.deepEqual(
      defaultStoreOrderConfig.paymentMethods.map((m) => m.id),
      ["jeeb", "jawali"],
    );

    for (const method of defaultStoreOrderConfig.paymentMethods) {
      assert.equal(isPaymentMethodConfigured(method), true);
      assert.equal(getWalletNumber(method), "773871345");
      assert.equal(method.accountNumber, "773871345");
      assert.equal(method.fields, undefined);
    }
  });
});

const testReferenceOffer: Subscription = {
  id: "plus-vip-gpay-1m",
  name: { ar: "GPT Plus Gpay", en: "GPT Plus Gpay" },
  duration: { value: 1, unit: "month" },
  stock: { kind: "available" },
  warranty: { kind: "full" },
  status: "coming-soon",
  dataOrigin: "reference",
  order: 1,
};

const testSampleYerOffer: Subscription = {
  ...testReferenceOffer,
  id: "plus-sample-yer-1m",
  status: "active",
  price: { amount: 11500, currency: "YER" },
  dataOrigin: "sample",
};

const testChatgptApp: App = {
  id: "chatgpt",
  slug: "chatgpt",
  name: { ar: "ChatGPT", en: "ChatGPT" },
  description: { ar: "مساعد ذكي", en: "AI Assistant" },
  categoryId: "ai",
  status: "active",
  brand: { monogram: "GP", background: "#111", foreground: "#fff" },
  searchTerms: ["chatgpt"],
  subscriptions: [testReferenceOffer],
  order: 1,
};

const testCatalog: Catalog = {
  categories: [],
  apps: [testChatgptApp],
};

describe("order eligibility gatekeeping & distinct failure states", () => {
  it("distinguishes unconfirmed price, out-of-stock, and incomplete transfer details", () => {
    const chatgpt = getApp("chatgpt", testCatalog);
    const vipOffer = getSubscription("chatgpt", "plus-vip-gpay-1m", testCatalog);
    if (!chatgpt || !vipOffer) {
      throw new Error("Expected ChatGPT fixtures are missing.");
    }

    // 1. Unpriced reference offer (coming-soon) -> inactive & unconfirmed price, NOT out-of-stock
    const unpricedEligibility = evaluateOrderEligibility({
      app: chatgpt,
      offer: vipOffer,
      method: defaultStoreOrderConfig.paymentMethods[0],
      config: defaultStoreOrderConfig,
    });
    assert.equal(unpricedEligibility.isInStock, true);
    assert.equal(unpricedEligibility.isOfferConfirmed, false);
    assert.equal(unpricedEligibility.canSubmitFinancialOrder, false);
    assert.equal(unpricedEligibility.canInquireOnWhatsapp, true);
    assert.deepEqual(unpricedEligibility.blockReasons, [
      "offer-unavailable",
      "offer-not-confirmed",
    ]);

    // Active unpriced offer -> solely blocked by unconfirmed price
    const activeUnpricedEligibility = evaluateOrderEligibility({
      app: chatgpt,
      offer: { ...vipOffer, status: "active" as const },
      method: defaultStoreOrderConfig.paymentMethods[0],
      config: defaultStoreOrderConfig,
    });
    assert.deepEqual(activeUnpricedEligibility.blockReasons, [
      "offer-not-confirmed",
    ]);

    // 2. Priced reference offer -> still blocked by offer-not-confirmed
    const refPricedOffer = {
      ...vipOffer,
      status: "active" as const,
      price: { amount: 8, currency: "USD" },
    };
    const refEligibility = evaluateOrderEligibility({
      app: chatgpt,
      offer: refPricedOffer,
      method: defaultStoreOrderConfig.paymentMethods[0],
      config: defaultStoreOrderConfig,
    });
    assert.equal(refEligibility.isOfferAvailable, true);
    assert.equal(refEligibility.isOfferConfirmed, false);
    assert.equal(refEligibility.canSubmitFinancialOrder, false);
    assert.deepEqual(refEligibility.blockReasons, ["offer-not-confirmed"]);

    // 3. Confirmed offer that is out of stock -> blocked specifically by out-of-stock
    const confirmedOutOfStock = {
      ...vipOffer,
      status: "active" as const,
      price: { amount: 8, currency: "USD" },
      dataOrigin: "confirmed" as const,
      stock: { kind: "out-of-stock" as const },
    };
    const stockEligibility = evaluateOrderEligibility({
      app: chatgpt,
      offer: confirmedOutOfStock,
      method: defaultStoreOrderConfig.paymentMethods[0],
      config: defaultStoreOrderConfig,
    });
    assert.equal(stockEligibility.isInStock, false);
    assert.equal(stockEligibility.isOfferConfirmed, true);
    assert.equal(stockEligibility.canSubmitFinancialOrder, false);
    assert.deepEqual(stockEligibility.blockReasons, ["out-of-stock"]);

    // 4. Confirmed & in-stock offer with incomplete wallet details -> blocked by payment-method-unconfigured
    const confirmedOffer = {
      ...vipOffer,
      status: "active" as const,
      price: { amount: 8, currency: "USD" },
      dataOrigin: "confirmed" as const,
    };
    const incompleteConfig: StoreOrderConfig = {
      whatsapp: defaultStoreOrderConfig.whatsapp,
      paymentMethods: defaultStoreOrderConfig.paymentMethods.map((method) => ({
        ...method,
        accountNumber: null,
        fields: undefined,
      })),
    };
    const blockedByWallet = evaluateOrderEligibility({
      app: chatgpt,
      offer: confirmedOffer,
      method: incompleteConfig.paymentMethods[0],
      config: incompleteConfig,
    });
    assert.equal(blockedByWallet.isOfferConfirmed, true);
    assert.equal(blockedByWallet.isMethodConfigured, false);
    assert.equal(blockedByWallet.canSubmitFinancialOrder, false);
    assert.deepEqual(blockedByWallet.blockReasons, [
      "payment-method-unconfigured",
    ]);

    // 5. Confirmed, in-stock, default config -> ready for financial order
    const allowed = evaluateOrderEligibility({
      app: chatgpt,
      offer: confirmedOffer,
      method: defaultStoreOrderConfig.paymentMethods[1],
      config: defaultStoreOrderConfig,
    });
    assert.equal(allowed.canSubmitFinancialOrder, true);
    assert.equal(allowed.canInquireOnWhatsapp, true);
    assert.deepEqual(allowed.blockReasons, []);
  });
});

describe("WhatsApp URL, order summary, and transfer details", () => {
  it("formats confirmed order message with product, plan, duration, quantity, total, wallet, and confirmed warranty only", () => {
    const chatgpt = getApp("chatgpt", testCatalog);
    const vipOffer = getSubscription("chatgpt", "plus-vip-gpay-1m", testCatalog);
    if (!chatgpt || !vipOffer) {
      throw new Error("Expected ChatGPT fixtures are missing.");
    }
    const unconfirmedOffer = {
      ...vipOffer,
      status: "active" as const,
      price: { amount: 8, currency: "USD" },
    };
    const confirmedOffer = {
      ...unconfirmedOffer,
      dataOrigin: "confirmed" as const,
      bulkDiscounts: [{ minQuantity: 5, type: "percent" as const, value: 1 }],
    };
    const calc = calculateOfferTotal(confirmedOffer, 5);
    if (!calc) {
      throw new Error("Expected calculation for quantity 5.");
    }
    const jawali = defaultStoreOrderConfig.paymentMethods[1];

    // Unconfirmed offers must NOT emit unconfirmed warranty in summary
    const unconfirmedMessage = formatOrderSummaryMessage({
      app: chatgpt,
      offer: unconfirmedOffer,
      calculation: calc,
      method: jawali,
      locale: "ar",
      config: defaultStoreOrderConfig,
    });
    assert.ok(!unconfirmedMessage.includes("الضمان"));
    assert.ok(!unconfirmedMessage.includes("MV-"));
    assert.ok(unconfirmedMessage.includes("استفسار"));

    // Confirmed offers include all required fields, optional signed link, and zero wallet/ref/disclaimer leaks
    const sampleSignedUrl = "https://store.mulverse.com/order?a=chatgpt&o=plus-vip-gpay-1m&q=5&c=USD&t=1700000000&s=abc123sig";
    const arMessage = formatOrderSummaryMessage({
      app: chatgpt,
      offer: confirmedOffer,
      calculation: calc,
      method: jawali,
      accountHandle: "user@example.com",
      note: "تفعيل سريع",
      orderUrl: sampleSignedUrl,
      hasReceiptImage: true,
      locale: "ar",
      config: defaultStoreOrderConfig,
    });

    assert.ok(!arMessage.includes("MV-"));
    assert.ok(arMessage.includes("*مولفيرس — طلب جديد*"));
    assert.ok(arMessage.includes("• الخدمة: ChatGPT"));
    assert.ok(!arMessage.includes("🤖"));
    assert.ok(arMessage.includes("GPT Plus Gpay"));
    assert.ok(!arMessage.includes("المرجع"));
    assert.ok(!arMessage.includes("محفظة جوالي"));
    assert.ok(!arMessage.includes("773871345"));
    assert.ok(!arMessage.includes("لا يُعد تأكيدًا للدفع"));
    assert.ok(arMessage.includes("شهر واحد"));
    assert.ok(arMessage.includes("5"));
    assert.ok(arMessage.includes("$39.60"));
    assert.ok(arMessage.includes("USD"));
    assert.ok(arMessage.includes("الضمان"));
    assert.ok(arMessage.includes("user@example.com"));
    assert.ok(arMessage.includes(sampleSignedUrl));
    assert.ok(arMessage.includes("مرفق صورة سند التحويل"));

    const enMessage = formatOrderSummaryMessage({
      app: chatgpt,
      offer: confirmedOffer,
      calculation: calc,
      method: jawali,
      orderUrl: sampleSignedUrl,
      hasReceiptImage: true,
      locale: "en",
      config: defaultStoreOrderConfig,
    });
    assert.ok(!enMessage.includes("MV-"));
    assert.ok(enMessage.includes("*Mulverse — New Order*"));
    assert.ok(enMessage.includes("• Product: ChatGPT"));
    assert.ok(!enMessage.includes("🤖"));
    assert.ok(!enMessage.includes("Reference:"));
    assert.ok(!enMessage.includes("Jawali Wallet"));
    assert.ok(!enMessage.includes("does not confirm payment"));
    assert.ok(enMessage.includes("USD"));
    assert.ok(enMessage.includes(sampleSignedUrl));

    const inquiryMsg = formatOrderInquiryMessage({
      app: chatgpt,
      offer: confirmedOffer,
      quantity: 5,
      method: jawali,
      locale: "ar",
      config: defaultStoreOrderConfig,
    });
    assert.ok(!inquiryMsg.includes("MV-"));
    assert.ok(inquiryMsg.includes("*مولفيرس — استفسار ومساعدة*"));
    assert.ok(!inquiryMsg.includes("🤖"));
    assert.ok(inquiryMsg.includes("plus-vip-gpay-1m"));

    const transferBlock = formatTransferDetailsText({
      method: jawali,
      calculation: calc,
      isOfferConfirmed: true,
      locale: "ar",
    });
    assert.ok(!transferBlock?.includes("MV-"));
    assert.ok(transferBlock?.includes("773871345"));
    assert.ok(transferBlock?.includes("$39.60"));

    assert.equal(buildWhatsappOrderUrl(null, arMessage), null);
    const waUrl = buildWhatsappOrderUrl(
      defaultStoreOrderConfig.whatsapp.phoneE164,
      arMessage,
    );
    assert.ok(waUrl?.startsWith("https://wa.me/967773871345?text="));
    const decodedPayload = decodeURIComponent(waUrl!.split("?text=")[1]!);
    assert.ok(decodedPayload.includes("*مولفيرس — طلب جديد*"));
    assert.ok(decodedPayload.includes(sampleSignedUrl));
    assert.ok(!decodedPayload.includes("773871345"));

    // Account type attribute emitted when provided
    const enrichedOffer: Subscription = {
      ...confirmedOffer,
      attributes: [
        {
          id: "account-type",
          label: { ar: "نوع الحساب / التفعيل", en: "Account Type" },
          value: { ar: "حساب Admin عائلي (إدارة الأعضاء)", en: "Admin & Family Account" },
        },
      ],
    };
    const enrichedMsg = formatOrderSummaryMessage({
      app: chatgpt,
      offer: enrichedOffer,
      calculation: calc,
      method: jawali,
      locale: "ar",
      config: defaultStoreOrderConfig,
    });
    assert.ok(enrichedMsg.includes("نوع الحساب / التفعيل: حساب Admin عائلي"));
  });
});

describe("receipt image validation helpers", () => {
  it("validates local receipt images without server dependencies", () => {
    assert.deepEqual(
      validateReceiptImageFile({
        name: "receipt.png",
        type: "image/png",
        size: 120_000,
      }),
      { valid: true },
    );
    assert.deepEqual(
      validateReceiptImageFile({
        name: "doc.pdf",
        type: "application/pdf",
        size: 120_000,
      }),
      { valid: false, reason: "invalid-type" },
    );
    assert.deepEqual(
      validateReceiptImageFile({
        name: "vector.svg",
        type: "image/svg+xml",
        size: 12_000,
      }),
      { valid: false, reason: "invalid-type" },
    );
    assert.deepEqual(
      validateReceiptImageFile({
        name: "huge.jpg",
        type: "image/jpeg",
        size: 12 * 1024 * 1024,
      }),
      { valid: false, reason: "file-too-large" },
    );
    assert.equal(formatReceiptFileSize(2048, "en"), "2 KB");
    assert.equal(formatReceiptFileSize(2048, "ar"), "2 ك.ب");
  });
});

describe("YER local preview catalog & isolation gatekeeping", () => {
  it("keeps preview sample YER offers strictly blocked unless allowSampleOrders is enabled", () => {
    const previewChatgpt: App = {
      ...testChatgptApp,
      subscriptions: [testSampleYerOffer],
    };
    const previewOffer = previewChatgpt.subscriptions[0];

    assert.equal(previewOffer.dataOrigin, "sample");
    assert.equal(previewOffer.price?.currency, "YER");

    const prodEligibility = evaluateOrderEligibility({
      app: previewChatgpt,
      offer: previewOffer,
      method: defaultStoreOrderConfig.paymentMethods[0],
      config: defaultStoreOrderConfig,
    });
    assert.equal(prodEligibility.isOfferConfirmed, false);
    assert.equal(prodEligibility.canSubmitFinancialOrder, false);
    assert.deepEqual(prodEligibility.blockReasons, ["offer-not-confirmed"]);

    const previewEligibility = evaluateOrderEligibility({
      app: previewChatgpt,
      offer: previewOffer,
      method: defaultStoreOrderConfig.paymentMethods[0],
      config: defaultStoreOrderConfig,
      allowSampleOrders: true,
    });
    assert.equal(previewEligibility.isOfferConfirmed, false);
    assert.equal(previewEligibility.canSubmitFinancialOrder, true);
    assert.deepEqual(previewEligibility.blockReasons, []);

    const calc = calculateOfferTotal(previewOffer, 2);
    if (!calc) {
      throw new Error("Expected YER preview calculation.");
    }
    assert.equal(calc.currency, "YER");
    assert.equal(calc.discountAmount, 0);

    const prodTransferText = formatTransferDetailsText({
      method: defaultStoreOrderConfig.paymentMethods[0],
      calculation: calc,
      isOfferConfirmed: prodEligibility.isOfferConfirmed,
      locale: "ar",
    });
    assert.ok(prodTransferText?.includes("السعر قيد التأكيد"));
    assert.ok(!prodTransferText?.includes("YER"));

    const previewTransferText = formatTransferDetailsText({
      method: defaultStoreOrderConfig.paymentMethods[0],
      calculation: calc,
      isOfferConfirmed: previewEligibility.isOfferConfirmed,
      allowSampleOrders: true,
      locale: "ar",
    });
    assert.ok(previewTransferText?.includes("YER"));
    assert.ok(previewTransferText?.includes("773871345"));

    const arSummary = formatOrderSummaryMessage({
      app: previewChatgpt,
      offer: previewOffer,
      calculation: calc,
      method: defaultStoreOrderConfig.paymentMethods[0],
      allowSampleOrders: true,
      locale: "ar",
      config: defaultStoreOrderConfig,
    });
    assert.ok(arSummary.includes("طلب جديد"));
    assert.ok(!arSummary.includes("MV-"));
    assert.ok(arSummary.includes("YER"));
    assert.ok(!arSummary.includes("773871345"));
    assert.ok(!arSummary.includes("الضمان"));

    const enTransferText = formatTransferDetailsText({
      method: defaultStoreOrderConfig.paymentMethods[0],
      calculation: calc,
      isOfferConfirmed: previewEligibility.isOfferConfirmed,
      allowSampleOrders: true,
      locale: "en",
    });
    assert.ok(enTransferText?.includes("YER"));
    assert.ok(!enTransferText?.includes("YER (YER)"));

    const enSummary = formatOrderSummaryMessage({
      app: previewChatgpt,
      offer: previewOffer,
      calculation: calc,
      method: defaultStoreOrderConfig.paymentMethods[0],
      allowSampleOrders: true,
      locale: "en",
      config: defaultStoreOrderConfig,
    });
    assert.ok(enSummary.includes("YER"));
    assert.ok(!enSummary.includes("YER (YER)"));
  });
});

describe("signed tamper-proof order link verification", () => {
  it("verifies untampered catalog order tokens and rejects tampered URL parameters", () => {
    const confirmedOffer: Subscription = {
      ...testReferenceOffer,
      status: "active",
      price: { amount: 1100, currency: "YER" },
      dataOrigin: "confirmed",
    };
    const signedCatalog: Catalog = {
      categories: [],
      apps: [{ ...testChatgptApp, subscriptions: [confirmedOffer] }],
    };
    const env = { MULVERSE_ORDER_SIGNING_SECRET: "test-secret-key-mulverse-2026" };
    const sig = buildSignedOrderPath({
      appSlug: "chatgpt",
      offerId: confirmedOffer.id,
      quantity: 2,
      currency: "YER",
      unitAmount: 1100,
      totalAmount: 2200,
      issuedAt: 1700000100,
    });
    assert.ok(sig.startsWith("/order?k="));

    // Valid compact token verification (including wrapped whitespace resilience from mobile copy-paste)
    const validPath = buildSignedOrderPath({
      appSlug: "chatgpt",
      offerId: confirmedOffer.id,
      quantity: 2,
      currency: "YER",
      unitAmount: 1100,
      totalAmount: 2200,
      issuedAt: 1700000100,
    });
    const wrappedTokenUrl = new URL(
      `https://store.mulverse.com${validPath.slice(0, 20)}%20${validPath.slice(20)}`,
    );
    const validRes = verifySignedOrderQuery({
      url: wrappedTokenUrl,
      catalog: signedCatalog,
    });
    assert.equal(validRes.validSignature, true);
    assert.equal(validRes.calculation?.total, 2200);

    // Tampered quantity must fail verification even if URL attempts fake values
    const tamperedUrl = new URL(`https://store.mulverse.com${sig}`);
    tamperedUrl.searchParams.set("q", "5");
    const tamperedRes = verifySignedOrderQuery({
      url: tamperedUrl,
      catalog: signedCatalog,
    });
    assert.equal(tamperedRes.validSignature, false);
    assert.equal(tamperedRes.reason, "invalid-signature");
    // Catalog calculation remains truthful to real catalog price for 5 units (never accepts fake price params)
    assert.equal(tamperedRes.calculation?.total, 5500);
    assert.ok(env.MULVERSE_ORDER_SIGNING_SECRET.length > 0);
  });

  it("cryptographically binds receipt references, validates magic bytes, and blocks untrusted blob domains", () => {
    const confirmedOffer: Subscription = {
      ...testReferenceOffer,
      status: "active",
      price: { amount: 1100, currency: "YER" },
      dataOrigin: "confirmed",
    };
    const signedCatalog: Catalog = {
      categories: [],
      apps: [{ ...testChatgptApp, subscriptions: [confirmedOffer] }],
    };

    const blobReceiptUrl =
      "https://abc123.public.blob.vercel-storage.com/receipts/2026-12/chatgpt-1234.png";
    const signedWithReceipt = buildSignedOrderPath({
      appSlug: "chatgpt",
      offerId: confirmedOffer.id,
      quantity: 1,
      currency: "YER",
      unitAmount: 1100,
      totalAmount: 1100,
      issuedAt: 1700000200,
      receiptRef: blobReceiptUrl,
    });

    const verified = verifySignedOrderQuery({
      url: new URL(`https://store.mulverse.com${signedWithReceipt}`),
      catalog: signedCatalog,
    });
    assert.equal(verified.validSignature, true);
    assert.equal(verified.receiptRef, blobReceiptUrl);
    assert.equal(resolveReceiptDisplayUrl(verified.receiptRef), blobReceiptUrl);

    // Reject untrusted / spoofed image hosts
    assert.equal(isTrustedVercelBlobUrl(blobReceiptUrl), true);
    assert.equal(
      isTrustedVercelBlobUrl("https://evil.example.com/fake-receipt.png"),
      false,
    );
    assert.equal(
      resolveReceiptDisplayUrl("https://evil.example.com/fake-receipt.png"),
      undefined,
    );

    // Binary magic-byte validation
    const pngBytes = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0,
    ]);
    const svgBytes = new TextEncoder().encode("<svg><script>alert(1)</script></svg>");
    assert.deepEqual(detectReceiptImageFormat(pngBytes), {
      mimeType: "image/png",
      extension: "png",
    });
    assert.equal(detectReceiptImageFormat(svgBytes), null);
  });
});
