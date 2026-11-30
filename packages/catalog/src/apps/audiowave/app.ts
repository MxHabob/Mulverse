import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "youtube-music",
  slug: "youtube-music",
  name: {
    ar: "يوتيوب ميوزك",
    en: "YouTube Music",
  },
  description: {
    ar: "استماع للموسيقى والبودكاست بأغاني لا نهائية.",
    en: "Music and podcasts with an intelligent library.",
  },
  categoryId: "music",
  status: "active",
  brand: {
    monogram: "YM",
    background: "#101828",
    foreground: "#FF0033",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### يوتيوب ميوزك\nاستماع للموسيقى والبودكاست بأغاني لا نهائية.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### YouTube Music\nMusic and podcasts with an intelligent library.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["YouTube Music", "يوتيوب ميوزك", "youtube-music"],
  featured: true,
  order: 36,
};
