import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "codex-api",
  slug: "codex-api",
  aliases: ["codex", "openai-codex", "zapi-codex"],
  name: {
    ar: "Codex API",
    en: "Codex API",
  },
  description: {
    ar: "أرصدة ومفاتيح Codex API المخصصة للبرمجة الآلية ووكلاء الكود بباقات توكنز عالية السعة.",
    en: "Dedicated Codex API keys and high-capacity token packs for AI coding agents.",
  },
  categoryId: "api",
  status: "active",
  brand: {
    monogram: "CX",
    background: "#12151c",
    foreground: "#111216",
  },
  searchTerms: [
    "codex",
    "codex api",
    "zapi codex",
    "astra codex",
    "openai codex",
    "api",
    "كودكس",
    "مفاتيح api",
  ],
  featured: true,
  order: 103,
};
