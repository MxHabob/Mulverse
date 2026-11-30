import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "deezer",
  slug: "deezer",
  name: {
    ar: "ديزر",
    en: "Deezer",
  },
  description: {
    ar: "موسيقى شخصية للبث والاستماع دون انقطاع.",
    en: "Personalized music streaming and discovery.",
  },
  categoryId: "music",
  status: "active",
  brand: {
    monogram: "D",
    background: "#101828",
    foreground: "#FF0092",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### ديزر\nموسيقى شخصية للبث والاستماع دون انقطاع.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### Deezer\nPersonalized music streaming and discovery.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["Deezer", "ديزر", "deezer"],
  featured: true,
  order: 39,
};
