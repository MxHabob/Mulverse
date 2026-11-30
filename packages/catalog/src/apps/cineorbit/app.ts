import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "prime-video",
  slug: "prime-video",
  name: {
    ar: "برايم فيديو",
    en: "Prime Video",
  },
  description: {
    ar: "أفلام ومسلسلات ومحتوى حصري للبث المباشر.",
    en: "Movies, shows, and exclusive originals for streaming.",
  },
  categoryId: "entertainment",
  status: "active",
  brand: {
    monogram: "PV",
    background: "#101828",
    foreground: "#1399FF",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### برايم فيديو\nأفلام ومسلسلات ومحتوى حصري للبث المباشر.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### Prime Video\nMovies, shows, and exclusive originals for streaming.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["Prime Video", "برايم فيديو", "prime-video"],
  featured: true,
  order: 27,
};
