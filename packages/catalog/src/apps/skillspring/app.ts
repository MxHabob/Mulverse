import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "skillspring",
  slug: "skillspring",
  name: {
    ar: "سكيل سبرينغ",
    en: "SkillSpring",
  },
  description: {
    ar: "مسارات تعلم قصيرة لاكتساب مهارات عملية.",
    en: "Short learning paths for practical new skills.",
  },
  categoryId: "learning",
  status: "active",
  brand: {
    monogram: "S",
    background: "#2c1f3f",
    foreground: "#e1a8ff",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### سكيل سبرينغ\nمسارات تعلم قصيرة لاكتساب مهارات عملية.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### SkillSpring\nShort learning paths for practical new skills.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["skillspring", "skillspring", "سكيل سبرينغ"],
  featured: false,
  order: 58,
};
