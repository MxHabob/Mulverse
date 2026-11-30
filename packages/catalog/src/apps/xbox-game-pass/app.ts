import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "xbox-game-pass",
  slug: "xbox-game-pass",
  name: {
    ar: "Xbox Game Pass",
    en: "Xbox Game Pass",
  },
  description: {
    ar: "مجموعة ألعاب تتجدد لتكتشف المزيد.",
    en: "A rotating collection of games to discover.",
  },
  categoryId: "gaming",
  status: "active",
  brand: {
    monogram: "X",
    background: "#1e3525",
    foreground: "#a9ef8b",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### Xbox Game Pass\nمجموعة ألعاب تتجدد لتكتشف المزيد.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### Xbox Game Pass\nA rotating collection of games to discover.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["اكس بوكس", "إكس بوكس", "xbox", "ألعاب"],
  featured: false,
  order: 1,
};
