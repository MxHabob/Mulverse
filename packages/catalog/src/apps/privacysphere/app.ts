import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "proton-mail",
  slug: "proton-mail",
  name: {
    ar: "بروتون ميل",
    en: "Proton Mail",
  },
  description: {
    ar: "بريد إلكتروني مشفر وخصوصية رقمية عالية.",
    en: "Encrypted email and private digital communication.",
  },
  categoryId: "security",
  status: "active",
  brand: {
    monogram: "PM",
    background: "#101828",
    foreground: "#6D4AFF",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### بروتون ميل\nبريد إلكتروني مشفر وخصوصية رقمية عالية.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### Proton Mail\nEncrypted email and private digital communication.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["Proton Mail", "بروتون ميل", "proton-mail"],
  featured: true,
  order: 67,
};
