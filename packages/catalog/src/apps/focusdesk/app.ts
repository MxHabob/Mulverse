import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "trello",
  slug: "trello",
  name: {
    ar: "تريلو",
    en: "Trello",
  },
  description: {
    ar: "لوحات مهام مرئية لتنظيم المشاريع والفرق.",
    en: "Visual boards for organizing projects and teams.",
  },
  categoryId: "productivity",
  status: "active",
  brand: {
    monogram: "T",
    background: "#101828",
    foreground: "#0052CC",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### تريلو\nلوحات مهام مرئية لتنظيم المشاريع والفرق.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### Trello\nVisual boards for organizing projects and teams.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["Trello", "تريلو", "trello"],
  featured: true,
  order: 46,
};
