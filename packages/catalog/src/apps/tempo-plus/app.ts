import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "tempo-plus",
  slug: "tempo-plus",
  name: {
    ar: "تيمبو بلس",
    en: "Tempo Plus",
  },
  description: {
    ar: "مشغل بسيط للاستماع بتركيز.",
    en: "A simple player for focused listening.",
  },
  categoryId: "music",
  status: "active",
  brand: {
    monogram: "TP",
    background: "#203c4a",
    foreground: "#87dbed",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### تيمبو بلس\nمشغل بسيط للاستماع بتركيز.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### Tempo Plus\nA simple player for focused listening.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["tempo plus", "tempo-plus", "تيمبو بلس"],
  featured: false,
  order: 35,
};
