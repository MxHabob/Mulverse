import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "dashlane",
  slug: "dashlane",
  name: {
    ar: "داشلين",
    en: "Dashlane",
  },
  description: {
    ar: "مدير كلمات مرور وتنبيهات أمنية مع حماية الهوية.",
    en: "Password management and identity security tools.",
  },
  categoryId: "security",
  status: "active",
  brand: {
    monogram: "D",
    background: "#101828",
    foreground: "#0E353D",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### داشلين\nمدير كلمات مرور وتنبيهات أمنية مع حماية الهوية.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### Dashlane\nPassword management and identity security tools.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["Dashlane", "داشلين", "dashlane"],
  featured: true,
  order: 66,
};
