import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "tracktide",
  slug: "tracktide",
  name: {
    ar: "تراك تايد",
    en: "TrackTide",
  },
  description: {
    ar: "أنشئ موسيقاك الخاصة واكتشف أعمالًا جديدة.",
    en: "Build a personal soundtrack from new finds.",
  },
  categoryId: "music",
  status: "active",
  brand: {
    monogram: "T",
    background: "#252b45",
    foreground: "#a8b8ff",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### تراك تايد\nأنشئ موسيقاك الخاصة واكتشف أعمالًا جديدة.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### TrackTide\nBuild a personal soundtrack from new finds.\n\nFictional demo listing with sample data for storefront testing.",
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
        ar: "الموسيقى",
        en: "Music",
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
  searchTerms: ["tracktide", "tracktide", "تراك تايد"],
  featured: false,
  order: 37,
};
