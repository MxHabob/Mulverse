import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "pixverse",
  slug: "pixverse",
  aliases: ["pixverse-ai"],
  name: {
    ar: "PixVerse",
    en: "PixVerse",
  },
  description: {
    ar: "توليد الفيديوهات بالذكاء الاصطناعي من النصوص والصور بدقة سينمائية سريعة.",
    en: "Fast text-to-video and image-to-video AI generation studio.",
  },
  categoryId: "ai",
  status: "active",
  brand: {
    monogram: "PV",
    background: "#1c1347",
    foreground: "#7C3AED",
  },
  searchTerms: ["pixverse", "pixverse ai", "video ai", "فيديو", "ذكاء اصطناعي"],
  featured: false,
  order: 170,
};
