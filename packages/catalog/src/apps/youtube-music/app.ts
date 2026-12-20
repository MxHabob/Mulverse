import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "youtube-music",
  slug: "youtube-music",
  aliases: ["yt-music"],
  name: {
    ar: "YouTube Music",
    en: "YouTube Music",
  },
  description: {
    ar: "بث موسيقي متواصل وقوائم تشغيل ذكية بدون إعلانات مع تشغيل في الخلفية.",
    en: "Ad-free music streaming, smart mixes, background play, and offline downloads.",
  },
  categoryId: "music",
  status: "active",
  brand: {
    monogram: "YM",
    background: "#2d0c0c",
    foreground: "#FF0000",
  },
  searchTerms: ["youtube music", "yt music", "music", "يوتيوب ميوزك", "موسيقى"],
  featured: false,
  order: 151,
};
