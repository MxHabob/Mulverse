import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "syncnote",
  slug: "syncnote",
  name: {
    ar: "سينك نوت",
    en: "SyncNote",
  },
  description: {
    ar: "زامن ملاحظاتك وقوائمك بين أجهزتك.",
    en: "Keep notes and checklists in sync across devices.",
  },
  categoryId: "productivity",
  status: "active",
  brand: {
    monogram: "S",
    background: "#19244a",
    foreground: "#a9b8ff",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### سينك نوت\nزامن ملاحظاتك وقوائمك بين أجهزتك.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### SyncNote\nKeep notes and checklists in sync across devices.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["syncnote", "syncnote", "سينك نوت"],
  featured: false,
  order: 49,
};
