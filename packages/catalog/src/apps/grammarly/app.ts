import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "grammarly",
  slug: "grammarly",
  aliases: ["grammarly-premium", "grammarly-pro"],
  name: {
    ar: "Grammarly",
    en: "Grammarly",
  },
  description: {
    ar: "تدقيق لغوي ونحوي وتحسين أسلوب الكتابة الإنجليزية بالذكاء الاصطناعي.",
    en: "AI writing assistant for grammar, clarity, tone, and style refinement.",
  },
  categoryId: "productivity",
  status: "active",
  brand: {
    monogram: "GM",
    background: "#082d25",
    foreground: "#15C39A",
  },
  searchTerms: [
    "grammarly",
    "grammar",
    "writing assistant",
    "جرامرلي",
    "تدقيق لغوي",
    "كتابة",
  ],
  featured: false,
  order: 87,
};
