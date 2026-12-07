import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "midjourney",
  slug: "midjourney",
  aliases: ["midjourney-pro"],
  name: {
    ar: "Midjourney",
    en: "Midjourney",
  },
  description: {
    ar: "أشهر منصة عالمية لتوليد الصور الفنية والإعلانية الفائقة بالذكاء الاصطناعي.",
    en: "World-leading AI art and photorealistic image generation platform.",
  },
  categoryId: "ai",
  status: "active",
  brand: {
    monogram: "MJ",
    background: "#12151c",
    foreground: "#111216",
  },
  searchTerms: ["midjourney", "ميدجورني", "توليد صور", "ذكاء اصطناعي", "تصميم"],
  featured: true,
  order: 132,
};
