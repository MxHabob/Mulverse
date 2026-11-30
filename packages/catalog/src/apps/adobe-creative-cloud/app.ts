import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "adobe-creative-cloud",
  slug: "adobe-creative-cloud",
  name: {
    ar: "Adobe Creative Cloud",
    en: "Adobe Creative Cloud",
  },
  description: {
    ar: "مجموعة أدوات إبداعية للتصميم والصورة والفيديو.",
    en: "A creative toolkit for design, photography, and video.",
  },
  categoryId: "design",
  status: "active",
  brand: {
    monogram: "A",
    background: "#381b20",
    foreground: "#ff858e",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### Adobe Creative Cloud\nمجموعة أدوات إبداعية للتصميم والصورة والفيديو.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### Adobe Creative Cloud\nA creative toolkit for design, photography, and video.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["أدوبي", "adobe", "creative cloud"],
  featured: false,
  order: 15,
};
