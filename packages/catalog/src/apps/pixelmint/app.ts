import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "pixelmint",
  slug: "pixelmint",
  name: {
    ar: "بكسل منت",
    en: "PixelMint",
  },
  description: {
    ar: "مجموعة أدوات عملية للتصميم الرقمي.",
    en: "A compact toolkit for digital visual design.",
  },
  categoryId: "design",
  status: "active",
  brand: {
    monogram: "P",
    background: "#202e49",
    foreground: "#9cc5ff",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### بكسل منت\nمجموعة أدوات عملية للتصميم الرقمي.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### PixelMint\nA compact toolkit for digital visual design.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["pixelmint", "pixelmint", "بكسل منت"],
  featured: false,
  order: 40,
};
