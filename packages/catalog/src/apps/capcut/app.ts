import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "capcut",
  slug: "capcut",
  name: {
    ar: "CapCut Pro",
    en: "CapCut Pro",
  },
  description: {
    ar: "أدوات إضافية لتحرير الفيديو وصناعة المحتوى.",
    en: "Extra tools for video editing and content creation.",
  },
  categoryId: "design",
  status: "active",
  brand: {
    monogram: "Cc",
    background: "#20222a",
    foreground: "#f2f2f5",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### CapCut Pro\nأدوات إضافية لتحرير الفيديو وصناعة المحتوى.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### CapCut Pro\nExtra tools for video editing and content creation.\n\nFictional demo listing with sample data for storefront testing.",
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
        ar: "التصميم والإبداع",
        en: "Design & Creativity",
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
  searchTerms: ["كاب كت", "capcut", "فيديو"],
  featured: false,
  order: 17,
};
