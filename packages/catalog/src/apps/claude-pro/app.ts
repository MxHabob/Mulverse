import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "claude-pro",
  slug: "claude-pro",
  name: {
    ar: "Claude Pro",
    en: "Claude Pro",
  },
  description: {
    ar: "مساعد ذكي للبحث والكتابة والتحليل.",
    en: "An AI assistant for research, writing, and analysis.",
  },
  categoryId: "ai",
  status: "active",
  brand: {
    monogram: "C",
    background: "#35291f",
    foreground: "#ffc48e",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### Claude Pro\nمساعد ذكي للبحث والكتابة والتحليل.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### Claude Pro\nAn AI assistant for research, writing, and analysis.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["claude", "anthropic", "كلود"],
  featured: false,
  order: 11,
};
