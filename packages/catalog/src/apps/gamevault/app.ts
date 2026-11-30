import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "gamevault",
  slug: "gamevault",
  name: {
    ar: "جيم فولت",
    en: "GameVault",
  },
  description: {
    ar: "مجموعة ألعاب متجددة للاستكشاف.",
    en: "A rotating collection of games to explore.",
  },
  categoryId: "gaming",
  status: "active",
  brand: {
    monogram: "G",
    background: "#203c4a",
    foreground: "#87dbed",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### جيم فولت\nمجموعة ألعاب متجددة للاستكشاف.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### GameVault\nA rotating collection of games to explore.\n\nFictional demo listing with sample data for storefront testing.",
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
        ar: "الألعاب",
        en: "Gaming",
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
  searchTerms: ["gamevault", "gamevault", "جيم فولت"],
  featured: false,
  order: 51,
};
