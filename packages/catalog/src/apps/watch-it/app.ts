import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "watch-it",
  slug: "watch-it",
  aliases: ["watchit"],
  name: {
    ar: "WATCH IT",
    en: "WATCH IT",
  },
  description: {
    ar: "مكتبة ضخمة للمسلسلات والأفلام المصرية والعربية الحصرية وأعمال رمضان بدون إعلانات.",
    en: "Extensive Arabic & Egyptian streaming library for exclusive drama, movies, and classics.",
  },
  categoryId: "entertainment",
  status: "active",
  brand: {
    monogram: "WI",
    background: "#2e1208",
    foreground: "#FF5A1F",
  },
  searchTerms: [
    "watch it",
    "watchit",
    "واتش ات",
    "مسلسلات مصرية",
    "مسلسلات عربية",
    "ترفيه",
  ],
  featured: false,
  order: 109,
};
