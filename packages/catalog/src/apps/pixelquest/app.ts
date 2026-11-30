import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "pixelquest",
  slug: "pixelquest",
  name: {
    ar: "بكسل كويست",
    en: "PixelQuest",
  },
  description: {
    ar: "اكتشف مغامرات مستقلة واحفظ تقدمك.",
    en: "Discover indie adventures and save your progress.",
  },
  categoryId: "gaming",
  status: "active",
  brand: {
    monogram: "P",
    background: "#252b45",
    foreground: "#a8b8ff",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### بكسل كويست\nاكتشف مغامرات مستقلة واحفظ تقدمك.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### PixelQuest\nDiscover indie adventures and save your progress.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["pixelquest", "pixelquest", "بكسل كويست"],
  featured: false,
  order: 53,
};
