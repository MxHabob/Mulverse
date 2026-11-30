import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "storybox-plus",
  slug: "storybox-plus",
  name: {
    ar: "ستوري بوكس بلس",
    en: "Storybox Plus",
  },
  description: {
    ar: "مكتبة متجددة من القصص القصيرة.",
    en: "A growing library of short-form stories.",
  },
  categoryId: "entertainment",
  status: "active",
  brand: {
    monogram: "SP",
    background: "#3c223d",
    foreground: "#f0a8d1",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### ستوري بوكس بلس\nمكتبة متجددة من القصص القصيرة.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### Storybox Plus\nA growing library of short-form stories.\n\nFictional demo listing with sample data for storefront testing.",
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
        ar: "الترفيه",
        en: "Entertainment",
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
  searchTerms: ["storybox plus", "storybox-plus", "ستوري بوكس بلس"],
  featured: false,
  order: 28,
};
