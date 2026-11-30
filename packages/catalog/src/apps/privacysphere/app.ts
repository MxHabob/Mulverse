import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "privacysphere",
  slug: "privacysphere",
  name: {
    ar: "برايفسي سفير",
    en: "PrivacySphere",
  },
  description: {
    ar: "إعدادات بسيطة لعادات الخصوصية الرقمية.",
    en: "Simple controls for your digital privacy habits.",
  },
  categoryId: "security",
  status: "active",
  brand: {
    monogram: "P",
    background: "#203c4a",
    foreground: "#87dbed",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### برايفسي سفير\nإعدادات بسيطة لعادات الخصوصية الرقمية.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### PrivacySphere\nSimple controls for your digital privacy habits.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["privacysphere", "privacysphere", "برايفسي سفير"],
  featured: false,
  order: 67,
};
