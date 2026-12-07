import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "tod",
  slug: "tod",
  aliases: ["tod-tv", "bein-tod", "bein"],
  name: {
    ar: "TOD (beIN)",
    en: "TOD (beIN)",
  },
  description: {
    ar: "المنصة الرسمية لبث دوري أبطال أوروبا والدوريات العالمية والأفلام بدقة عالية.",
    en: "Official beIN streaming platform for UEFA Champions League, football leagues, and movies.",
  },
  categoryId: "entertainment",
  status: "active",
  brand: {
    monogram: "TD",
    background: "#1f0e40",
    foreground: "#7B3FE4",
  },
  searchTerms: [
    "tod",
    "tod tv",
    "bein",
    "bein sports",
    "تود",
    "بي ان سبورت",
    "مباريات",
    "كورة",
  ],
  featured: true,
  order: 111,
};
