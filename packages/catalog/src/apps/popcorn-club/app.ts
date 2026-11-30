import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "popcorn-club",
  slug: "popcorn-club",
  name: {
    ar: "بوبكورن كلَب",
    en: "Popcorn Club",
  },
  description: {
    ar: "قوائم مشاهدة مختارة تناسب مختلف الأوقات.",
    en: "Browse themed watchlists for every mood.",
  },
  categoryId: "entertainment",
  status: "active",
  brand: {
    monogram: "PC",
    background: "#202e49",
    foreground: "#9cc5ff",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### بوبكورن كلَب\nقوائم مشاهدة مختارة تناسب مختلف الأوقات.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### Popcorn Club\nBrowse themed watchlists for every mood.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["popcorn club", "popcorn-club", "بوبكورن كلَب"],
  featured: false,
  order: 32,
};
