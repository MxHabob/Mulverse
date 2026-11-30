import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "learnloop",
  slug: "learnloop",
  name: {
    ar: "ليرن لوب",
    en: "LearnLoop",
  },
  description: {
    ar: "أنشئ روتين دراسة ثابتًا عبر دروس موجهة.",
    en: "Build a steady study routine with guided lessons.",
  },
  categoryId: "learning",
  status: "active",
  brand: {
    monogram: "L",
    background: "#203c4a",
    foreground: "#87dbed",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### ليرن لوب\nأنشئ روتين دراسة ثابتًا عبر دروس موجهة.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### LearnLoop\nBuild a steady study routine with guided lessons.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["learnloop", "learnloop", "ليرن لوب"],
  featured: false,
  order: 59,
};
