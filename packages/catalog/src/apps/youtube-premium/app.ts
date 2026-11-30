import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "youtube-premium",
  slug: "youtube-premium",
  name: {
    ar: "YouTube Premium",
    en: "YouTube Premium",
  },
  description: {
    ar: "مشاهدة واستماع دون انقطاع.",
    en: "Watch and listen without interruptions.",
  },
  categoryId: "entertainment",
  status: "active",
  brand: {
    monogram: "▶",
    background: "#361c1d",
    foreground: "#ff8581",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### YouTube Premium\nمشاهدة واستماع دون انقطاع.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### YouTube Premium\nWatch and listen without interruptions.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["يوتيوب", "youtube", "بريميوم"],
  featured: true,
  order: 10,
};
