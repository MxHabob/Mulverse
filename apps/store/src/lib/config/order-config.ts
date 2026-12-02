import type { Text } from "@mulverse/catalog";

export type TransferField = {
  id: string;
  label: Text;
  /** Keep `null` until the verified commercial account details are approved. */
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
  /** Manual fields shown to the customer (account name, wallet number, currency). */
  fields: readonly TransferField[];
  instructions: {
    ar: readonly string[];
    en: readonly string[];
  };
};

export type StoreOrderConfig = {
  whatsapp: {
    /** International E.164 digits without `+`, e.g. `"9677XXXXXXXX"`. Keep `null` until configured. */
    phoneE164: string | null;
    businessName: Text;
  };
  paymentMethods: readonly LocalTransferMethod[];
};

/**
 * Central extensible local-transfer & WhatsApp configuration for Mulverse Store.
 * Add new local wallets/banks to `paymentMethods` or populate `phoneE164` and `fields[].value`
 * once official merchant account numbers and commercial pricing are confirmed.
 */
export const defaultStoreOrderConfig: StoreOrderConfig = {
  whatsapp: {
    phoneE164: null,
    businessName: {
      ar: "متجر مولفيرس",
      en: "Mulverse Store",
    },
  },
  paymentMethods: [
    {
      id: "jeeb",
      code: "JEEB",
      name: {
        ar: "محفظة جيب",
        en: "Jeeb Wallet",
      },
      shortDescription: {
        ar: "تحويل فوري عبر تطبيق جيب مع إرفاق السند يدويًا في واتساب.",
        en: "Instant local transfer via Jeeb Wallet with manual receipt attachment on WhatsApp.",
      },
      accent: "#0ea5a4",
      enabled: true,
      fields: [
        {
          id: "account-name",
          label: { ar: "اسم المستفيد", en: "Beneficiary name" },
          value: null,
          copyable: true,
          dir: "auto",
        },
        {
          id: "wallet-number",
          label: { ar: "رقم محفظة جيب / الحساب", en: "Jeeb wallet / account" },
          value: null,
          copyable: true,
          dir: "ltr",
        },
        {
          id: "accepted-currency",
          label: { ar: "العملة المعتمدة للتحويل", en: "Settlement currency" },
          value: null,
          copyable: false,
          dir: "auto",
        },
      ],
      instructions: {
        ar: [
          "انسخ رقم حساب جيب المعتمد وحوّل الإجمالي الظاهر في الملخص.",
          "احفظ صورة سند أو إشعار التحويل الصادر من التطبيق.",
          "أرسل رسالة الطلب إلى واتساب المتجر وأرفق سند التحويل يدويًا لإتمام التفعيل.",
        ],
        en: [
          "Copy the official Jeeb account details and transfer the exact order total.",
          "Save a screenshot or PDF of your transfer receipt.",
          "Send the pre-filled order message on WhatsApp and attach the receipt manually.",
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
        ar: "تحويل محلي عبر محفظة جوالي وإرسال السند يدويًا عبر واتساب.",
        en: "Local wallet transfer via Jawali with manual receipt sharing on WhatsApp.",
      },
      accent: "#6366f1",
      enabled: true,
      fields: [
        {
          id: "account-name",
          label: { ar: "اسم المستفيد", en: "Beneficiary name" },
          value: null,
          copyable: true,
          dir: "auto",
        },
        {
          id: "wallet-number",
          label: { ar: "رقم محفظة جوالي / الحساب", en: "Jawali wallet / account" },
          value: null,
          copyable: true,
          dir: "ltr",
        },
        {
          id: "accepted-currency",
          label: { ar: "العملة المعتمدة للتحويل", en: "Settlement currency" },
          value: null,
          copyable: false,
          dir: "auto",
        },
      ],
      instructions: {
        ar: [
          "انسخ بيانات محفظة جوالي المعتمدة وحوّل قيمة الطلب.",
          "التقط صورة واضحة لسند أو مرجع التحويل.",
          "افتح محادثة واتساب عبر الزر أدناه وأرفق سند التحويل يدويًا.",
        ],
        en: [
          "Copy the official Jawali wallet details and transfer the order amount.",
          "Capture a clear screenshot of the completed transfer receipt.",
          "Open the WhatsApp order message below and attach your receipt manually.",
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

export function isPaymentMethodConfigured(
  method: LocalTransferMethod | undefined,
): boolean {
  if (!method || !method.enabled) return false;
  return method.fields.some(
    (field) => field.id === "wallet-number" && Boolean(field.value?.trim()),
  );
}
