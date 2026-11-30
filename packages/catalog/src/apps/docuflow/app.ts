import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "docuflow",
  slug: "docuflow",
  name: {
    ar: "دوكو فلو",
    en: "DocuFlow",
  },
  description: {
    ar: "اكتب مستندات العمل وراجعها وشاركها.",
    en: "Draft, review, and share working documents.",
  },
  categoryId: "productivity",
  status: "active",
  brand: {
    monogram: "D",
    background: "#202e49",
    foreground: "#9cc5ff",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### دوكو فلو\nاكتب مستندات العمل وراجعها وشاركها.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### DocuFlow\nDraft, review, and share working documents.\n\nFictional demo listing with sample data for storefront testing.",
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
        ar: "الإنتاجية",
        en: "Productivity",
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
  searchTerms: ["docuflow", "docuflow", "دوكو فلو"],
  featured: false,
  order: 48,
};
