import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "vaultkey",
  slug: "vaultkey",
  name: {
    ar: "فولت كي",
    en: "VaultKey",
  },
  description: {
    ar: "نظم بيانات الدخول التجريبية في خزنة آمنة.",
    en: "Store sample credentials in an organized vault.",
  },
  categoryId: "security",
  status: "active",
  brand: {
    monogram: "V",
    background: "#19244a",
    foreground: "#a9b8ff",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### فولت كي\nنظم بيانات الدخول التجريبية في خزنة آمنة.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### VaultKey\nStore sample credentials in an organized vault.\n\nFictional demo listing with sample data for storefront testing.",
    },
  },
  attributes: [
    {
      id: "category",
      label: {
        ar: "الفئة",
        en: "Category",
      },
      value: {
        ar: "الأمان والخصوصية",
        en: "Security & Privacy",
      },
    },
    {
      id: "market",
      label: {
        ar: "السوق",
        en: "Market",
      },
      value: {
        ar: "السعودية",
        en: "Saudi Arabia",
      },
    },
    {
      id: "data-mode",
      label: {
        ar: "نوع البيانات",
        en: "Data mode",
      },
      value: {
        ar: "تجريبية",
        en: "Demo",
      },
    },
  ],
  searchTerms: ["vaultkey", "vaultkey", "فولت كي"],
  featured: false,
  order: 65,
};
