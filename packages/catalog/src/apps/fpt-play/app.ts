import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "fpt-play",
  slug: "fpt-play",
  aliases: ["fpt"],
  name: {
    ar: "FPT Play",
    en: "FPT Play",
  },
  description: {
    ar: "منصة بث تلفزيوني ورياضي وترفيهي للمحتوى المباشر والأفلام بدقة عالية.",
    en: "Live TV channels, sports, and on-demand streaming platform.",
  },
  categoryId: "entertainment",
  status: "active",
  brand: {
    monogram: "FP",
    background: "#331907",
    foreground: "#FF6B00",
  },
  searchTerms: ["fpt play", "fpt", "tv", "streaming", "بث مباشر"],
  featured: false,
  order: 164,
};
