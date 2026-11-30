import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "nintendo",
  slug: "nintendo",
  name: {
    ar: "نينتندو سويتش أونلاين",
    en: "Nintendo Switch Online",
  },
  description: {
    ar: "ألعاب كلاسيكية واتصال متعدد اللاعبين لخدمات Nintendo.",
    en: "Classic games and online play for Nintendo systems.",
  },
  categoryId: "gaming",
  status: "active",
  brand: {
    monogram: "NSO",
    background: "#101828",
    foreground: "#E60012",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### نينتندو سويتش أونلاين\nألعاب كلاسيكية واتصال متعدد اللاعبين لخدمات Nintendo.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### Nintendo Switch Online\nClassic games and online play for Nintendo systems.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["Nintendo Switch Online", "نينتندو سويتش أونلاين", "nintendo"],
  featured: true,
  order: 57,
};
