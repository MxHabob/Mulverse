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

const MAX_RECEIPT_BYTES = 10 * 1024 * 1024;
const ALLOWED_IMAGE_EXTENSIONS =
  /\.(png|jpe?g|webp|gif|heic|heif|avif|bmp|tiff?)$/i;

export function validateReceiptImageFile(file: {
  type: string;
  name: string;
  size: number;
}):
  | { valid: true }
  | { valid: false; reason: "invalid-type" | "file-too-large" } {
  const mime = file.type.trim().toLowerCase();
  const isSvg =
    mime === "image/svg+xml" || /\.svgz?$/i.test(file.name.trim());
  if (isSvg) {
    return { valid: false, reason: "invalid-type" };
  }
  const isAllowedMime = mime.startsWith("image/");
  const hasImageExtension =
    mime === "" && ALLOWED_IMAGE_EXTENSIONS.test(file.name);
  if (!isAllowedMime && !hasImageExtension) {
    return { valid: false, reason: "invalid-type" };
  }
  if (
    !Number.isFinite(file.size) ||
    file.size <= 0 ||
    file.size > MAX_RECEIPT_BYTES
  ) {
    return { valid: false, reason: "file-too-large" };
  }
  return { valid: true };
}

export function formatReceiptFileSize(
  bytes: number,
  locale: StoreLocale,
): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  const kb = bytes / 1024;
  if (kb < 1024) {
    const value = Math.max(1, Math.round(kb));
    return locale === "ar" ? `${value} ك.ب` : `${value} KB`;
  }
  const mb = (kb / 1024).toFixed(1);
  return locale === "ar" ? `${mb} م.ب` : `${mb} MB`;
}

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
  hasReceiptImage?: boolean;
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
    hasReceiptImage = false,
    allowSampleOrders = false,
    locale,
    config,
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

  const CATEGORY_EMOJI: Record<string, string> = {
    ai: "🤖",
    api: "🔑",
    entertainment: "🎬",
    gaming: "🎮",
    design: "🎨",
    music: "🎵",
    productivity: "⚡",
    learning: "📚",
    security: "🛡️",
  };

  function getCategoryEmoji(categoryId: string | undefined): string {
    return (categoryId && CATEGORY_EMOJI[categoryId]) || "✦";
  }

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

  const brandHeader = "✦ Mulverse | مولفيرس";
  const categoryEmoji = getCategoryEmoji(app.categoryId);
  const appName = getText(app.name, locale);
  const offerName = getText(offer.name, locale);
  const offerRef = offer.id?.trim();
  const accountTypeText = extractAccountTypeText(offer, locale);
  const durationText = formatStoreDuration(offer.duration, locale);
  // Never emit unconfirmed warranties in customer summaries
  const warrantyText = isConfirmed
    ? formatStoreWarranty(offer.warranty, locale)
    : undefined;
  const methodName = method ? getText(method.name, locale) : undefined;
  const walletNumber = getWalletNumber(method);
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
          { amount: calculation.discountAmount, currency: calculation.currency },
          locale,
        )
      : undefined;
  const resolvedQuantity = calculation?.quantity ?? Math.max(1, quantity);

  if (locale === "ar") {
    const lines: string[] = [
      isTransferOrder
        ? `${brandHeader} — طلب جديد`
        : `${brandHeader} — استفسار طلب`,
      `────────────────────`,
    ];
    lines.push(`• الخدمة: ${categoryEmoji} ${appName}`);
    lines.push(`• الباقة: ${offerName}`);
    if (offerRef) lines.push(`• المرجع: ${offerRef}`);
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
    if (methodName) {
      lines.push(
        walletNumber && isTransferOrder
          ? `• المحفظة: ${methodName} (${walletNumber})`
          : `• المحفظة: ${methodName}`,
      );
    }
    if (accountHandle.trim()) {
      lines.push(`• حساب / بريد التفعيل: ${accountHandle.trim()}`);
    }
    if (note.trim()) {
      lines.push(`• ملاحظة: ${note.trim()}`);
    }
    lines.push(`────────────────────`);
    if (isTransferOrder) {
      lines.push(
        hasReceiptImage
          ? "تم اختيار صورة سند التحويل للمراجعة — الإرسال عبر واتساب لا يُعد تأكيدًا للدفع حتى التحقق اليدوي من الفريق."
          : "يُرجى إرفاق صورة سند التحويل في هذه المحادثة — فتح واتساب لا يُعد تأكيدًا للدفع حتى مراجعة الفريق.",
      );
    } else if (!isInStock) {
      lines.push(
        "ملاحظة: الخيار ظاهر حاليًا بنافد المخزون — يرجى تأكيد التوفر أو البدائل قبل أي تحويل مالي.",
      );
    } else {
      lines.push(
        "استفسار فقط (غير مؤكد تجاريًا) — يرجى تأكيد السعر النهائي وبيانات التحويل قبل أي تحويل مالي.",
      );
    }
    return lines.join("\n");
  }

  const lines: string[] = [
    isTransferOrder
      ? `${brandHeader} — New Order`
      : `${brandHeader} — Order Inquiry`,
    `────────────────────`,
  ];
  lines.push(`• Product: ${categoryEmoji} ${appName}`);
  lines.push(`• Plan: ${offerName}`);
  if (offerRef) lines.push(`• Reference: ${offerRef}`);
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
  if (methodName) {
    lines.push(
      walletNumber && isTransferOrder
        ? `• Wallet: ${methodName} (${walletNumber})`
        : `• Wallet: ${methodName}`,
    );
  }
  if (accountHandle.trim()) {
    lines.push(`• Activation handle/email: ${accountHandle.trim()}`);
  }
  if (note.trim()) {
    lines.push(`• Note: ${note.trim()}`);
  }
  lines.push(`────────────────────`);
  if (isTransferOrder) {
    lines.push(
      hasReceiptImage
        ? "Receipt image selected for verification — sending on WhatsApp does not confirm payment until reviewed by our team."
        : "Please attach the transfer receipt image in this chat — opening WhatsApp does not confirm payment until verified by our team.",
    );
  } else if (!isInStock) {
    lines.push(
      "Note: This option is currently marked out of stock — please confirm restock availability or alternatives before any transfer.",
    );
  } else {
    lines.push(
      "Inquiry only (unconfirmed offer) — please confirm final pricing and transfer details before any transfer.",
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
    locale,
    config: _config,
  } = params;

  const emojiMap: Record<string, string> = {
    ai: "🤖",
    api: "🔑",
    entertainment: "🎬",
    gaming: "🎮",
    design: "🎨",
    music: "🎵",
    productivity: "⚡",
    learning: "📚",
    security: "🛡️",
  };
  const brandHeader = "✦ Mulverse | مولفيرس";
  const categoryEmoji = emojiMap[app.categoryId] ?? "✦";
  const appName = getText(app.name, locale);
  const offerName = getText(offer.name, locale);
  const offerRef = offer.id?.trim();
  const durationText = formatStoreDuration(offer.duration, locale);
  const methodName = method ? getText(method.name, locale) : undefined;
  const walletNumber = getWalletNumber(method);

  if (locale === "ar") {
    const lines = [
      `${brandHeader} — استفسار ومساعدة`,
      `────────────────────`,
    ];
    lines.push(`• الخدمة: ${categoryEmoji} ${appName}`);
    lines.push(`• الباقة: ${offerName}`);
    if (offerRef) lines.push(`• المرجع: ${offerRef}`);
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
    lines.push(`────────────────────`);
    lines.push(
      "أحتاج مساعدة أو تأكيد التوفر والسعر وتفاصيل التحويل قبل إرسال الحوالة.",
    );
    return lines.join("\n");
  }

  const lines = [
    `${brandHeader} — Inquiry & Support`,
    `────────────────────`,
  ];
  lines.push(`• Product: ${categoryEmoji} ${appName}`);
  lines.push(`• Plan: ${offerName}`);
  if (offerRef) lines.push(`• Reference: ${offerRef}`);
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
  lines.push(`────────────────────`);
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
