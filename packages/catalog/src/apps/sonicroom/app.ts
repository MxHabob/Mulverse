import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "sonicroom",
  slug: "sonicroom",
  name: {
    ar: "سونيك روم",
    en: "SonicRoom",
  },
  description: {
    ar: "غرفة مشتركة للاستماع مع الأصدقاء.",
    en: "A shared room for listening with friends.",
  },
  categoryId: "music",
  status: "active",
  brand: {
    monogram: "S",
    background: "#432b1f",
    foreground: "#ffd091",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### سونيك روم\nغرفة مشتركة للاستماع مع الأصدقاء.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### SonicRoom\nA shared room for listening with friends.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["sonicroom", "sonicroom", "سونيك روم"],
  featured: false,
  order: 39,
};
