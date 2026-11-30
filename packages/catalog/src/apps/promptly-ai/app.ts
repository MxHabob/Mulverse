import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "promptly-ai",
  slug: "promptly-ai",
  name: {
    ar: "برومبتلي",
    en: "Promptly AI",
  },
  description: {
    ar: "مساحة عملية لكتابة الأوامر وتحسينها.",
    en: "A focused workspace for writing and refining prompts.",
  },
  categoryId: "ai",
  status: "active",
  brand: {
    monogram: "PA",
    background: "#203c4a",
    foreground: "#87dbed",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### برومبتلي\nمساحة عملية لكتابة الأوامر وتحسينها.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### Promptly AI\nA focused workspace for writing and refining prompts.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["promptly ai", "promptly-ai", "برومبتلي"],
  featured: false,
  order: 19,
};
