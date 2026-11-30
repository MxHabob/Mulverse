import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "microsoft-365",
  slug: "microsoft-365",
  name: {
    ar: "Microsoft 365",
    en: "Microsoft 365",
  },
  description: {
    ar: "تطبيقات وأدوات تساعدك في الدراسة والعمل.",
    en: "Apps and tools for studying and getting work done.",
  },
  categoryId: "productivity",
  status: "active",
  brand: {
    monogram: "M",
    background: "#1b2b3a",
    foreground: "#84caff",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### Microsoft 365\nتطبيقات وأدوات تساعدك في الدراسة والعمل.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### Microsoft 365\nApps and tools for studying and getting work done.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["مايكروسوفت", "office", "اوفيس", "وورد"],
  featured: false,
  order: 7,
};
