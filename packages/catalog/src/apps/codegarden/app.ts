import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "duolingo",
  slug: "duolingo",
  name: {
    ar: "دولينجو",
    en: "Duolingo",
  },
  description: {
    ar: "تعلم لغات بتمارين قصيرة وتجربة مشجعة.",
    en: "Language learning with short, engaging lessons.",
  },
  categoryId: "learning",
  status: "active",
  brand: {
    monogram: "D",
    background: "#101828",
    foreground: "#58CC02",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### دولينجو\nتعلم لغات بتمارين قصيرة وتجربة مشجعة.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### Duolingo\nLanguage learning with short, engaging lessons.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["Duolingo", "دولينجو", "duolingo"],
  featured: true,
  order: 61,
};
