import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "coursera",
  slug: "coursera",
  aliases: ["coursera-plus"],
  name: {
    ar: "Coursera",
    en: "Coursera",
  },
  description: {
    ar: "دورات ومسارات تعليمية لتطوير مهاراتك.",
    en: "Courses and learning paths to build your skills.",
  },
  categoryId: "learning",
  status: "active",
  brand: {
    monogram: "Co",
    background: "#182e50",
    foreground: "#8bc5ff",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### Coursera Plus\nدورات ومسارات تعليمية لتطوير مهاراتك.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### Coursera Plus\nCourses and learning paths to build your skills.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["كورسيرا", "coursera", "تعلم", "دورات"],
  featured: false,
  order: 6,
};
