import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "ea-play",
  slug: "ea-play",
  name: {
    ar: "EA Play",
    en: "EA Play",
  },
  description: {
    ar: "مكتبة ألعاب EA ووصول مبكر ومزايا للاعبين.",
    en: "EA games library, early trials, and player benefits.",
  },
  categoryId: "gaming",
  status: "active",
  brand: {
    monogram: "EP",
    background: "#101828",
    foreground: "#000000",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### EA Play\nمكتبة ألعاب EA ووصول مبكر ومزايا للاعبين.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### EA Play\nEA games library, early trials, and player benefits.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["EA Play", "EA Play", "ea-play"],
  featured: true,
  order: 54,
};
