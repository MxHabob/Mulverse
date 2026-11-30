import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "echo-mind",
  slug: "echo-mind",
  name: {
    ar: "إيكو مايند",
    en: "EchoMind",
  },
  description: {
    ar: "مساعد ذكي للملاحظات والبحث والملخصات.",
    en: "An AI companion for notes, research, and summaries.",
  },
  categoryId: "ai",
  status: "active",
  brand: {
    monogram: "E",
    background: "#3c223d",
    foreground: "#f0a8d1",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### إيكو مايند\nمساعد ذكي للملاحظات والبحث والملخصات.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### EchoMind\nAn AI companion for notes, research, and summaries.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["echomind", "echo-mind", "إيكو مايند"],
  featured: false,
  order: 20,
};
