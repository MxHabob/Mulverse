import { getText, isOfferInStock, isOfferOrderable } from "@mulverse/catalog";
import type {
  App,
  DataOrigin,
  OfferCalculation,
  Subscription,
} from "@mulverse/catalog";
import {
  formatStoreDuration,
  formatStorePrice,
  formatStoreWarranty,
  resolveOfferDataOrigin,
} from "#lib/catalog-format.js";
import {
  getWalletNumber,
  isPaymentMethodConfigured,
  normalizeWhatsappPhone,
  type LocalTransferMethod,
  type StoreOrderConfig,
} from "#lib/config/order-config.js";
import type { StoreLocale } from "#lib/i18n.js";
import { m } from "#lib/paraglide/messages.js";

export type OrderBlockReason =
  | "missing-selection"
  | "out-of-stock"
  | "offer-unavailable"
  | "offer-not-confirmed"
  | "whatsapp-unconfigured"
  | "payment-method-unconfigured";

export type OrderEligibility = {
  isSelectionValid: boolean;
  isInStock: boolean;
  isOfferActive: boolean;
  isPriceDefined: boolean;
  isOfferAvailable: boolean;
  isOfferConfirmed: boolean;
  offerOrigin: DataOrigin;
  isWhatsappConfigured: boolean;
  isMethodConfigured: boolean;
  /** Strictly true only when an authentic commercial order & local transfer can proceed. */
  canSubmitFinancialOrder: boolean;
  /** True when the customer can open a non-binding WhatsApp inquiry about the selected item. */
  canInquireOnWhatsapp: boolean;
  blockReasons: readonly OrderBlockReason[];
};

export function evaluateOrderEligibility(params: {
  app: App | undefined;
  offer: Subscription | undefined;
  method: LocalTransferMethod | undefined;
  config: StoreOrderConfig;
  allowSampleOrders?: boolean;
}): OrderEligibility {
  const { app, offer, method, config, allowSampleOrders = false } = params;
  const blockReasons: OrderBlockReason[] = [];
  const isWhatsappConfigured = Boolean(
    normalizeWhatsappPhone(config.whatsapp.phoneE164),
  );
  const isMethodConfigured = isPaymentMethodConfigured(method);

  if (!app || !offer) {
    blockReasons.push("missing-selection");
    return {
      isSelectionValid: false,
      isInStock: false,
      isOfferActive: false,
      isPriceDefined: false,
      isOfferAvailable: false,
      isOfferConfirmed: false,
      offerOrigin: "sample",
      isWhatsappConfigured,
      isMethodConfigured,
      canSubmitFinancialOrder: false,
      canInquireOnWhatsapp: false,
      blockReasons,
    };
  }

  const offerOrigin = resolveOfferDataOrigin(offer);
  const isInStock = isOfferInStock(offer);
  const isOfferActive = app.status === "active" && offer.status === "active";
  const isPriceDefined = offer.price !== undefined;
  const isOfferAvailable = isOfferOrderable(app, offer);
  const isOfferConfirmed = offerOrigin === "confirmed" && isPriceDefined;
  const isOfferOrderEligible =
    isOfferConfirmed ||
    (allowSampleOrders && offerOrigin === "sample" && isPriceDefined);

  if (!isInStock) {
    blockReasons.push("out-of-stock");
  } else if (!isOfferActive) {
    blockReasons.push("offer-unavailable");
  }
  if (!isOfferOrderEligible) blockReasons.push("offer-not-confirmed");
  if (!isWhatsappConfigured) blockReasons.push("whatsapp-unconfigured");
  if (!isMethodConfigured) blockReasons.push("payment-method-unconfigured");

  return {
    isSelectionValid: true,
    isInStock,
    isOfferActive,
    isPriceDefined,
    isOfferAvailable,
    isOfferConfirmed,
    offerOrigin,
    isWhatsappConfigured,
    isMethodConfigured,
    canSubmitFinancialOrder: blockReasons.length === 0,
    canInquireOnWhatsapp: isWhatsappConfigured,
    blockReasons,
  };
}

// Start Arabic headers with an Arabic character after ✦ so Unicode Bidi aligns
// the entire line flush-right in RTL WhatsApp bubbles (matching body & footer).
const WHATSAPP_BRAND_HEADER_AR = "✦ مالفيرس | Mulverse";
const WHATSAPP_BRAND_HEADER_EN = "✦ Mulverse | مالفيرس";
// 16 box-drawing horizontal chars stay on a single line even inside narrow
// WhatsApp link-preview bubbles on mobile screens.
const WHATSAPP_DIVIDER = "────────────────";

export function buildWhatsappOrderUrl(
  phoneE164: string | null | undefined,
  message: string,
): string | null {
  const digits = normalizeWhatsappPhone(phoneE164);
  if (!digits) return null;
  const trimmed = message.trim();
  if (!trimmed) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(trimmed)}`;
}

export function buildWhatsappNativeUrl(
  phoneE164: string | null | undefined,
  message: string,
): string | null {
  const digits = normalizeWhatsappPhone(phoneE164);
  if (!digits) return null;
  const trimmed = message.trim();
  if (!trimmed) return null;
  return `whatsapp://send?phone=${digits}&text=${encodeURIComponent(trimmed)}`;
}

export function buildWhatsappWebUrl(
  phoneE164: string | null | undefined,
  message: string,
): string | null {
  const digits = normalizeWhatsappPhone(phoneE164);
  if (!digits) return null;
  const trimmed = message.trim();
  if (!trimmed) return null;
  return `https://web.whatsapp.com/send?phone=${digits}&text=${encodeURIComponent(trimmed)}`;
}

export function openWhatsappDirect(
  phoneE164: string | null | undefined,
  message: string,
): boolean {
  const fallbackUrl = buildWhatsappOrderUrl(phoneE164, message);
  const desktopWebUrl = buildWhatsappWebUrl(phoneE164, message);
  const nativeUrl = buildWhatsappNativeUrl(phoneE164, message);
  if (!fallbackUrl || !desktopWebUrl || !nativeUrl || typeof window === "undefined") {
    return false;
  }

  const ua = window.navigator.userAgent ?? "";
  const isMobile = /Android|iPhone|iPad|iPod|Mobile|IEMobile|Opera Mini/i.test(
    ua,
  );

  if (!isMobile) {
    // Open WhatsApp Web directly on desktop to skip the intermediate
    // api.whatsapp.com landing page and OS xdg-open confirmation popup.
    const popup = window.open(desktopWebUrl, "_blank", "noopener,noreferrer");
    if (!popup) {
      window.location.assign(desktopWebUrl);
    }
    return true;
  }

  // Launch WhatsApp directly via its native URI scheme so mobile browsers hand
  // off straight to the app without opening an intermediate api.whatsapp.com
  // tab — returning from WhatsApp keeps the customer right on store.mulverse.com.
  let appOpened = false;
  let fallbackTimer = 0;

  const cleanup = () => {
    appOpened = true;
    window.clearTimeout(fallbackTimer);
    document.removeEventListener("visibilitychange", onVisibilityChange);
    window.removeEventListener("pagehide", cleanup);
    window.removeEventListener("blur", cleanup);
  };

  const onVisibilityChange = () => {
    if (document.hidden) cleanup();
  };

  document.addEventListener("visibilitychange", onVisibilityChange);
  window.addEventListener("pagehide", cleanup, { once: true });
  window.addEventListener("blur", cleanup, { once: true });

  fallbackTimer = window.setTimeout(() => {
    document.removeEventListener("visibilitychange", onVisibilityChange);
    window.removeEventListener("pagehide", cleanup);
    window.removeEventListener("blur", cleanup);
    if (!appOpened && !document.hidden) {
      window.location.assign(fallbackUrl);
    }
  }, 1400);

  window.location.href = nativeUrl;
  return true;
}

function formatTotalWithCurrencyCode(
  totalText: string,
  currencyCode: string,
): string {
  return totalText.toUpperCase().includes(currencyCode)
    ? totalText
    : `${totalText} (${currencyCode})`;
}

export function formatTransferDetailsText(params: {
  method: LocalTransferMethod | undefined;
  calculation?: OfferCalculation;
  isOfferConfirmed: boolean;
  allowSampleOrders?: boolean;
  locale: StoreLocale;
}): string | null {
  const {
    method,
    calculation,
    isOfferConfirmed,
    allowSampleOrders = false,
    locale,
  } = params;
  const walletNumber = getWalletNumber(method);
  if (!method || !walletNumber) return null;

  const methodName = getText(method.name, locale);
  const canShowAmount =
    Boolean(calculation) && (isOfferConfirmed || allowSampleOrders);
  const formattedAmount =
    canShowAmount && calculation
      ? formatStorePrice(
          { amount: calculation.total, currency: calculation.currency },
          locale,
        )
      : undefined;
  const amountLine =
    formattedAmount && calculation
      ? formatTotalWithCurrencyCode(
          formattedAmount,
          calculation.currency.toUpperCase(),
        )
      : m.store_price_pending({}, { locale });

  if (locale === "ar") {
    return [
      `المحفظة: ${methodName}`,
      `رقم المحفظة: ${walletNumber}`,
      `المبلغ: ${amountLine}`,
    ].join("\n");
  }

  return [
    `Wallet: ${methodName}`,
    `Wallet number: ${walletNumber}`,
    `Amount: ${amountLine}`,
  ].join("\n");
}

export function formatOrderSummaryMessage(params: {
  app: App;
  offer: Subscription;
  calculation?: OfferCalculation;
  quantity?: number;
  method: LocalTransferMethod | undefined;
  accountHandle?: string;
  note?: string;
  orderUrl?: string;
  allowSampleOrders?: boolean;
  locale: StoreLocale;
  config: StoreOrderConfig;
}): string {
  const {
    app,
    offer,
    calculation,
    quantity = calculation?.quantity ?? 1,
    method,
    accountHandle = "",
    note = "",
    orderUrl,
    allowSampleOrders = false,
    locale,
    config: _config,
  } = params;

  const origin = resolveOfferDataOrigin(offer);
  const isConfirmed = origin === "confirmed" && offer.price !== undefined;
  const isOrderEligibleOrigin =
    isConfirmed ||
    (allowSampleOrders && origin === "sample" && offer.price !== undefined);
  const isInStock = isOfferInStock(offer);
  const isMethodReady = isPaymentMethodConfigured(method);
  const isTransferOrder =
    Boolean(calculation) &&
    isOrderEligibleOrigin &&
    isInStock &&
    app.status === "active" &&
    offer.status === "active" &&
    isMethodReady;

  function extractAccountTypeText(
    offer: Subscription,
    locale: StoreLocale,
  ): string | undefined {
    const attr = offer.attributes?.find((a) => a.id === "account-type");
    if (attr) {
      const value = getText(attr.value, locale).trim();
      if (value) return value;
    }
    for (const feature of offer.features ?? []) {
      const text = getText(feature, locale).trim();
      const match = text.match(
        /^(?:طريقة التفعيل|نوع الحساب|Account Type|Activation Method)\s*:\s*(.+)$/i,
      );
      if (match?.[1]) return match[1].trim();
    }
    return undefined;
  }

  function extractSupplierCode(
    offer: Subscription,
    locale: StoreLocale,
  ): string | undefined {
    const attr = offer.attributes?.find((a) => a.id === "supplier-code");
    if (!attr) return undefined;
    const value = getText(attr.value, locale).trim();
    return value || undefined;
  }

  const appName = getText(app.name, locale);
  const offerName = getText(offer.name, locale);
  const accountTypeText = extractAccountTypeText(offer, locale);
  const supplierCode = extractSupplierCode(offer, locale);
  const durationText = formatStoreDuration(offer.duration, locale);
  // Never emit unconfirmed warranties in customer summaries
  const warrantyText = isConfirmed
    ? formatStoreWarranty(offer.warranty, locale)
    : undefined;
  const currencyCode = (
    calculation?.currency ?? offer.price?.currency
  )?.toUpperCase();
  const unitPriceText = calculation
    ? formatStorePrice(
        { amount: calculation.unitPrice, currency: calculation.currency },
        locale,
      )
    : undefined;
  const totalText = calculation
    ? formatStorePrice(
        { amount: calculation.total, currency: calculation.currency },
        locale,
      )
    : undefined;
  const discountText =
    calculation && calculation.discountAmount > 0
      ? formatStorePrice(
          {
            amount: calculation.discountAmount,
            currency: calculation.currency,
          },
          locale,
        )
      : undefined;
  const resolvedQuantity = calculation?.quantity ?? Math.max(1, quantity);

  if (locale === "ar") {
    const lines: string[] = [
      isTransferOrder
        ? `${WHATSAPP_BRAND_HEADER_AR} — طلب جديد`
        : `${WHATSAPP_BRAND_HEADER_AR} — استفسار طلب`,
      WHATSAPP_DIVIDER,
    ];
    lines.push(`• الخدمة: ${appName}`);
    lines.push(`• الباقة: ${offerName}`);
    if (supplierCode) {
      lines.push(`• المزود: ${supplierCode}`);
    }
    if (accountTypeText) {
      lines.push(`• نوع الحساب / التفعيل: ${accountTypeText}`);
    }
    if (durationText) lines.push(`• المدة: ${durationText}`);
    if (warrantyText) lines.push(`• الضمان: ${warrantyText}`);
    lines.push(`• الكمية: ${resolvedQuantity}`);
    if (calculation && calculation.bonusUnits > 0) {
      lines.push(`• وحدات إضافية مجانية: +${calculation.bonusUnits}`);
    }
    if (unitPriceText && resolvedQuantity > 1) {
      lines.push(`• سعر الوحدة: ${unitPriceText}`);
    }
    if (discountText) lines.push(`• خصم الكميات: -${discountText}`);
    if (totalText && currencyCode) {
      lines.push(
        `• الإجمالي: ${formatTotalWithCurrencyCode(totalText, currencyCode)}`,
      );
    } else {
      lines.push(`• الإجمالي: قيد التأكيد`);
    }
    if (accountHandle.trim()) {
      lines.push(`• حساب / بريد التفعيل: ${accountHandle.trim()}`);
    }
    if (note.trim()) {
      lines.push(`• ملاحظة: ${note.trim()}`);
    }
    if (orderUrl?.trim()) {
      lines.push(`• رابط تفاصيل الطلب الموثّق:\n${orderUrl.trim()}`);
    }
    lines.push(WHATSAPP_DIVIDER);
    if (isTransferOrder) {
      lines.push(
        "يُرجى إرفاق صورة سند التحويل في هذه المحادثة لتأكيد الطلب وتفعيله.",
      );
    } else if (!isInStock) {
      lines.push(
        "ملاحظة: الخيار ظاهر حاليًا بنافد المخزون — يرجى تأكيد التوفر أو البدائل.",
      );
    } else {
      lines.push(
        "استفسار حول الباقة — يرجى تأكيد التوفر والسعر النهائي.",
      );
    }
    return lines.join("\n");
  }

  const lines: string[] = [
    isTransferOrder
      ? `${WHATSAPP_BRAND_HEADER_EN} — New Order`
      : `${WHATSAPP_BRAND_HEADER_EN} — Order Inquiry`,
    WHATSAPP_DIVIDER,
  ];
  lines.push(`• Product: ${appName}`);
  lines.push(`• Plan: ${offerName}`);
  if (supplierCode) lines.push(`• Provider: ${supplierCode}`);
  if (accountTypeText) lines.push(`• Account Type: ${accountTypeText}`);
  if (durationText) lines.push(`• Duration: ${durationText}`);
  if (warrantyText) lines.push(`• Warranty: ${warrantyText}`);
  lines.push(`• Quantity: ${resolvedQuantity}`);
  if (calculation && calculation.bonusUnits > 0) {
    lines.push(`• Bonus units: +${calculation.bonusUnits}`);
  }
  if (unitPriceText && resolvedQuantity > 1) {
    lines.push(`• Unit price: ${unitPriceText}`);
  }
  if (discountText) lines.push(`• Bulk savings: -${discountText}`);
  if (totalText && currencyCode) {
    lines.push(
      `• Total: ${formatTotalWithCurrencyCode(totalText, currencyCode)}`,
    );
  } else {
    lines.push(`• Total: Pending confirmation`);
  }
  if (accountHandle.trim()) {
    lines.push(`• Activation handle/email: ${accountHandle.trim()}`);
  }
  if (note.trim()) {
    lines.push(`• Note: ${note.trim()}`);
  }
  if (orderUrl?.trim()) {
    lines.push(`• Verified order link:\n${orderUrl.trim()}`);
  }
  lines.push(WHATSAPP_DIVIDER);
  if (isTransferOrder) {
    lines.push(
      "Please attach the transfer receipt image in this chat to confirm and activate your order.",
    );
  } else if (!isInStock) {
    lines.push(
      "Note: This option is currently marked out of stock — please confirm restock availability or alternatives.",
    );
  } else {
    lines.push(
      "Product inquiry — please confirm availability and final pricing.",
    );
  }
  return lines.join("\n");
}

export function formatOrderInquiryMessage(params: {
  app: App;
  offer: Subscription;
  quantity?: number;
  method: LocalTransferMethod | undefined;
  accountHandle?: string;
  note?: string;
  inquiryUrl?: string;
  locale: StoreLocale;
  config: StoreOrderConfig;
}): string {
  const {
    app,
    offer,
    quantity = 1,
    method,
    accountHandle = "",
    note = "",
    inquiryUrl,
    locale,
    config: _config,
  } = params;

  const appName = getText(app.name, locale);
  const offerName = getText(offer.name, locale);
  const supplierAttr = offer.attributes?.find((a) => a.id === "supplier-code");
  const supplierCode = supplierAttr
    ? getText(supplierAttr.value, locale).trim()
    : undefined;
  const durationText = formatStoreDuration(offer.duration, locale);
  const methodName = method ? getText(method.name, locale) : undefined;
  const walletNumber = getWalletNumber(method);

  if (locale === "ar") {
    const lines = [
      `${WHATSAPP_BRAND_HEADER_AR} — استفسار ومساعدة`,
      WHATSAPP_DIVIDER,
    ];
    lines.push(`• المنتج: ${appName}`);
    lines.push(`• الباقة: ${offerName}`);
    if (supplierCode) lines.push(`• المزود: ${supplierCode}`);
    if (durationText) lines.push(`• المدة: ${durationText}`);
    lines.push(`• الكمية المطلوبة: ${Math.max(1, quantity)}`);
    if (methodName) {
      lines.push(
        walletNumber
          ? `• المحفظة المختارة: ${methodName} (${walletNumber})`
          : `• المحفظة المختارة: ${methodName}`,
      );
    }
    if (accountHandle.trim()) {
      lines.push(`• حساب / بريد التفعيل: ${accountHandle.trim()}`);
    }
    if (note.trim()) {
      lines.push(`• الاستفسار: ${note.trim()}`);
    }
    if (inquiryUrl?.trim()) {
      lines.push(`• رابط الباقة:\n${inquiryUrl.trim()}`);
    }
    lines.push(WHATSAPP_DIVIDER);
    lines.push(
      "أحتاج مساعدة أو تأكيد التوفر والسعر وتفاصيل التحويل قبل إرسال الحوالة.",
    );
    return lines.join("\n");
  }

  const lines = [
    `${WHATSAPP_BRAND_HEADER_EN} — Inquiry & Support`,
    WHATSAPP_DIVIDER,
  ];
  lines.push(`• Product: ${appName}`);
  lines.push(`• Plan: ${offerName}`);
  if (supplierCode) lines.push(`• Provider: ${supplierCode}`);
  if (durationText) lines.push(`• Duration: ${durationText}`);
  lines.push(`• Requested quantity: ${Math.max(1, quantity)}`);
  if (methodName) {
    lines.push(
      walletNumber
        ? `• Selected wallet: ${methodName} (${walletNumber})`
        : `• Selected wallet: ${methodName}`,
    );
  }
  if (accountHandle.trim()) {
    lines.push(`• Activation handle/email: ${accountHandle.trim()}`);
  }
  if (note.trim()) {
    lines.push(`• Question: ${note.trim()}`);
  }
  if (inquiryUrl?.trim()) {
    lines.push(`• Package link:\n${inquiryUrl.trim()}`);
  }
  lines.push(WHATSAPP_DIVIDER);
  lines.push(
    "I would like help confirming availability, final pricing, or transfer details before transferring.",
  );
  return lines.join("\n");
}

export function formatEligibilityStatusTitle(
  reason: OrderBlockReason,
  locale: StoreLocale,
): string {
  if (reason === "out-of-stock") {
    return m.checkout_status_out_of_stock_title({}, { locale });
  }
  if (reason === "offer-unavailable") {
    return m.checkout_status_offer_unavailable_title({}, { locale });
  }
  if (reason === "offer-not-confirmed") {
    return m.checkout_status_unconfirmed_price_title({}, { locale });
  }
  if (
    reason === "whatsapp-unconfigured" ||
    reason === "payment-method-unconfigured"
  ) {
    return m.checkout_status_incomplete_transfer_title({}, { locale });
  }
  return m.checkout_whatsapp_send_blocked_cta({}, { locale });
}

export function formatEligibilityReason(
  reason: OrderBlockReason,
  locale: StoreLocale,
): string {
  if (reason === "missing-selection") {
    return m.checkout_offer_missing({}, { locale });
  }
  if (reason === "out-of-stock") {
    return m.checkout_block_out_of_stock({}, { locale });
  }
  if (reason === "offer-unavailable") {
    return m.checkout_block_offer_unavailable({}, { locale });
  }
  if (reason === "offer-not-confirmed") {
    return m.checkout_block_offer_unconfirmed({}, { locale });
  }
  if (reason === "whatsapp-unconfigured") {
    return m.checkout_block_whatsapp_unconfigured({}, { locale });
  }
  return m.checkout_block_payment_unconfigured({}, { locale });
}
