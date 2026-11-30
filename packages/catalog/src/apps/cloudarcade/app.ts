import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "cloudarcade",
  slug: "cloudarcade",
  name: {
    ar: "كلاود أركيد",
    en: "CloudArcade",
  },
  description: {
    ar: "العب مجموعة من الألعاب الخفيفة عبر السحابة.",
    en: "Play a selection of casual games from the cloud.",
  },
  categoryId: "gaming",
  status: "active",
  brand: {
    monogram: "C",
    background: "#3c223d",
    foreground: "#f0a8d1",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### كلاود أركيد\nالعب مجموعة من الألعاب الخفيفة عبر السحابة.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### CloudArcade\nPlay a selection of casual games from the cloud.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["cloudarcade", "cloudarcade", "كلاود أركيد"],
  featured: false,
  order: 52,
};
