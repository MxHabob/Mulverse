import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "netguardian",
  slug: "netguardian",
  name: {
    ar: "نت غارديان",
    en: "NetGuardian",
  },
  description: {
    ar: "تابع حالة الشبكة واتصالات الأجهزة.",
    en: "Monitor network health and device connections.",
  },
  categoryId: "security",
  status: "active",
  brand: {
    monogram: "N",
    background: "#252b45",
    foreground: "#a8b8ff",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### نت غارديان\nتابع حالة الشبكة واتصالات الأجهزة.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### NetGuardian\nMonitor network health and device connections.\n\nFictional demo listing with sample data for storefront testing.",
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
        ar: "الأمان والخصوصية",
        en: "Security & Privacy",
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
  searchTerms: ["netguardian", "netguardian", "نت غارديان"],
  featured: false,
  order: 69,
};
