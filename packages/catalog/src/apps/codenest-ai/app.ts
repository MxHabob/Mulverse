import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "github-copilot",
  slug: "github-copilot",
  name: {
    ar: "GitHub Copilot",
    en: "GitHub Copilot",
  },
  description: {
    ar: "مساعد برمجي للترميز والتطوير داخل المحرر.",
    en: "AI coding companion for development inside your editor.",
  },
  categoryId: "ai",
  status: "active",
  brand: {
    monogram: "GC",
    background: "#101828",
    foreground: "#24292F",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### GitHub Copilot\nمساعد برمجي للترميز والتطوير داخل المحرر.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### GitHub Copilot\nAI coding companion for development inside your editor.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["GitHub Copilot", "GitHub Copilot", "github-copilot"],
  featured: true,
  order: 23,
};
