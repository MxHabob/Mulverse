import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "projectgrid",
  slug: "projectgrid",
  name: {
    ar: "بروجكت جريد",
    en: "ProjectGrid",
  },
  description: {
    ar: "لوحة مرئية لمتابعة مراحل المشروع.",
    en: "A visual board for tracking project milestones.",
  },
  categoryId: "productivity",
  status: "active",
  brand: {
    monogram: "P",
    background: "#2c1f3f",
    foreground: "#e1a8ff",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### بروجكت جريد\nلوحة مرئية لمتابعة مراحل المشروع.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### ProjectGrid\nA visual board for tracking project milestones.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["projectgrid", "projectgrid", "بروجكت جريد"],
  featured: false,
  order: 50,
};
