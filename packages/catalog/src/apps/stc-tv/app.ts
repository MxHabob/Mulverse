import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "stc-tv",
  slug: "stc-tv",
  aliases: ["stctv", "jawwy-tv", "stc"],
  name: {
    ar: "stc tv",
    en: "stc tv",
  },
  description: {
    ar: "أشهر منصة خليجية وعربية للأفلام والمسلسلات الحصرية والقنوات المباشرة.",
    en: "Leading Arabic & Gulf streaming platform for movies, series, and live TV channels.",
  },
  categoryId: "entertainment",
  status: "active",
  brand: {
    monogram: "ST",
    background: "#26083b",
    foreground: "#4F008C",
  },
  searchTerms: [
    "stc",
    "stc tv",
    "stctv",
    "jawwy tv",
    "اس تي سي",
    "جاوي تي في",
    "عربي",
    "ترفيه",
  ],
  featured: true,
  order: 107,
};
