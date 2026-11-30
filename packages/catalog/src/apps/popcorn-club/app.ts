import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "apple-tv",
  slug: "apple-tv",
  name: {
    ar: "Apple TV",
    en: "Apple TV",
  },
  description: {
    ar: "أفلام ومسلسلات أصلية ومحتوى سينمائي مميز.",
    en: "Original films and series with premium cinematic content.",
  },
  categoryId: "entertainment",
  status: "active",
  brand: {
    monogram: "AT",
    background: "#101828",
    foreground: "#000000",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### Apple TV\nأفلام ومسلسلات أصلية ومحتوى سينمائي مميز.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### Apple TV\nOriginal films and series with premium cinematic content.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["Apple TV", "Apple TV", "apple-tv"],
  featured: true,
  order: 32,
};
