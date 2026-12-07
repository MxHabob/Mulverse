import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "poe",
  slug: "poe",
  aliases: ["poe-ai"],
  name: {
    ar: "Poe",
    en: "Poe",
  },
  description: {
    ar: "تطبيق واحد يجمع GPT وClaude وGemini وLlama وأشهر نماذج الذكاء الاصطناعي.",
    en: "Unified subscription accessing GPT, Claude, Gemini, and leading AI models in one app.",
  },
  categoryId: "ai",
  status: "active",
  brand: {
    monogram: "PO",
    background: "#18183b",
    foreground: "#5D5CDE",
  },
  searchTerms: ["poe", "poe ai", "بو", "ذكاء اصطناعي"],
  featured: false,
  order: 134,
};
