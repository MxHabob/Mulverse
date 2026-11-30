import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "malwarebytes",
  slug: "malwarebytes",
  name: {
    ar: "مالويربايتس",
    en: "Malwarebytes",
  },
  description: {
    ar: "حماية من البرمجيات الخبيثة والتهديدات الرقمية.",
    en: "Protection against malware and digital threats.",
  },
  categoryId: "security",
  status: "active",
  brand: {
    monogram: "M",
    background: "#101828",
    foreground: "#00AEEF",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### مالويربايتس\nحماية من البرمجيات الخبيثة والتهديدات الرقمية.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### Malwarebytes\nProtection against malware and digital threats.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["Malwarebytes", "مالويربايتس", "malwarebytes"],
  featured: true,
  order: 64,
};
