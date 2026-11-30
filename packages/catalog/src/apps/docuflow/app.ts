import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "slack",
  slug: "slack",
  name: {
    ar: "سلاك",
    en: "Slack",
  },
  description: {
    ar: "مراسلة وفِرق عمل وتنظيم المحادثات والمشاريع.",
    en: "Team messaging and organized collaboration for work.",
  },
  categoryId: "productivity",
  status: "active",
  brand: {
    monogram: "S",
    background: "#101828",
    foreground: "#4A154B",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### سلاك\nمراسلة وفِرق عمل وتنظيم المحادثات والمشاريع.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### Slack\nTeam messaging and organized collaboration for work.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["Slack", "سلاك", "slack"],
  featured: true,
  order: 48,
};
