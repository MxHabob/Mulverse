import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "starzplay",
  slug: "starzplay",
  aliases: ["starz", "starzplay-arabia"],
  name: {
    ar: "STARZPLAY",
    en: "STARZPLAY",
  },
  description: {
    ar: "أفلام ومسلسلات عالمية حصرية مع بث مباشر للبطولات الرياضية والدوري الإيطالي.",
    en: "Blockbuster movies, exclusive series, and live sports streaming across MENA.",
  },
  categoryId: "entertainment",
  status: "active",
  brand: {
    monogram: "SP",
    background: "#081c20",
    foreground: "#111216",
  },
  searchTerms: [
    "starzplay",
    "starz",
    "ستارز بلاي",
    "رياضة",
    "افلام",
    "مسلسلات",
  ],
  featured: false,
  order: 110,
};
