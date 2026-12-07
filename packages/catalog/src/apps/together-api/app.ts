import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "together-api",
  slug: "together-api",
  aliases: ["together-ai", "together"],
  name: {
    ar: "Together AI API",
    en: "Together AI API",
  },
  description: {
    ar: "أرصدة API لتشغيل أحدث النماذج المفتوحة (Llama وDeepSeek وQwen) بسرعة فائقة.",
    en: "Fast developer API credits for running open-source Llama, DeepSeek, and Qwen models.",
  },
  categoryId: "api",
  status: "active",
  brand: {
    monogram: "TG",
    background: "#0b1a3d",
    foreground: "#0F6FFF",
  },
  searchTerms: [
    "together",
    "together ai",
    "together api",
    "llama api",
    "api",
    "توغيذر api",
  ],
  featured: false,
  order: 106,
};
