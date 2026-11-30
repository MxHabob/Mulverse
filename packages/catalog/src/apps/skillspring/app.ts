import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "skillshare",
  slug: "skillshare",
  name: {
    ar: "سكل شير",
    en: "Skillshare",
  },
  description: {
    ar: "تعلم الإبداع والتصميم والمهارات العملية بالفيديو.",
    en: "Creative, design, and professional video learning.",
  },
  categoryId: "learning",
  status: "active",
  brand: {
    monogram: "S",
    background: "#101828",
    foreground: "#00FF84",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### سكل شير\nتعلم الإبداع والتصميم والمهارات العملية بالفيديو.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### Skillshare\nCreative, design, and professional video learning.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["Skillshare", "سكل شير", "skillshare"],
  featured: true,
  order: 58,
};
