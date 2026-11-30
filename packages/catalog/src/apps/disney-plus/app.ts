import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "disney-plus",
  slug: "disney-plus",
  name: {
    ar: "Disney+",
    en: "Disney+",
  },
  description: {
    ar: "عالم من القصص والأفلام لكل العائلة.",
    en: "A world of stories and films for the whole family.",
  },
  categoryId: "entertainment",
  status: "active",
  brand: {
    monogram: "D+",
    background: "#1b2549",
    foreground: "#91b5ff",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### Disney+\nعالم من القصص والأفلام لكل العائلة.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### Disney+\nA world of stories and films for the whole family.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["ديزني", "disney", "أفلام"],
  featured: false,
  order: 14,
};
