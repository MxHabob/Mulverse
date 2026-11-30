import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "peacock",
  slug: "peacock",
  name: {
    ar: "بيكوك",
    en: "Peacock",
  },
  description: {
    ar: "مسلسلات وأفلام وبث مباشر من Peacock.",
    en: "Shows, movies, sports, and live content from Peacock.",
  },
  categoryId: "entertainment",
  status: "active",
  brand: {
    monogram: "P",
    background: "#101828",
    foreground: "#000000",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### بيكوك\nمسلسلات وأفلام وبث مباشر من Peacock.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### Peacock\nShows, movies, sports, and live content from Peacock.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["Peacock", "بيكوك", "peacock"],
  featured: true,
  order: 26,
};
