import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "mathmosaic",
  slug: "mathmosaic",
  name: {
    ar: "ماث موزايك",
    en: "MathMosaic",
  },
  description: {
    ar: "استكشف مفاهيم الرياضيات بتدريبات تفاعلية.",
    en: "Explore math concepts through interactive practice.",
  },
  categoryId: "learning",
  status: "active",
  brand: {
    monogram: "M",
    background: "#1f3a32",
    foreground: "#9ce5c0",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### ماث موزايك\nاستكشف مفاهيم الرياضيات بتدريبات تفاعلية.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### MathMosaic\nExplore math concepts through interactive practice.\n\nFictional demo listing with sample data for storefront testing.",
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
        ar: "التعلّم",
        en: "Learning",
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
  searchTerms: ["mathmosaic", "mathmosaic", "ماث موزايك"],
  featured: false,
  order: 62,
};
