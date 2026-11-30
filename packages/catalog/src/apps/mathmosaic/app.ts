import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "brilliant",
  slug: "brilliant",
  name: {
    ar: "برليانت",
    en: "Brilliant",
  },
  description: {
    ar: "تمارين تفاعلية لتعلم الرياضيات والعلوم البرمجية.",
    en: "Interactive lessons in math, science, and computing.",
  },
  categoryId: "learning",
  status: "active",
  brand: {
    monogram: "B",
    background: "#101828",
    foreground: "#0055FF",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### برليانت\nتمارين تفاعلية لتعلم الرياضيات والعلوم البرمجية.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### Brilliant\nInteractive lessons in math, science, and computing.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["Brilliant", "برليانت", "brilliant"],
  featured: true,
  order: 62,
};
