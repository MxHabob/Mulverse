import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "lockpath",
  slug: "lockpath",
  name: {
    ar: "لوك باث",
    en: "LockPath",
  },
  description: {
    ar: "قائمة إرشادية لأساسيات حماية الحسابات.",
    en: "A guided checklist for account safety basics.",
  },
  categoryId: "security",
  status: "active",
  brand: {
    monogram: "L",
    background: "#3c223d",
    foreground: "#f0a8d1",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### لوك باث\nقائمة إرشادية لأساسيات حماية الحسابات.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### LockPath\nA guided checklist for account safety basics.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["lockpath", "lockpath", "لوك باث"],
  featured: false,
  order: 68,
};
