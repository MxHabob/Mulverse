import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "typefoundry",
  slug: "typefoundry",
  name: {
    ar: "تايب فاوندري",
    en: "TypeFoundry",
  },
  description: {
    ar: "استكشف تنسيقات الخطوط واحفظ مجموعاتك.",
    en: "Browse type pairings and save font collections.",
  },
  categoryId: "design",
  status: "active",
  brand: {
    monogram: "T",
    background: "#203c4a",
    foreground: "#87dbed",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### تايب فاوندري\nاستكشف تنسيقات الخطوط واحفظ مجموعاتك.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### TypeFoundry\nBrowse type pairings and save font collections.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["typefoundry", "typefoundry", "تايب فاوندري"],
  featured: false,
  order: 43,
};
