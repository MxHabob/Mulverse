import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "perplexity",
  slug: "perplexity",
  name: {
    ar: "بيربلكسيتِي",
    en: "Perplexity",
  },
  description: {
    ar: "محرك إجابات ذكي للبحث والتحليل مع مصادر موثوقة.",
    en: "AI answer engine for research and analysis with sources.",
  },
  categoryId: "ai",
  status: "active",
  brand: {
    monogram: "P",
    background: "#101828",
    foreground: "#20B8CD",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### بيربلكسيتِي\nمحرك إجابات ذكي للبحث والتحليل مع مصادر موثوقة.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### Perplexity\nAI answer engine for research and analysis with sources.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["Perplexity", "بيربلكسيتِي", "perplexity"],
  featured: true,
  order: 19,
};
