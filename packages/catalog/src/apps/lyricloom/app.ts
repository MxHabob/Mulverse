import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "amazon-music",
  slug: "amazon-music",
  name: {
    ar: "أمازون ميوزك",
    en: "Amazon Music",
  },
  description: {
    ar: "موسيقى وبودكاست من مكتبة عالمية واسعة.",
    en: "Global music and podcast streaming with rich catalogs.",
  },
  categoryId: "music",
  status: "active",
  brand: {
    monogram: "AM",
    background: "#101828",
    foreground: "#25D1DA",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### أمازون ميوزك\nموسيقى وبودكاست من مكتبة عالمية واسعة.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### Amazon Music\nGlobal music and podcast streaming with rich catalogs.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["Amazon Music", "أمازون ميوزك", "amazon-music"],
  featured: true,
  order: 38,
};
