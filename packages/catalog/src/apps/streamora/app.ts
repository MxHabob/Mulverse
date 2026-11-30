import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "streamora",
  slug: "streamora",
  name: {
    ar: "ستريمورا",
    en: "Streamora",
  },
  description: {
    ar: "وجهة مختارة للأفلام والمسلسلات.",
    en: "A curated destination for films and series.",
  },
  categoryId: "entertainment",
  status: "active",
  brand: {
    monogram: "S",
    background: "#2c1f3f",
    foreground: "#e1a8ff",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### ستريمورا\nوجهة مختارة للأفلام والمسلسلات.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### Streamora\nA curated destination for films and series.\n\nFictional demo listing with sample data for storefront testing.",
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
        ar: "الترفيه",
        en: "Entertainment",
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
  searchTerms: ["streamora", "streamora", "ستريمورا"],
  featured: false,
  order: 26,
};
