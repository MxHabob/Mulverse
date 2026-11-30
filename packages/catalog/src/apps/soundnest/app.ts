import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "tidal",
  slug: "tidal",
  name: {
    ar: "تايدال",
    en: "Tidal",
  },
  description: {
    ar: "موسيقى عالية الدقة وملفات صوتية أصلية.",
    en: "High-fidelity music and premium artist releases.",
  },
  categoryId: "music",
  status: "active",
  brand: {
    monogram: "T",
    background: "#101828",
    foreground: "#000000",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### تايدال\nموسيقى عالية الدقة وملفات صوتية أصلية.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### Tidal\nHigh-fidelity music and premium artist releases.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["Tidal", "تايدال", "tidal"],
  featured: true,
  order: 34,
};
