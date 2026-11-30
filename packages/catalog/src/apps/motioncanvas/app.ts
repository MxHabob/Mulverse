import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "motioncanvas",
  slug: "motioncanvas",
  name: {
    ar: "موشن كانفس",
    en: "MotionCanvas",
  },
  description: {
    ar: "خطط للرسوم المتحركة ولوحات القصص بسهولة.",
    en: "Plan lightweight motion graphics and storyboards.",
  },
  categoryId: "design",
  status: "active",
  brand: {
    monogram: "M",
    background: "#2c1f3f",
    foreground: "#e1a8ff",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### موشن كانفس\nخطط للرسوم المتحركة ولوحات القصص بسهولة.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### MotionCanvas\nPlan lightweight motion graphics and storyboards.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["motioncanvas", "motioncanvas", "موشن كانفس"],
  featured: false,
  order: 42,
};
