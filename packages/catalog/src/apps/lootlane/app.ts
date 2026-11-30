import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "playstation",
  slug: "playstation",
  name: {
    ar: "بلايستيشن",
    en: "PlayStation",
  },
  description: {
    ar: "ألعاب ومحتوى حصري وخدمات اللعب عبر الإنترنت.",
    en: "Console games, exclusive content, and online play.",
  },
  categoryId: "gaming",
  status: "active",
  brand: {
    monogram: "P",
    background: "#101828",
    foreground: "#003791",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### بلايستيشن\nألعاب ومحتوى حصري وخدمات اللعب عبر الإنترنت.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### PlayStation\nConsole games, exclusive content, and online play.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["PlayStation", "بلايستيشن", "playstation"],
  featured: true,
  order: 55,
};
