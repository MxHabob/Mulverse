import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "lyricloom",
  slug: "lyricloom",
  name: {
    ar: "ليريك لوم",
    en: "LyricLoom",
  },
  description: {
    ar: "تابع كلمات الأغاني واحفظ أداءاتك المفضلة.",
    en: "Follow lyrics and save favorite performances.",
  },
  categoryId: "music",
  status: "active",
  brand: {
    monogram: "L",
    background: "#1f3a32",
    foreground: "#9ce5c0",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### ليريك لوم\nتابع كلمات الأغاني واحفظ أداءاتك المفضلة.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### LyricLoom\nFollow lyrics and save favorite performances.\n\nFictional demo listing with sample data for storefront testing.",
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
        ar: "الموسيقى",
        en: "Music",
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
  searchTerms: ["lyricloom", "lyricloom", "ليريك لوم"],
  featured: false,
  order: 38,
};
