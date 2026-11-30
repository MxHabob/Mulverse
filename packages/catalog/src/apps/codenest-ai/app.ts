import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "codenest-ai",
  slug: "codenest-ai",
  name: {
    ar: "كود نيست",
    en: "CodeNest AI",
  },
  description: {
    ar: "مساعد برمجي لمهام التطوير اليومية.",
    en: "A coding assistant for small development tasks.",
  },
  categoryId: "ai",
  status: "active",
  brand: {
    monogram: "CA",
    background: "#432b1f",
    foreground: "#ffd091",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### كود نيست\nمساعد برمجي لمهام التطوير اليومية.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### CodeNest AI\nA coding assistant for small development tasks.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["codenest ai", "codenest-ai", "كود نيست"],
  featured: false,
  order: 23,
};
