import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "figma",
  slug: "figma",
  name: {
    ar: "Figma",
    en: "Figma",
  },
  description: {
    ar: "صمّم وشارك أفكارك مع فريقك.",
    en: "Design and share ideas with your team.",
  },
  categoryId: "design",
  status: "active",
  brand: {
    monogram: "F",
    background: "#39231f",
    foreground: "#ffaf91",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### Figma\nصمّم وشارك أفكارك مع فريقك.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### Figma\nDesign and share ideas with your team.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["فيجما", "figma", "تصميم"],
  featured: false,
  order: 9,
};
