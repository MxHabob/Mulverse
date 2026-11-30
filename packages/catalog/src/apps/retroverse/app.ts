import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "retroverse",
  slug: "retroverse",
  name: {
    ar: "ريتروفيرس",
    en: "RetroVerse",
  },
  description: {
    ar: "استعد تجارب الأركيد المستوحاة من الألعاب الكلاسيكية.",
    en: "Revisit classic-inspired arcade experiences.",
  },
  categoryId: "gaming",
  status: "active",
  brand: {
    monogram: "R",
    background: "#19244a",
    foreground: "#a9b8ff",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### ريتروفيرس\nاستعد تجارب الأركيد المستوحاة من الألعاب الكلاسيكية.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### RetroVerse\nRevisit classic-inspired arcade experiences.\n\nFictional demo listing with sample data for storefront testing.",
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
        ar: "الألعاب",
        en: "Gaming",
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
  searchTerms: ["retroverse", "retroverse", "ريتروفيرس"],
  featured: false,
  order: 57,
};
