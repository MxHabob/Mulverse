import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "notion",
  slug: "notion",
  name: {
    ar: "Notion Plus",
    en: "Notion Plus",
  },
  description: {
    ar: "مكان واحد لتنظيم ملاحظاتك ومشاريعك.",
    en: "One place to organize your notes and projects.",
  },
  categoryId: "productivity",
  status: "active",
  brand: {
    monogram: "N",
    background: "#292b30",
    foreground: "#f1f0eb",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### Notion Plus\nمكان واحد لتنظيم ملاحظاتك ومشاريعك.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### Notion Plus\nOne place to organize your notes and projects.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["نوشن", "notion", "تنظيم"],
  featured: false,
  order: 13,
};
