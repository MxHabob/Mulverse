import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "yango-play",
  slug: "yango-play",
  aliases: ["yango"],
  name: {
    ar: "Yango Play",
    en: "Yango Play",
  },
  description: {
    ar: "تطبيق ترفيهي عربي شامل يجمع الأفلام والمسلسلات والموسيقى والألعاب في اشتراك واحد.",
    en: "All-in-one regional entertainment super-app combining movies, music, and mini-games.",
  },
  categoryId: "entertainment",
  status: "active",
  brand: {
    monogram: "YP",
    background: "#2d0b14",
    foreground: "#FF2E51",
  },
  searchTerms: [
    "yango",
    "yango play",
    "يانغو بلاي",
    "ترفيه عربي",
    "افلام",
    "موسيقى",
  ],
  featured: false,
  order: 113,
};
