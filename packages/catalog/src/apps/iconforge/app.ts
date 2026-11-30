import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "iconforge",
  slug: "iconforge",
  name: {
    ar: "أيقون فورج",
    en: "IconForge",
  },
  description: {
    ar: "أنشئ مجموعات الأيقونات ونظمها لمشاريعك.",
    en: "Create and organize icon sets for your projects.",
  },
  categoryId: "design",
  status: "active",
  brand: {
    monogram: "I",
    background: "#19244a",
    foreground: "#a9b8ff",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### أيقون فورج\nأنشئ مجموعات الأيقونات ونظمها لمشاريعك.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### IconForge\nCreate and organize icon sets for your projects.\n\nFictional demo listing with sample data for storefront testing.",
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
        ar: "التصميم والإبداع",
        en: "Design & Creativity",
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
  searchTerms: ["iconforge", "iconforge", "أيقون فورج"],
  featured: false,
  order: 41,
};
