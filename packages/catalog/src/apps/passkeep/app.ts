import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "passkeep",
  slug: "passkeep",
  name: {
    ar: "باس كيب",
    en: "PassKeep",
  },
  description: {
    ar: "اجمع ملاحظات كلمات المرور وتذكيرات الأمان.",
    en: "Keep password notes and security reminders together.",
  },
  categoryId: "security",
  status: "active",
  brand: {
    monogram: "P",
    background: "#1f3a32",
    foreground: "#9ce5c0",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### باس كيب\nاجمع ملاحظات كلمات المرور وتذكيرات الأمان.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### PassKeep\nKeep password notes and security reminders together.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["passkeep", "passkeep", "باس كيب"],
  featured: false,
  order: 70,
};
