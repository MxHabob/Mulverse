import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "gemini",
  slug: "gemini",
  name: {
    ar: "جيميناي",
    en: "Google Gemini",
  },
  description: {
    ar: "مساعد جوجل الذكي للكتابة والبحث والأفكار اليومية.",
    en: "Gemini is Google’s AI assistant for writing, research, and everyday ideas.",
  },
  categoryId: "ai",
  status: "active",
  brand: {
    monogram: "GG",
    background: "#101828",
    foreground: "#4285F4",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### جيميناي\nمساعد جوجل الذكي للكتابة والبحث والأفكار اليومية.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### Google Gemini\nGemini is Google’s AI assistant for writing, research, and everyday ideas.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["Google Gemini", "جيميناي", "gemini"],
  featured: true,
  order: 18,
};
