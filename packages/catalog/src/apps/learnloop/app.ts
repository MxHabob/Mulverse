import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "khan-academy",
  slug: "khan-academy",
  name: {
    ar: "أكاديمية خان",
    en: "Khan Academy",
  },
  description: {
    ar: "دروس مجانية في العلوم والرياضيات والمهارات.",
    en: "Free lessons across science, math, and life skills.",
  },
  categoryId: "learning",
  status: "active",
  brand: {
    monogram: "KA",
    background: "#101828",
    foreground: "#14BF96",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### أكاديمية خان\nدروس مجانية في العلوم والرياضيات والمهارات.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### Khan Academy\nFree lessons across science, math, and life skills.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["Khan Academy", "أكاديمية خان", "khan-academy"],
  featured: true,
  order: 59,
};
