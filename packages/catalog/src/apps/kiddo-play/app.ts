import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "kiddo-play",
  slug: "kiddo-play",
  name: {
    ar: "كيدو بلاي",
    en: "Kiddo Play",
  },
  description: {
    ar: "مساحة عائلية لمغامرات كرتونية ممتعة.",
    en: "A family-friendly space for animated adventures.",
  },
  categoryId: "entertainment",
  status: "active",
  brand: {
    monogram: "KP",
    background: "#252b45",
    foreground: "#a8b8ff",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### كيدو بلاي\nمساحة عائلية لمغامرات كرتونية ممتعة.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### Kiddo Play\nA family-friendly space for animated adventures.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["kiddo play", "kiddo-play", "كيدو بلاي"],
  featured: false,
  order: 29,
};
