import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "hulu",
  slug: "hulu",
  name: {
    ar: "هولو",
    en: "Hulu",
  },
  description: {
    ar: "بث مباشر ومكتبة واسعة من المسلسلات والأفلام.",
    en: "Live TV and a large library of series and movies.",
  },
  categoryId: "entertainment",
  status: "active",
  brand: {
    monogram: "H",
    background: "#101828",
    foreground: "#1CE783",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### هولو\nبث مباشر ومكتبة واسعة من المسلسلات والأفلام.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### Hulu\nLive TV and a large library of series and movies.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["Hulu", "هولو", "hulu"],
  featured: true,
  order: 30,
};
