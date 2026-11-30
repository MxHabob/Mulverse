import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "sageflow-ai",
  slug: "sageflow-ai",
  name: {
    ar: "سيج فلو",
    en: "SageFlow AI",
  },
  description: {
    ar: "مسارات ذكية بسيطة للأعمال الإبداعية اليومية.",
    en: "Simple AI workflows for routine creative work.",
  },
  categoryId: "ai",
  status: "active",
  brand: {
    monogram: "SA",
    background: "#252b45",
    foreground: "#a8b8ff",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### سيج فلو\nمسارات ذكية بسيطة للأعمال الإبداعية اليومية.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### SageFlow AI\nSimple AI workflows for routine creative work.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["sageflow ai", "sageflow-ai", "سيج فلو"],
  featured: false,
  order: 21,
};
