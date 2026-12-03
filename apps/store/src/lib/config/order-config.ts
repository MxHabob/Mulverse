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
  accent: string;
  enabled: boolean;
  /** Approved wallet/account number; sufficient on its own for transfer readiness. */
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
    /** International E.164 digits without `+`, e.g. `"967773871345"`. */
    phoneE164: string | null;
    businessName: Text;
  };
  paymentMethods: readonly LocalTransferMethod[];
};

const SHARED_WALLET_ACCOUNT = "773871345";

/**
 * Central local-transfer & WhatsApp configuration for Mulverse Order Desk.
 * Each enabled wallet requires only its approved account number (`accountNumber`).
 */
export const defaultStoreOrderConfig: StoreOrderConfig = {
  whatsapp: {
    phoneE164: "967773871345",
    businessName: {
      ar: "مكتب طلبات مولفيرس",
      en: "Mulverse Order Desk",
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
        ar: "تحويل محلي عبر محفظة جيب مع معاينة سند التحويل محليًا وإرفاقه عبر واتساب.",
        en: "Local transfer via Jaib Wallet with local receipt preview and WhatsApp attachment.",
      },
      accent: "#E4122C",
      enabled: true,
      accountNumber: SHARED_WALLET_ACCOUNT,
      accountLabel: {
        ar: "رقم محفظة جيب",
        en: "Jaib wallet number",
      },
      instructions: {
        ar: [
          "انسخ رقم محفظة جيب (773871345) وحوّل الإجمالي المعتمد للطلب.",
          "اختر صورة سند التحويل لمعاينتها محليًا والتأكد من وضوحها.",
          "أرسل الطلب عبر واتساب أو شارك السند عبر النظام، وأرفق الصورة يدويًا داخل المحادثة للمراجعة.",
        ],
        en: [
          "Copy the official Jaib wallet number (773871345) and transfer the confirmed order total.",
          "Select your transfer receipt image to preview it locally.",
          "Send the order on WhatsApp (or via Web Share) and attach the receipt image manually for team verification.",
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
        ar: "تحويل محلي عبر محفظة جوالي مع معاينة سند التحويل محليًا وإرفاقه عبر واتساب.",
        en: "Local transfer via Jawali Wallet with local receipt preview and WhatsApp attachment.",
      },
      accent: "#F39000",
      enabled: true,
      accountNumber: SHARED_WALLET_ACCOUNT,
      accountLabel: {
        ar: "رقم محفظة جوالي",
        en: "Jawali wallet number",
      },
      instructions: {
        ar: [
          "انسخ رقم محفظة جوالي (773871345) وحوّل قيمة الطلب المعتمدة.",
          "اختر صورة سند أو إشعار التحويل لمعاينتها محليًا.",
          "افتح واتساب لإرسال الطلب وأرفق صورة السند يدويًا داخل المحادثة.",
        ],
        en: [
          "Copy the official Jawali wallet number (773871345) and transfer the confirmed order amount.",
          "Select a clear screenshot of your transfer receipt to preview locally.",
          "Open WhatsApp to send your order and attach the receipt image manually.",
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
  return Boolean(getWalletNumber(method));
}
