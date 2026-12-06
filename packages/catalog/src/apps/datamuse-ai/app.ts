import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "api-gpt",
  slug: "api-gpt",
  aliases: ["codex-astra-api", "openai-api"],
  name: {
    ar: "API GPT",
    en: "API GPT",
  },
  description: {
    ar: "أرصدة ومفاتيح API لنماذج GPT وCodex بفئات متدرجة للمطورين.",
    en: "Tiered GPT & Codex API credit balances and developer keys.",
  },
  categoryId: "api",
  status: "active",
  brand: {
    monogram: "AG",
    background: "#0d1f29",
    foreground: "#2eb8d6",
  },
  searchTerms: [
    "api gpt",
    "gpt api",
    "codex",
    "codex astra",
    "openai api",
    "api",
    "رصيد api",
    "مفاتيح api",
  ],
  featured: true,
  order: 2,
};
