import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "youtube",
  slug: "youtube",
  aliases: ["youtube-premium","youtube-music","youtube-kids"],
  name: {
    "ar": "YouTube",
    "en": "YouTube"
  },
  description: {
    "ar": "مشاهدة بلا إعلانات وتشغيل في الخلفية مع YouTube Music.",
    "en": "Ad-free video streaming, background play, and YouTube Music included."
  },
  categoryId: "entertainment",
  status: "active",
  brand: {
    "monogram": "YT",
    "background": "#3a1212",
    "foreground": "#FF0000"
  },
  searchTerms: ["youtube","youtube premium","يوتيوب","بريميوم"],
  featured: true,
  order: 12,
};
