import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "focusdesk",
  slug: "focusdesk",
  name: {
    ar: "فوكس دسك",
    en: "FocusDesk",
  },
  description: {
    ar: "اجمع جلسات التركيز وأولوياتك اليومية.",
    en: "Keep focused sessions and daily priorities together.",
  },
  categoryId: "productivity",
  status: "active",
  brand: {
    monogram: "F",
    background: "#1f3a32",
    foreground: "#9ce5c0",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### فوكس دسك\nاجمع جلسات التركيز وأولوياتك اليومية.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### FocusDesk\nKeep focused sessions and daily priorities together.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["focusdesk", "focusdesk", "فوكس دسك"],
  featured: false,
  order: 46,
};
