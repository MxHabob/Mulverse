import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "languagekit",
  slug: "languagekit",
  name: {
    ar: "لانغويج كت",
    en: "LanguageKit",
  },
  description: {
    ar: "تدرب على المفردات والمحادثات اليومية.",
    en: "Practice vocabulary and everyday conversations.",
  },
  categoryId: "learning",
  status: "active",
  brand: {
    monogram: "L",
    background: "#3c223d",
    foreground: "#f0a8d1",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### لانغويج كت\nتدرب على المفردات والمحادثات اليومية.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### LanguageKit\nPractice vocabulary and everyday conversations.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["languagekit", "languagekit", "لانغويج كت"],
  featured: false,
  order: 60,
};
