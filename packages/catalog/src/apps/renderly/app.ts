import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "renderly",
  slug: "renderly",
  name: {
    ar: "رندرلي",
    en: "Renderly",
  },
  description: {
    ar: "مساحة لإنشاء النماذج ومعاينات المنتجات.",
    en: "A workspace for mockups and product previews.",
  },
  categoryId: "design",
  status: "active",
  brand: {
    monogram: "R",
    background: "#3c223d",
    foreground: "#f0a8d1",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### رندرلي\nمساحة لإنشاء النماذج ومعاينات المنتجات.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### Renderly\nA workspace for mockups and product previews.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["renderly", "renderly", "رندرلي"],
  featured: false,
  order: 44,
};
