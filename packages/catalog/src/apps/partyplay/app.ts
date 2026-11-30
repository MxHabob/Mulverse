import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "partyplay",
  slug: "partyplay",
  name: {
    ar: "بارتي بلاي",
    en: "PartyPlay",
  },
  description: {
    ar: "ألعاب جماعية سريعة للأصدقاء والعائلة.",
    en: "Quick party games for friends and families.",
  },
  categoryId: "gaming",
  status: "active",
  brand: {
    monogram: "P",
    background: "#202e49",
    foreground: "#9cc5ff",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### بارتي بلاي\nألعاب جماعية سريعة للأصدقاء والعائلة.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### PartyPlay\nQuick party games for friends and families.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["partyplay", "partyplay", "بارتي بلاي"],
  featured: false,
  order: 56,
};
