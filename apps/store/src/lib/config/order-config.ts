import type { Text } from "@mulverse/catalog";

export type TransferField = {
  id: string;
  label: Text;
  value: string | null;
  copyable?: boolean;
  dir?: "ltr" | "rtl" | "auto";
};

export type LocalTransferMethod = {
  id: string;
  code: string;
  name: Text;
  shortDescription: Text;
  enabled: boolean;
  /** Optional wallet/account number (hidden when null; details provided via WhatsApp). */
  accountNumber: string | null;
  accountLabel: Text;
  /** Optional extra display fields; never required for transfer readiness. */
  fields?: readonly TransferField[];
  instructions: {
    ar: readonly string[];
    en: readonly string[];
  };
};

export type StoreOrderConfig = {
  whatsapp: {
    /** International E.164 digits without `+`, e.g. `"967776436430"`. */
    phoneE164: string | null;
    businessName: Text;
  };
  paymentMethods: readonly LocalTransferMethod[];
};

/**
 * Central transfer & WhatsApp configuration for Mulverse Order Desk.
 */
export const defaultStoreOrderConfig: StoreOrderConfig = {
  whatsapp: {
    phoneE164: "967776436430",
    businessName: {
      ar: "مالفيرس",
      en: "Mulverse",
    },
  },
  paymentMethods: [
    {
      id: "jeeb",
      code: "JAIB",
      name: {
        ar: "محفظة جيب",
        en: "Jaib Wallet",
      },
      shortDescription: {
        ar: "تحويل محلي عبر محفظة جيب وإرفاق صورة السند عبر واتساب.",
        en: "Local transfer via Jaib Wallet with receipt image attachment on WhatsApp.",
      },
      enabled: true,
      accountNumber: null,
      accountLabel: {
        ar: "محفظة جيب",
        en: "Jaib Wallet",
      },
      instructions: {
        ar: [
          "اختر محفظة جيب واضغط على زر إرسال الطلب عبر واتساب لاستلام بيانات التحويل وتأكيد الطلب.",
          "أرفق صورة سند التحويل مباشرة داخل محادثة واتساب للمراجعة والتفعيل.",
        ],
        en: [
          "Select Jaib Wallet and send your order via WhatsApp to receive transfer details.",
          "Attach your transfer receipt directly in WhatsApp chat for verification.",
        ],
      },
    },
    {
      id: "jawali",
      code: "JAWALI",
      name: {
        ar: "محفظة جوالي",
        en: "Jawali Wallet",
      },
      shortDescription: {
        ar: "تحويل محلي عبر محفظة جوالي وإرفاق صورة السند عبر واتساب.",
        en: "Local transfer via Jawali Wallet with receipt image attachment on WhatsApp.",
      },
      enabled: true,
      accountNumber: null,
      accountLabel: {
        ar: "محفظة جوالي",
        en: "Jawali Wallet",
      },
      instructions: {
        ar: [
          "اختر محفظة جوالي واضغط على زر إرسال الطلب عبر واتساب لاستلام بيانات التحويل وتأكيد الطلب.",
          "أرفق صورة سند التحويل مباشرة داخل محادثة واتساب للمراجعة والتفعيل.",
        ],
        en: [
          "Select Jawali Wallet and send your order via WhatsApp to receive transfer details.",
          "Attach your transfer receipt directly in WhatsApp chat for verification.",
        ],
      },
    },
    {
      id: "binance",
      code: "BINANCE",
      name: {
        ar: "باينانس",
        en: "Binance",
      },
      shortDescription: {
        ar: "الدفع عبر Binance Pay / USDT وإرسال إيصال التحويل عبر واتساب.",
        en: "Pay via Binance Pay / USDT and send your transfer receipt on WhatsApp.",
      },
      enabled: true,
      accountNumber: null,
      accountLabel: {
        ar: "باينانس",
        en: "Binance",
      },
      instructions: {
        ar: [
          "اختر باينانس واضغط على زر إرسال الطلب عبر واتساب لاستلام معرف الدفع (Binance Pay ID / USDT).",
          "أرفق لقطة شاشة أو مرجع التحويل مباشرة داخل محادثة واتساب للتفعيل.",
        ],
        en: [
          "Select Binance and send your order via WhatsApp to receive the Binance Pay ID / USDT details.",
          "Attach your transfer confirmation directly in WhatsApp chat for activation.",
        ],
      },
    },
  ],
};

export function normalizeWhatsappPhone(
  raw: string | null | undefined,
): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, "");
  return digits.length >= 8 ? digits : null;
}

export function formatWhatsappDisplay(
  raw: string | null | undefined,
): string | null {
  const digits = normalizeWhatsappPhone(raw);
  return digits ? `+${digits}` : null;
}

export function getWalletNumber(
  method: LocalTransferMethod | undefined,
): string | null {
  if (!method || !method.enabled) return null;
  const direct = method.accountNumber?.trim();
  if (direct) return direct;
  const legacyField = method.fields?.find(
    (field) => field.id === "wallet-number",
  );
  const legacyValue = legacyField?.value?.trim();
  return legacyValue ? legacyValue : null;
}

export function isPaymentMethodConfigured(
  method: LocalTransferMethod | undefined,
): boolean {
  return Boolean(method?.enabled);
}
