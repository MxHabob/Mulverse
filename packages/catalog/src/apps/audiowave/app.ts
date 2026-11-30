import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "audiowave",
  slug: "audiowave",
  name: {
    ar: "أوديو ويف",
    en: "AudioWave",
  },
  description: {
    ar: "استكشف مجموعات صوتية مختارة حسب الموضوع.",
    en: "Explore audio collections curated by theme.",
  },
  categoryId: "music",
  status: "active",
  brand: {
    monogram: "A",
    background: "#3c223d",
    foreground: "#f0a8d1",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### أوديو ويف\nاستكشف مجموعات صوتية مختارة حسب الموضوع.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### AudioWave\nExplore audio collections curated by theme.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["audiowave", "audiowave", "أوديو ويف"],
  featured: false,
  order: 36,
};
