import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "crunchyroll",
  slug: "crunchyroll",
  name: {
    ar: "كرانشي رول",
    en: "Crunchyroll",
  },
  description: {
    ar: "أحدث حلقات الأنمي والمسلسلات اليابانية.",
    en: "Anime, Japanese series, and episode releases.",
  },
  categoryId: "entertainment",
  status: "active",
  brand: {
    monogram: "C",
    background: "#101828",
    foreground: "#F47521",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### كرانشي رول\nأحدث حلقات الأنمي والمسلسلات اليابانية.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### Crunchyroll\nAnime, Japanese series, and episode releases.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["Crunchyroll", "كرانشي رول", "crunchyroll"],
  featured: true,
  order: 28,
};
