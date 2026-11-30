import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "steam",
  slug: "steam",
  name: {
    ar: "ستيم",
    en: "Steam",
  },
  description: {
    ar: "مكتبة ألعاب وألعاب عالمية ومجتمعات اللاعبين.",
    en: "A global PC game library, updates, and player communities.",
  },
  categoryId: "gaming",
  status: "active",
  brand: {
    monogram: "S",
    background: "#101828",
    foreground: "#66C0F4",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### ستيم\nمكتبة ألعاب وألعاب عالمية ومجتمعات اللاعبين.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### Steam\nA global PC game library, updates, and player communities.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["Steam", "ستيم", "steam"],
  featured: true,
  order: 52,
};
