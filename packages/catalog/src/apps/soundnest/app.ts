import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "soundnest",
  slug: "soundnest",
  name: {
    ar: "ساوند نيست",
    en: "SoundNest",
  },
  description: {
    ar: "اجمع ألبوماتك وبودكاستك وقوائم الاستماع.",
    en: "Collect albums, podcasts, and listening queues.",
  },
  categoryId: "music",
  status: "active",
  brand: {
    monogram: "S",
    background: "#2c1f3f",
    foreground: "#e1a8ff",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### ساوند نيست\nاجمع ألبوماتك وبودكاستك وقوائم الاستماع.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### SoundNest\nCollect albums, podcasts, and listening queues.\n\nFictional demo listing with sample data for storefront testing.",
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
        ar: "الموسيقى",
        en: "Music",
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
  searchTerms: ["soundnest", "soundnest", "ساوند نيست"],
  featured: false,
  order: 34,
};
