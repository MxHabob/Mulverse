import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "discord-nitro",
  slug: "discord-nitro",
  name: {
    ar: "Discord Nitro",
    en: "Discord Nitro",
  },
  description: {
    ar: "مزايا إضافية لمجتمعاتك ومحادثاتك.",
    en: "Extra perks for your communities and conversations.",
  },
  categoryId: "gaming",
  status: "active",
  brand: {
    monogram: "D",
    background: "#29294a",
    foreground: "#aaa6ff",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### Discord Nitro\nمزايا إضافية لمجتمعاتك ومحادثاتك.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### Discord Nitro\nExtra perks for your communities and conversations.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["ديسكورد", "discord", "nitro"],
  featured: false,
  order: 12,
};
