import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "paramount-plus",
  slug: "paramount-plus",
  name: {
    ar: "باراماونت بلس",
    en: "Paramount+",
  },
  description: {
    ar: "أفلام ومسلسلات من عوالم ترفيهية عالمية.",
    en: "Movies and shows from leading global entertainment worlds.",
  },
  categoryId: "entertainment",
  status: "active",
  brand: {
    monogram: "P",
    background: "#101828",
    foreground: "#0064FF",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### باراماونت بلس\nأفلام ومسلسلات من عوالم ترفيهية عالمية.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### Paramount+\nMovies and shows from leading global entertainment worlds.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["Paramount+", "باراماونت بلس", "paramount-plus"],
  featured: true,
  order: 31,
};
