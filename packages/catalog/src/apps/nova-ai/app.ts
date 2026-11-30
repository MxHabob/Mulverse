import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "nova-ai",
  slug: "nova-ai",
  name: {
    ar: "نوفا للذكاء الاصطناعي",
    en: "Nova AI",
  },
  description: {
    ar: "مساعد إبداعي للأفكار والأسئلة اليومية.",
    en: "A creative assistant for ideas and everyday questions.",
  },
  categoryId: "ai",
  status: "active",
  brand: {
    monogram: "NA",
    background: "#2c1f3f",
    foreground: "#e1a8ff",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### نوفا للذكاء الاصطناعي\nمساعد إبداعي للأفكار والأسئلة اليومية.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### Nova AI\nA creative assistant for ideas and everyday questions.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["nova ai", "nova-ai", "نوفا للذكاء الاصطناعي"],
  featured: false,
  order: 18,
};
