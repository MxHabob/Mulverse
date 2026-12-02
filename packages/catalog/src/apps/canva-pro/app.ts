import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "canva",
  slug: "canva",
  aliases: ["canva-pro"],
  name: {
    ar: "Canva",
    en: "Canva",
  },
  description: {
    ar: "أدوات تصميم سهلة لمشاريعك وأفكارك.",
    en: "Easy-to-use design tools for your projects and ideas.",
  },
  categoryId: "design",
  status: "active",
  brand: {
    monogram: "Ca",
    background: "#253468",
    foreground: "#92c9ff",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### Canva Pro\nأدوات تصميم سهلة لمشاريعك وأفكارك.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### Canva Pro\nEasy-to-use design tools for your projects and ideas.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["كانفا", "canva", "تصميم"],
  featured: true,
  order: 4,
};
