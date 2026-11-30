import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "datamuse-ai",
  slug: "datamuse-ai",
  name: {
    ar: "داتا ميوز",
    en: "DataMuse AI",
  },
  description: {
    ar: "مساعد مبسط لاستكشاف البيانات التجريبية.",
    en: "A lightweight assistant for exploring sample data.",
  },
  categoryId: "ai",
  status: "active",
  brand: {
    monogram: "DA",
    background: "#19244a",
    foreground: "#a9b8ff",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### داتا ميوز\nمساعد مبسط لاستكشاف البيانات التجريبية.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### DataMuse AI\nA lightweight assistant for exploring sample data.\n\nFictional demo listing with sample data for storefront testing.",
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
        ar: "الذكاء الاصطناعي",
        en: "AI",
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
  searchTerms: ["datamuse ai", "datamuse-ai", "داتا ميوز"],
  featured: false,
  order: 25,
};
