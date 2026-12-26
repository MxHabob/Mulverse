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
  } else if (!isOfferActive || (isPriceDefined && !isOfferAvailable)) {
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

const WHATSAPP_DIVIDER = "━━━━━━━━━━━━━━━━";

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
  if (
    !fallbackUrl ||
    !desktopWebUrl ||
    !nativeUrl ||
    typeof window === "undefined"
  ) {
    return false;
  }

  const ua = window.navigator.userAgent ?? "";
  const isMobile = /Android|iPhone|iPad|iPod|Mobile|IEMobile|Opera Mini/i.test(
    ua,
  );

  if (!isMobile) {
    // Use an anchor click with rel="noopener noreferrer" instead of
    // window.open(..., "noopener") because `noopener` forces window.open to
    // return `null` per spec — which previously triggered the fallback
    // window.location.assign(...) and opened WhatsApp Web in BOTH tabs.
    const anchor = document.createElement("a");
    anchor.href = desktopWebUrl;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    anchor.style.display = "none";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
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
  const upper = totalText.toUpperCase();
  if (
    upper.includes(currencyCode) ||
    totalText.includes("ر.ي") ||
    totalText.includes("ر.س") ||
    totalText.includes("$")
  ) {
    return totalText;
  }
  return `${totalText} (${currencyCode})`;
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
  if (!method || !method.enabled) return null;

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

  return [
    m.store_wa_wallet({ wallet: methodName }, { locale }),
    ...(walletNumber
      ? [m.store_wa_wallet_number({ number: walletNumber }, { locale })]
      : []),
    m.store_wa_amount({ amount: amountLine }, { locale }),
  ].join("\n");
}

export function formatOrderSummaryMessage(params: {
  orderId?: string;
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
    orderId,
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
    if (offer.providerName?.trim()) return offer.providerName.trim();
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

  const lines: string[] = [
    isTransferOrder
      ? m.store_wa_order_new({}, { locale })
      : m.store_wa_order_inquiry({}, { locale }),
    "",
    WHATSAPP_DIVIDER,
  ];
  if (orderId?.trim()) {
    lines.push(m.store_wa_order_id({ orderId: orderId.trim() }, { locale }));
  }
  lines.push("", m.store_wa_section_details({}, { locale }));
  lines.push(m.store_wa_product({ product: appName }, { locale }));
  lines.push(m.store_wa_plan({ plan: offerName }, { locale }));
  if (accountTypeText) {
    lines.push(m.store_wa_account_type({ type: accountTypeText }, { locale }));
  }
  if (supplierCode) {
    lines.push(m.store_wa_provider({ provider: supplierCode }, { locale }));
  }
  if (durationText) {
    lines.push(m.store_wa_duration({ duration: durationText }, { locale }));
  }
  lines.push(m.store_wa_quantity({ quantity: resolvedQuantity }, { locale }));
  if (calculation && calculation.bonusUnits > 0) {
    lines.push(
      m.store_wa_bonus_units({ count: calculation.bonusUnits }, { locale }),
    );
  }
  if (warrantyText) {
    lines.push(m.store_wa_warranty({ warranty: warrantyText }, { locale }));
  } else if (isConfirmed) {
    lines.push(
      m.store_wa_warranty(
        { warranty: m.store_wa_no_warranty({}, { locale }) },
        { locale },
      ),
    );
  }
  if (accountHandle.trim()) {
    lines.push(
      m.store_wa_activation_handle(
        { handle: accountHandle.trim() },
        { locale },
      ),
    );
  }
  if (note.trim()) {
    lines.push(m.store_wa_note({ note: note.trim() }, { locale }));
  }

  lines.push("", m.store_wa_section_payment({}, { locale }));
  if (unitPriceText && resolvedQuantity > 1) {
    lines.push(m.store_wa_unit_price({ price: unitPriceText }, { locale }));
  }
  if (discountText) {
    lines.push(m.store_wa_bulk_savings({ amount: discountText }, { locale }));
  }
  if (totalText && currencyCode) {
    lines.push(
      m.store_wa_total(
        {
          amount: formatTotalWithCurrencyCode(totalText, currencyCode),
        },
        { locale },
      ),
    );
  } else {
    lines.push(m.store_wa_total_pending({}, { locale }));
  }

  lines.push("", WHATSAPP_DIVIDER);
  if (orderUrl?.trim()) {
    lines.push(
      m.store_wa_verified_order_link({ url: orderUrl.trim() }, { locale }),
      "",
    );
  }
  if (isTransferOrder) {
    lines.push(m.store_wa_attach_receipt({}, { locale }));
  } else if (!isInStock) {
    lines.push(m.store_wa_out_of_stock_note({}, { locale }));
  } else {
    lines.push(m.store_wa_order_inquiry_prompt({}, { locale }));
  }
  lines.push("", m.store_wa_thanks({}, { locale }));
  lines.push(m.store_wa_signature({}, { locale }));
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
  const supplierCode =
    offer.providerName?.trim() ??
    (() => {
      const supplierAttr = offer.attributes?.find(
        (a) => a.id === "supplier-code",
      );
      return supplierAttr
        ? getText(supplierAttr.value, locale).trim()
        : undefined;
    })();
  const durationText = formatStoreDuration(offer.duration, locale);
  const methodName = method ? getText(method.name, locale) : undefined;
  const walletNumber = getWalletNumber(method);

  const lines = [
    m.store_wa_inquiry_support({}, { locale }),
    "",
    WHATSAPP_DIVIDER,
    m.store_wa_section_details({}, { locale }),
  ];
  lines.push(m.store_wa_product({ product: appName }, { locale }));
  lines.push(m.store_wa_plan({ plan: offerName }, { locale }));
  if (supplierCode) {
    lines.push(m.store_wa_provider({ provider: supplierCode }, { locale }));
  }
  if (durationText) {
    lines.push(m.store_wa_duration({ duration: durationText }, { locale }));
  }
  lines.push(
    m.store_wa_requested_quantity(
      { quantity: Math.max(1, quantity) },
      { locale },
    ),
  );
  if (methodName) {
    lines.push(
      walletNumber
        ? m.store_wa_selected_wallet_number(
            { wallet: methodName, number: walletNumber },
            { locale },
          )
        : m.store_wa_selected_wallet({ wallet: methodName }, { locale }),
    );
  }
  if (accountHandle.trim()) {
    lines.push(
      m.store_wa_activation_handle(
        { handle: accountHandle.trim() },
        { locale },
      ),
    );
  }
  if (note.trim()) {
    lines.push(m.store_wa_question({ question: note.trim() }, { locale }));
  }
  lines.push("", WHATSAPP_DIVIDER);
  if (inquiryUrl?.trim()) {
    lines.push(
      m.store_wa_package_link({ url: inquiryUrl.trim() }, { locale }),
      "",
    );
  }
  lines.push(m.store_wa_inquiry_help({}, { locale }));
  lines.push("", m.store_wa_thanks({}, { locale }));
  lines.push(m.store_wa_signature({}, { locale }));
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
