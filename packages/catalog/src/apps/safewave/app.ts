import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "safewave",
  slug: "safewave",
  name: {
    ar: "سيف ويف",
    en: "SafeWave",
  },
  description: {
    ar: "لوحة خصوصية لمتابعة أجهزتك المتصلة.",
    en: "A privacy dashboard for connected devices.",
  },
  categoryId: "security",
  status: "active",
  brand: {
    monogram: "S",
    background: "#202e49",
    foreground: "#9cc5ff",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### سيف ويف\nلوحة خصوصية لمتابعة أجهزتك المتصلة.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### SafeWave\nA privacy dashboard for connected devices.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["safewave", "safewave", "سيف ويف"],
  featured: false,
  order: 64,
};
