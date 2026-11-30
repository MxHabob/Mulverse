import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "openai",
  slug: "openai",
  name: {
    ar: "OpenAI",
    en: "OpenAI",
  },
  description: {
    ar: "نماذج ذكاء اصطناعي وأدوات مطورين لتطوير التطبيقات.",
    en: "AI models and developer tools for building intelligent apps.",
  },
  categoryId: "ai",
  status: "active",
  brand: {
    monogram: "O",
    background: "#101828",
    foreground: "#412991",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### OpenAI\nنماذج ذكاء اصطناعي وأدوات مطورين لتطوير التطبيقات.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### OpenAI\nAI models and developer tools for building intelligent apps.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["OpenAI", "OpenAI", "openai"],
  featured: true,
  order: 25,
};
