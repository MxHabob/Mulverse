import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "soundcloud",
  slug: "soundcloud",
  name: {
    ar: "ساوند كلاود",
    en: "SoundCloud",
  },
  description: {
    ar: "موسيقى جديدة ومزجات ومواهب مستقلة.",
    en: "New music, mixes, and independent creators.",
  },
  categoryId: "music",
  status: "active",
  brand: {
    monogram: "S",
    background: "#101828",
    foreground: "#FF5500",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### ساوند كلاود\nموسيقى جديدة ومزجات ومواهب مستقلة.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### SoundCloud\nNew music, mixes, and independent creators.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["SoundCloud", "ساوند كلاود", "soundcloud"],
  featured: true,
  order: 37,
};
