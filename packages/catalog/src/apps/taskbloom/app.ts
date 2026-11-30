import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "taskbloom",
  slug: "taskbloom",
  name: {
    ar: "تاسك بلوم",
    en: "TaskBloom",
  },
  description: {
    ar: "خطط لمشاريعك عبر لوحة مهام واضحة.",
    en: "Plan personal projects with a calm task board.",
  },
  categoryId: "productivity",
  status: "active",
  brand: {
    monogram: "T",
    background: "#252b45",
    foreground: "#a8b8ff",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### تاسك بلوم\nخطط لمشاريعك عبر لوحة مهام واضحة.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### TaskBloom\nPlan personal projects with a calm task board.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["taskbloom", "taskbloom", "تاسك بلوم"],
  featured: false,
  order: 45,
};
