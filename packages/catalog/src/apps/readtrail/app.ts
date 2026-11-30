import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "readtrail",
  slug: "readtrail",
  name: {
    ar: "ريد تريل",
    en: "ReadTrail",
  },
  description: {
    ar: "أداة لمتابعة قراءاتك وأهداف التعلم.",
    en: "A reading tracker for books and learning goals.",
  },
  categoryId: "learning",
  status: "active",
  brand: {
    monogram: "R",
    background: "#432b1f",
    foreground: "#ffd091",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### ريد تريل\nأداة لمتابعة قراءاتك وأهداف التعلم.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### ReadTrail\nA reading tracker for books and learning goals.\n\nFictional demo listing with sample data for storefront testing.",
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
        ar: "التعلّم",
        en: "Learning",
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
  searchTerms: ["readtrail", "readtrail", "ريد تريل"],
  featured: false,
  order: 63,
};
