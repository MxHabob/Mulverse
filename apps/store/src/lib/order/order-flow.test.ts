import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  calculateOfferTotal,
  clampOrderQuantity,
  getApp,
  getApplicableBulkDiscount,
  getMaxOrderQuantity,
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
  editorialMostUsedSlugs,
  filterAndSortStoreApps,
  getEditorialMostUsedApps,
  getOffersForGroup,
  getOrbitRows,
  getSearchSuggestionApps,
  isAppOutOfStock,
  partitionAppOffers,
  shouldUseComparisonColumns,
  sortOffersByLowestPrice,
} from "../catalog-helpers.js";
import { createStoreClient } from "../client/store-client.js";
import {
  buildWhatsappNativeUrl,
  buildWhatsappOrderUrl,
  buildWhatsappWebUrl,
  evaluateOrderEligibility,
  formatOrderInquiryMessage,
  formatOrderSummaryMessage,
  formatTransferDetailsText,
} from "./order-flow.js";
import {
  buildSignedOrderPath,
  verifySignedOrderQuery,
} from "../server/order-signing.js";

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

const testUnpricedReferenceOffer: Subscription = {
  ...testReferenceOffer,
  id: "plus-ref-coming-soon-1m",
  name: { ar: "GPT Plus Gpay", en: "GPT Plus Gpay" },
  price: undefined,
  status: "coming-soon",
  dataOrigin: "reference",
  order: 2,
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
  subscriptions: [testReferenceOffer, testUnpricedReferenceOffer],
  order: 1,
};

const testCatalog: Catalog = {
  categories: [],
  apps: [testChatgptApp],
};

describe("order eligibility gatekeeping & distinct failure states", () => {
  it("distinguishes unconfirmed price, out-of-stock, and incomplete transfer details", () => {
    const chatgpt = getApp("chatgpt", testCatalog);
    const vipOffer = getSubscription(
      "chatgpt",
      "plus-ref-coming-soon-1m",
      testCatalog,
    );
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
    const vipOffer = getSubscription(
      "chatgpt",
      "plus-ref-coming-soon-1m",
      testCatalog,
    );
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
    const sampleSignedUrl =
      "https://store.mulverse.com/order?a=chatgpt&o=plus-vip-gpay-1m&q=5&c=USD&t=1700000000&s=abc123sig";
    const arMessage = formatOrderSummaryMessage({
      app: chatgpt,
      offer: confirmedOffer,
      calculation: calc,
      method: jawali,
      accountHandle: "user@example.com",
      note: "تفعيل سريع",
      orderUrl: sampleSignedUrl,
      locale: "ar",
      config: defaultStoreOrderConfig,
    });

    assert.ok(!arMessage.includes("MV-"));
    assert.ok(
      arMessage.startsWith(
        "✦ مالفيرس | Mulverse — طلب جديد\n────────────────\n",
      ),
    );
    assert.ok(!arMessage.includes("────────────────────"));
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
    assert.ok(arMessage.includes("إرفاق صورة سند التحويل"));

    const enMessage = formatOrderSummaryMessage({
      app: chatgpt,
      offer: confirmedOffer,
      calculation: calc,
      method: jawali,
      orderUrl: sampleSignedUrl,
      locale: "en",
      config: defaultStoreOrderConfig,
    });
    assert.ok(!enMessage.includes("MV-"));
    assert.ok(
      enMessage.startsWith(
        "✦ Mulverse | مالفيرس — New Order\n────────────────\n",
      ),
    );
    assert.ok(!enMessage.includes("────────────────────"));
    assert.ok(enMessage.includes("• Product: ChatGPT"));
    assert.ok(!enMessage.includes("🤖"));
    assert.ok(!enMessage.includes("Reference:"));
    assert.ok(!enMessage.includes("Jawali Wallet"));
    assert.ok(!enMessage.includes("does not confirm payment"));
    assert.ok(enMessage.includes("USD"));
    assert.ok(enMessage.includes(sampleSignedUrl));

    const sampleCheckoutUrl =
      "https://store.mulverse.com/checkout?app=chatgpt&offer=plus-ref-coming-soon-1m&qty=5";
    const inquiryMsg = formatOrderInquiryMessage({
      app: chatgpt,
      offer: confirmedOffer,
      quantity: 5,
      method: jawali,
      inquiryUrl: sampleCheckoutUrl,
      locale: "ar",
      config: defaultStoreOrderConfig,
    });
    assert.ok(!inquiryMsg.includes("MV-"));
    assert.ok(
      inquiryMsg.startsWith(
        "✦ مالفيرس | Mulverse — استفسار ومساعدة\n────────────────\n",
      ),
    );
    assert.ok(!inquiryMsg.includes("────────────────────"));
    assert.ok(!inquiryMsg.includes("🤖"));
    assert.ok(!inquiryMsg.includes("المرجع"));
    assert.ok(inquiryMsg.includes(`• رابط الباقة:\n${sampleCheckoutUrl}`));

    const enInquiryMsg = formatOrderInquiryMessage({
      app: chatgpt,
      offer: confirmedOffer,
      quantity: 5,
      method: jawali,
      inquiryUrl: sampleCheckoutUrl,
      locale: "en",
      config: defaultStoreOrderConfig,
    });
    assert.ok(
      enInquiryMsg.startsWith(
        "✦ Mulverse | مالفيرس — Inquiry & Support\n────────────────\n",
      ),
    );
    assert.ok(!enInquiryMsg.includes("Reference:"));
    assert.ok(enInquiryMsg.includes(`• Package link:\n${sampleCheckoutUrl}`));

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
    assert.equal(buildWhatsappNativeUrl(null, arMessage), null);
    assert.equal(buildWhatsappWebUrl(null, arMessage), null);
    const waUrl = buildWhatsappOrderUrl(
      defaultStoreOrderConfig.whatsapp.phoneE164,
      arMessage,
    );
    assert.ok(waUrl?.startsWith("https://wa.me/967773871345?text="));
    const nativeUrl = buildWhatsappNativeUrl(
      defaultStoreOrderConfig.whatsapp.phoneE164,
      arMessage,
    );
    assert.ok(
      nativeUrl?.startsWith("whatsapp://send?phone=967773871345&text="),
    );
    const desktopWebUrl = buildWhatsappWebUrl(
      defaultStoreOrderConfig.whatsapp.phoneE164,
      arMessage,
    );
    assert.ok(
      desktopWebUrl?.startsWith(
        "https://web.whatsapp.com/send?phone=967773871345&text=",
      ),
    );
    const decodedPayload = decodeURIComponent(waUrl!.split("?text=")[1]!);
    assert.ok(decodedPayload.includes("✦ مالفيرس | Mulverse — طلب جديد"));
    assert.ok(decodedPayload.includes(sampleSignedUrl));
    assert.ok(!decodedPayload.includes("773871345"));

    // Account type and supplier-code attributes emitted when provided
    const enrichedOffer: Subscription = {
      ...confirmedOffer,
      attributes: [
        {
          id: "account-type",
          label: { ar: "نوع الحساب / التفعيل", en: "Account Type" },
          value: {
            ar: "حساب Admin عائلي (إدارة الأعضاء)",
            en: "Admin & Family Account",
          },
        },
        {
          id: "supplier-code",
          label: { ar: "المزود", en: "Provider" },
          value: { ar: "mulverse-SD", en: "mulverse-SD" },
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
    assert.ok(enrichedMsg.includes("• المزود: mulverse-SD"));
    assert.ok(enrichedMsg.includes("نوع الحساب / التفعيل: حساب Admin عائلي"));

    const enrichedInquiry = formatOrderInquiryMessage({
      app: chatgpt,
      offer: enrichedOffer,
      quantity: 1,
      method: jawali,
      locale: "en",
      config: defaultStoreOrderConfig,
    });
    assert.ok(enrichedInquiry.includes("• Provider: mulverse-SD"));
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
    const env = {
      MULVERSE_ORDER_SIGNING_SECRET: "test-secret-key-mulverse-2026",
    };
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

  it("requests signed order links cleanly through the unified browser storeClient", async () => {
    let capturedUrl = "";
    let capturedMethod = "";
    const mockFetch = (async (
      input: string | URL | Request,
      init?: RequestInit,
    ) => {
      capturedUrl = String(input);
      capturedMethod = init?.method ?? "GET";
      return new Response(
        JSON.stringify({
          signedPath: "/order?k=abc.sig",
          url: "https://store.mulverse.com/order?k=abc.sig",
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    }) as unknown as typeof fetch;

    const client = createStoreClient({
      baseUrl: "https://store.mulverse.com",
      fetchImpl: mockFetch,
    });
    const res = await client.createSignedOrderLink({
      app: "chatgpt",
      offer: "plus-1m",
      qty: 1,
      currency: "YER",
    });

    assert.equal(capturedUrl, "https://store.mulverse.com/api/order-link");
    assert.equal(capturedMethod, "POST");
    assert.equal(res?.url, "https://store.mulverse.com/order?k=abc.sig");
  });
});

describe("offer price sorting", () => {
  it("sorts available offers strictly from lowest price to highest price", () => {
    const unsorted: Subscription[] = [
      {
        ...testReferenceOffer,
        id: "chatgpt-business",
        status: "active",
        price: { amount: 13650, currency: "YER" },
        order: 1,
      },
      {
        ...testReferenceOffer,
        id: "chatgpt-plus-7650",
        status: "active",
        price: { amount: 7650, currency: "YER" },
        order: 2,
      },
      {
        ...testReferenceOffer,
        id: "chatgpt-oos-low",
        status: "active",
        stock: { kind: "out-of-stock" },
        price: { amount: 1500, currency: "YER" },
        order: 3,
      },
      {
        ...testReferenceOffer,
        id: "chatgpt-plus-4350",
        status: "active",
        price: { amount: 4350, currency: "YER" },
        order: 4,
      },
      {
        ...testReferenceOffer,
        id: "chatgpt-3m-5250",
        status: "active",
        price: { amount: 5250, currency: "YER" },
        order: 5,
      },
    ];

    const sorted = sortOffersByLowestPrice(unsorted);
    assert.deepEqual(
      sorted.map((entry) => entry.id),
      [
        "chatgpt-plus-4350",
        "chatgpt-3m-5250",
        "chatgpt-plus-7650",
        "chatgpt-business",
        "chatgpt-oos-low",
      ],
    );
  });

  it("excludes out-of-stock apps from homepage most-used roster and pushes them below in-stock apps in catalog", () => {
    const inStockChatgpt: App = {
      ...testChatgptApp,
      id: "chatgpt",
      slug: "chatgpt",
      order: 1,
      subscriptions: [
        {
          ...testReferenceOffer,
          id: "gpt-1",
          status: "active",
          stock: { kind: "available" },
          price: { amount: 4350, currency: "YER" },
          dataOrigin: "confirmed",
        },
      ],
    };
    const outOfStockNetflix: App = {
      ...testChatgptApp,
      id: "netflix",
      slug: "netflix",
      name: { ar: "Netflix", en: "Netflix" },
      order: 2,
      subscriptions: [
        {
          ...testReferenceOffer,
          id: "nf-1",
          status: "active",
          stock: { kind: "out-of-stock" },
          price: { amount: 3450, currency: "YER" },
          dataOrigin: "confirmed",
        },
      ],
    };
    const inStockSpotify: App = {
      ...testChatgptApp,
      id: "spotify",
      slug: "spotify",
      name: { ar: "Spotify", en: "Spotify" },
      order: 3,
      subscriptions: [
        {
          ...testReferenceOffer,
          id: "sp-1",
          status: "active",
          stock: { kind: "available" },
          price: { amount: 1200, currency: "YER" },
          dataOrigin: "confirmed",
        },
      ],
    };

    assert.equal(isAppOutOfStock(inStockChatgpt), false);
    assert.equal(isAppOutOfStock(outOfStockNetflix), true);

    const featured = getEditorialMostUsedApps([
      inStockChatgpt,
      outOfStockNetflix,
      inStockSpotify,
    ]);
    assert.deepEqual(
      featured.map((a) => a.slug),
      ["chatgpt", "spotify"],
    );

    const catalogSorted = filterAndSortStoreApps(
      [outOfStockNetflix, inStockSpotify, inStockChatgpt],
      { locale: "ar", sort: "featured" },
    );
    assert.deepEqual(
      catalogSorted.map((a) => a.slug),
      ["chatgpt", "spotify", "netflix"],
    );
  });
});

describe("bulk discount active tier selection and stock bounding", () => {
  it("resolves only the single highest matching bulk tier and flags tiers above available stock", () => {
    const bulkOffer: Subscription = {
      ...testReferenceOffer,
      id: "chatgpt-upi-1m",
      status: "active",
      stock: { kind: "limited", quantity: 18, lowStockThreshold: 5 },
      price: { amount: 3750, currency: "YER" },
      dataOrigin: "confirmed",
      bulkDiscounts: [
        { minQuantity: 5, type: "percent", value: 1.8 },
        { minQuantity: 10, type: "percent", value: 3.6 },
        { minQuantity: 25, type: "percent", value: 4 },
        { minQuantity: 80, type: "percent", value: 9 },
      ],
    };

    const maxQty = getMaxOrderQuantity(bulkOffer);
    assert.equal(maxQty, 18);
    assert.equal(
      getApplicableBulkDiscount(bulkOffer.bulkDiscounts, 4),
      undefined,
    );
    assert.equal(
      getApplicableBulkDiscount(bulkOffer.bulkDiscounts, 5)?.minQuantity,
      5,
    );
    assert.equal(
      getApplicableBulkDiscount(bulkOffer.bulkDiscounts, 18)?.minQuantity,
      10,
    );

    // Clamping a tier above stock bounds quantity to available stock (18) -> tier 10+ applies cleanly
    const clampedFrom80 = clampOrderQuantity(bulkOffer, 80);
    assert.equal(clampedFrom80, 18);
    assert.equal(
      getApplicableBulkDiscount(bulkOffer.bulkDiscounts, clampedFrom80)
        ?.minQuantity,
      10,
    );

    const calc = calculateOfferTotal(bulkOffer, 10);
    assert.equal(calc?.quantity, 10);
    assert.equal(calc?.discountAmount, 1350);
    assert.equal(calc?.total, 36150);
  });
});

describe("popularity sorting, Shahid placement, orbits, and search suggestions", () => {
  it("places shahid-vip directly after canva in editorialMostUsedSlugs and sorts entertainment by fame", () => {
    const canvaIdx = editorialMostUsedSlugs.indexOf("canva");
    const shahidIdx = editorialMostUsedSlugs.indexOf("shahid-vip");
    assert.ok(canvaIdx >= 0 && shahidIdx === canvaIdx + 1);

    const makeEntertainment = (slug: string, order: number): App => ({
      ...testChatgptApp,
      id: slug,
      slug,
      name: { ar: slug, en: slug },
      categoryId: "entertainment",
      order,
      subscriptions: [
        {
          ...testReferenceOffer,
          id: `${slug}-1`,
          status: "active",
          stock: { kind: "available" },
          price: { amount: 1500, currency: "YER" },
          dataOrigin: "confirmed",
        },
      ],
    });

    const crunchy = makeEntertainment("crunchyroll", 40);
    const shahid = makeEntertainment("shahid-vip", 79);
    const prime = makeEntertainment("prime-video", 78);
    const netflix = makeEntertainment("netflix", 14);
    const youtube = makeEntertainment("youtube", 12);

    const sorted = filterAndSortStoreApps(
      [crunchy, shahid, prime, netflix, youtube],
      {
        categoryId: "entertainment",
        sort: "featured",
        locale: "ar",
      },
    );

    assert.deepEqual(
      sorted.map((a) => a.slug),
      ["youtube", "netflix", "shahid-vip", "prime-video", "crunchyroll"],
    );

    const customNew = makeEntertainment("iqiyi", 174);
    const rows = getOrbitRows([youtube, netflix, shahid, prime, customNew]);
    const combinedOrbits = new Set(
      [...rows.primary, ...rows.secondary].map((a) => a.slug),
    );
    assert.equal(combinedOrbits.has("shahid-vip"), true);
    assert.equal(combinedOrbits.has("iqiyi"), true);

    const suggestions = getSearchSuggestionApps([
      youtube,
      netflix,
      shahid,
      prime,
      customNew,
    ]);
    assert.equal(
      suggestions.some((a) => a.slug === "shahid-vip"),
      true,
    );
  });
});

describe("partitionAppOffers shared modal and checkout offer partitioning", () => {
  const baseApp: App = {
    ...testChatgptApp,
    id: "gmail",
    slug: "gmail",
    name: { en: "Gmail", ar: "Gmail" },
    categoryId: "productivity",
    description: { en: "Email", ar: "بريد" },
    status: "active",
    searchTerms: ["gmail"],
    offerGroups: [
      { id: "private", label: { en: "Private", ar: "حساب خاص" }, order: 1 },
      { id: "codes", label: { en: "Codes", ar: "مفاتيح وأكواد" }, order: 2 },
      { id: "oos-only", label: { en: "Empty", ar: "مجموعة فارغة" }, order: 3 },
    ],
    subscriptions: [
      {
        ...testReferenceOffer,
        id: "oos-cheap",
        order: 1,
        groupId: "oos-only",
        name: { en: "OOS Cheap", ar: "نفد رخيص" },
        status: "active",
        stock: { kind: "out-of-stock" },
        price: { amount: 150, currency: "YER" },
        dataOrigin: "confirmed",
      },
      {
        ...testReferenceOffer,
        id: "in-stock-higher",
        order: 2,
        groupId: "codes",
        name: { en: "In Stock 2", ar: "متوفر 2" },
        status: "active",
        stock: { kind: "limited", quantity: 10 },
        price: { amount: 500, currency: "YER" },
        dataOrigin: "confirmed",
      },
      {
        ...testReferenceOffer,
        id: "in-stock-cheaper",
        order: 3,
        groupId: "private",
        name: { en: "In Stock 1", ar: "متوفر 1" },
        status: "active",
        stock: { kind: "limited", quantity: 5 },
        price: { amount: 200, currency: "YER" },
        dataOrigin: "confirmed",
      },
    ],
  };

  it("separates available offers from out-of-stock offers and keeps only non-empty active groups", () => {
    const partition = partitionAppOffers(baseApp);

    assert.deepEqual(
      partition.orderedOffers.map((offer) => offer.id),
      ["in-stock-cheaper", "in-stock-higher", "oos-cheap"],
    );
    assert.deepEqual(
      partition.availableOrderedOffers.map((offer) => offer.id),
      ["in-stock-cheaper", "in-stock-higher"],
    );
    assert.deepEqual(
      partition.outOfStockOrderedOffers.map((offer) => offer.id),
      ["oos-cheap"],
    );
    assert.equal(partition.hasMixedStockOffers, true);
    assert.deepEqual(
      partition.primaryPoolOffers.map((offer) => offer.id),
      ["in-stock-cheaper", "in-stock-higher"],
    );
    assert.deepEqual(
      partition.offerGroups.map((group) => group.id),
      ["private", "codes"],
    );
    assert.equal(partition.hasMultipleGroups, true);
    assert.deepEqual(
      getOffersForGroup(partition, "codes").map((offer) => offer.id),
      ["in-stock-higher"],
    );
    assert.equal(
      shouldUseComparisonColumns(partition, partition.primaryPoolOffers),
      false,
    );
  });

  it("falls back to orderedOffers when all offers are out of stock", () => {
    const allOosApp: App = {
      ...baseApp,
      offerGroups: undefined,
      subscriptions: baseApp.subscriptions.map((sub) => ({
        ...sub,
        stock: { kind: "out-of-stock" as const },
      })),
    };

    const partition = partitionAppOffers(allOosApp);
    assert.equal(partition.hasMixedStockOffers, false);
    assert.equal(partition.availableOrderedOffers.length, 0);
    assert.equal(partition.outOfStockOrderedOffers.length, 3);
    assert.equal(partition.primaryPoolOffers.length, 3);
    assert.equal(
      shouldUseComparisonColumns(partition, partition.primaryPoolOffers),
      true,
    );
  });
});
