import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "codegarden",
  slug: "codegarden",
  name: {
    ar: "كود غاردن",
    en: "CodeGarden",
  },
  description: {
    ar: "تعلم البرمجة عبر مشاريع تطبيقية موجهة.",
    en: "Learn coding through guided hands-on projects.",
  },
  categoryId: "learning",
  status: "active",
  brand: {
    monogram: "C",
    background: "#252b45",
    foreground: "#a8b8ff",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### كود غاردن\nتعلم البرمجة عبر مشاريع تطبيقية موجهة.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### CodeGarden\nLearn coding through guided hands-on projects.\n\nFictional demo listing with sample data for storefront testing.",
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
        ar: "التعلّم",
        en: "Learning",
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
  searchTerms: ["codegarden", "codegarden", "كود غاردن"],
  featured: false,
  order: 61,
};
