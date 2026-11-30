import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "shieldnet",
  slug: "shieldnet",
  name: {
    ar: "شيلد نت",
    en: "ShieldNet",
  },
  description: {
    ar: "راجع إعدادات حماية أجهزتك من مكان واحد.",
    en: "Review device protection settings in one place.",
  },
  categoryId: "security",
  status: "active",
  brand: {
    monogram: "S",
    background: "#2c1f3f",
    foreground: "#e1a8ff",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### شيلد نت\nراجع إعدادات حماية أجهزتك من مكان واحد.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### ShieldNet\nReview device protection settings in one place.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["shieldnet", "shieldnet", "شيلد نت"],
  featured: false,
  order: 66,
};
