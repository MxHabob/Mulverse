import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "apple-music",
  slug: "apple-music",
  name: {
    ar: "Apple Music",
    en: "Apple Music",
  },
  description: {
    ar: "موسيقى وبودكاست بدقة وجودة عالية.",
    en: "Music and podcasts in a curated, high-quality library.",
  },
  categoryId: "music",
  status: "active",
  brand: {
    monogram: "AM",
    background: "#101828",
    foreground: "#FA2D48",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### Apple Music\nموسيقى وبودكاست بدقة وجودة عالية.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### Apple Music\nMusic and podcasts in a curated, high-quality library.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["Apple Music", "Apple Music", "apple-music"],
  featured: true,
  order: 33,
};
