import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "apple-music",
  slug: "apple-music",
  aliases: ["applemusic"],
  name: {
    ar: "Apple Music",
    en: "Apple Music",
  },
  description: {
    ar: "ملايين الأغاني وقوائم التشغيل بدون إعلانات وبجودة صوت فائقة.",
    en: "Ad-free lossless and spatial audio streaming across millions of tracks.",
  },
  categoryId: "music",
  status: "active",
  brand: {
    monogram: "AM",
    background: "#360a14",
    foreground: "#FA243C",
  },
  searchTerms: [
    "apple music",
    "music",
    "streaming",
    "lossless",
    "آبل ميوزك",
    "ابل ميوزك",
    "موسيقى",
  ],
  featured: false,
  order: 81,
};
