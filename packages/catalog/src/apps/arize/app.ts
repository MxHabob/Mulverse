import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "arize",
  slug: "arize",
  aliases: ["arize-ai", "arize-pro", "phoenix"],
  name: {
    ar: "Arize AI",
    en: "Arize AI",
  },
  description: {
    ar: "مراقبة وتقييم أداء نماذج الذكاء الاصطناعي وتطبيقات LLM واكتشاف الأخطاء.",
    en: "LLM observability, evaluation, and AI performance monitoring platform.",
  },
  categoryId: "ai",
  status: "active",
  brand: {
    monogram: "AZ",
    background: "#31101d",
    foreground: "#F43F5E",
  },
  searchTerms: [
    "arize",
    "arize pro",
    "arize ai",
    "llm observability",
    "مراقبة النماذج",
    "أرايز",
  ],
  featured: false,
  order: 156,
};
