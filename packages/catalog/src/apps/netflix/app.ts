import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "netflix",
  slug: "netflix",
  name: {
    ar: "Netflix",
    en: "Netflix",
  },
  description: {
    ar: "أفلام ومسلسلات تناسب كل وقت.",
    en: "Films and series for every occasion.",
  },
  categoryId: "entertainment",
  status: "active",
  brand: {
    monogram: "N",
    background: "#35171b",
    foreground: "#ff6a74",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### Netflix\nأفلام ومسلسلات تناسب كل وقت.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### Netflix\nFilms and series for every occasion.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["نتفلكس", "نتفليكس", "أفلام", "مسلسلات"],
  featured: true,
  order: 8,
};
