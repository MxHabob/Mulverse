import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "bitwarden",
  slug: "bitwarden",
  name: {
    ar: "بتواردن",
    en: "Bitwarden",
  },
  description: {
    ar: "مدير كلمات مرور مفتوح المصدر ومزامنة آمنة.",
    en: "Open-source password manager with secure syncing.",
  },
  categoryId: "security",
  status: "active",
  brand: {
    monogram: "B",
    background: "#101828",
    foreground: "#175DDC",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### بتواردن\nمدير كلمات مرور مفتوح المصدر ومزامنة آمنة.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### Bitwarden\nOpen-source password manager with secure syncing.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["Bitwarden", "بتواردن", "bitwarden"],
  featured: true,
  order: 70,
};
