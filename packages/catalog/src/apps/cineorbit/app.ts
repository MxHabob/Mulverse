import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "cineorbit",
  slug: "cineorbit",
  name: {
    ar: "سين أوربت",
    en: "CineOrbit",
  },
  description: {
    ar: "اكتشف قصصًا متنوعة ضمن تصنيفات ومجموعات.",
    en: "Discover stories across genres and collections.",
  },
  categoryId: "entertainment",
  status: "active",
  brand: {
    monogram: "C",
    background: "#203c4a",
    foreground: "#87dbed",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### سين أوربت\nاكتشف قصصًا متنوعة ضمن تصنيفات ومجموعات.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### CineOrbit\nDiscover stories across genres and collections.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["cineorbit", "cineorbit", "سين أوربت"],
  featured: false,
  order: 27,
};
