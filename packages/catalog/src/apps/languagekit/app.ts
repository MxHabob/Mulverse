import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "babbel",
  slug: "babbel",
  name: {
    ar: "بابِّل",
    en: "Babbel",
  },
  description: {
    ar: "دروس لغة عملية تناسب المحادثة والحياة اليومية.",
    en: "Practical language lessons for real-life conversation.",
  },
  categoryId: "learning",
  status: "active",
  brand: {
    monogram: "B",
    background: "#101828",
    foreground: "#FF6B2B",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### بابِّل\nدروس لغة عملية تناسب المحادثة والحياة اليومية.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### Babbel\nPractical language lessons for real-life conversation.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["Babbel", "بابِّل", "babbel"],
  featured: true,
  order: 60,
};
