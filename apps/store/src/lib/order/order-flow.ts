import { getText, isOfferOrderable } from "@mulverse/catalog";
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
  isPaymentMethodConfigured,
  normalizeWhatsappPhone,
  type LocalTransferMethod,
  type StoreOrderConfig,
} from "#lib/config/order-config.js";
import type { StoreLocale } from "#lib/i18n.js";
import { m } from "#lib/paraglide/messages.js";

export type OrderBlockReason =
  | "missing-selection"
  | "offer-unavailable"
  | "offer-not-confirmed"
  | "whatsapp-unconfigured"
  | "payment-method-unconfigured";

export type OrderEligibility = {
  isSelectionValid: boolean;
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
}): OrderEligibility {
  const { app, offer, method, config } = params;
  const blockReasons: OrderBlockReason[] = [];
  const isWhatsappConfigured = Boolean(
    normalizeWhatsappPhone(config.whatsapp.phoneE164),
  );
  const isMethodConfigured = isPaymentMethodConfigured(method);

  if (!app || !offer) {
    blockReasons.push("missing-selection");
    return {
      isSelectionValid: false,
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
  const isOfferAvailable = isOfferOrderable(app, offer);
  const isOfferConfirmed = offerOrigin === "confirmed";

  if (!isOfferAvailable) blockReasons.push("offer-unavailable");
  if (!isOfferConfirmed) blockReasons.push("offer-not-confirmed");
  if (!isWhatsappConfigured) blockReasons.push("whatsapp-unconfigured");
  if (!isMethodConfigured) blockReasons.push("payment-method-unconfigured");

  return {
    isSelectionValid: true,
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

export function formatOrderSummaryMessage(params: {
  app: App;
  offer: Subscription;
  calculation?: OfferCalculation;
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
    calculation,
    quantity = calculation?.quantity ?? 1,
    method,
    accountHandle = "",
    note = "",
    locale,
    config,
  } = params;

  const origin = resolveOfferDataOrigin(offer);
  const isConfirmed = origin === "confirmed";
  const isMethodReady = isPaymentMethodConfigured(method);
  const isTransferOrder = Boolean(calculation) && isConfirmed && isMethodReady;
  const brandName = getText(config.whatsapp.businessName, locale);
  const appName = getText(app.name, locale);
  const offerName = getText(offer.name, locale);
  const durationText = formatStoreDuration(offer.duration, locale);
  const warrantyText = formatStoreWarranty(offer.warranty, locale);
  const methodName = method ? getText(method.name, locale) : undefined;
  const currencyCode = (calculation?.currency ?? "USD").toUpperCase();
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
        ? `طلب جديد — ${brandName}`
        : `استفسار طلب — ${brandName}`,
      `────────────────────`,
      `• المنتج: ${appName}`,
      `• الباقة: ${offerName}`,
    ];
    if (durationText) lines.push(`• المدة: ${durationText}`);
    if (warrantyText) lines.push(`• الضمان: ${warrantyText}`);
    lines.push(`• الكمية: ${resolvedQuantity}`);
    if (calculation && calculation.bonusUnits > 0) {
      lines.push(`• وحدات إضافية مجانية: +${calculation.bonusUnits}`);
    }
    if (unitPriceText) lines.push(`• سعر الوحدة: ${unitPriceText}`);
    if (discountText) lines.push(`• خصم الكميات: -${discountText}`);
    if (totalText) {
      lines.push(`• الإجمالي: ${totalText} (${currencyCode})`);
    } else {
      lines.push(`• السعر: قيد التأكيد (${currencyCode})`);
    }
    lines.push(`• العملة: ${currencyCode}`);
    if (methodName) lines.push(`• وسيلة التحويل: ${methodName}`);
    if (accountHandle.trim()) {
      lines.push(`• حساب / بريد التفعيل: ${accountHandle.trim()}`);
    }
    if (note.trim()) {
      lines.push(`• ملاحظة: ${note.trim()}`);
    }
    lines.push(`────────────────────`);
    if (isTransferOrder) {
      lines.push(
        "سأرفق سند التحويل يدويًا في هذه المحادثة لمراجعة الطلب وتأكيد التفعيل.",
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
      ? `New Order — ${brandName}`
      : `Order Inquiry — ${brandName}`,
    `────────────────────`,
    `• Product: ${appName}`,
    `• Plan: ${offerName}`,
  ];
  if (durationText) lines.push(`• Duration: ${durationText}`);
  if (warrantyText) lines.push(`• Warranty: ${warrantyText}`);
  lines.push(`• Quantity: ${resolvedQuantity}`);
  if (calculation && calculation.bonusUnits > 0) {
    lines.push(`• Bonus units: +${calculation.bonusUnits}`);
  }
  if (unitPriceText) lines.push(`• Unit price: ${unitPriceText}`);
  if (discountText) lines.push(`• Bulk savings: -${discountText}`);
  if (totalText) {
    lines.push(`• Total: ${totalText} (${currencyCode})`);
  } else {
    lines.push(`• Price: Pending confirmation (${currencyCode})`);
  }
  lines.push(`• Currency: ${currencyCode}`);
  if (methodName) lines.push(`• Transfer method: ${methodName}`);
  if (accountHandle.trim()) {
    lines.push(`• Activation handle/email: ${accountHandle.trim()}`);
  }
  if (note.trim()) {
    lines.push(`• Note: ${note.trim()}`);
  }
  lines.push(`────────────────────`);
  if (isTransferOrder) {
    lines.push(
      "I will attach the transfer receipt manually in this chat for team verification and activation.",
    );
  } else {
    lines.push(
      "Inquiry only (unconfirmed offer) — please confirm final pricing and transfer details before any transfer.",
    );
  }
  return lines.join("\n");
}

export function formatEligibilityReason(
  reason: OrderBlockReason,
  locale: StoreLocale,
): string {
  if (reason === "missing-selection") {
    return m.checkout_offer_missing({}, { locale });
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
