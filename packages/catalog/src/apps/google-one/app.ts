import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "google-one",
  slug: "google-one",
  name: {
    ar: "Google One",
    en: "Google One",
  },
  description: {
    ar: "مساحة وأدوات إضافية لملفاتك وصورك.",
    en: "Extra storage and tools for your files and photos.",
  },
  categoryId: "productivity",
  status: "active",
  brand: {
    monogram: "G",
    background: "#252d45",
    foreground: "#aec2ff",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### Google One\nمساحة وأدوات إضافية لملفاتك وصورك.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### Google One\nExtra storage and tools for your files and photos.\n\nFictional demo listing with sample data for storefront testing.",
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
        ar: "الإنتاجية",
        en: "Productivity",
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
  searchTerms: ["جوجل", "google", "مساحة تخزين"],
  featured: false,
  order: 16,
};
