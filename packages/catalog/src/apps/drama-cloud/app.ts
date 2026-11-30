import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "drama-cloud",
  slug: "drama-cloud",
  name: {
    ar: "دراما كلاود",
    en: "DramaCloud",
  },
  description: {
    ar: "وجهة للمسلسلات الدرامية والإصدارات الجديدة.",
    en: "A home for serialized dramas and new releases.",
  },
  categoryId: "entertainment",
  status: "active",
  brand: {
    monogram: "D",
    background: "#432b1f",
    foreground: "#ffd091",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### دراما كلاود\nوجهة للمسلسلات الدرامية والإصدارات الجديدة.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### DramaCloud\nA home for serialized dramas and new releases.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["dramacloud", "drama-cloud", "دراما كلاود"],
  featured: false,
  order: 31,
};
