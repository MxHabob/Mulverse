import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "udemy",
  slug: "udemy",
  name: {
    ar: "يوّدمي",
    en: "Udemy",
  },
  description: {
    ar: "دورات تقنية ومهنية بمدربين وخيارات متعددة.",
    en: "Professional and technical courses across many topics.",
  },
  categoryId: "learning",
  status: "active",
  brand: {
    monogram: "U",
    background: "#101828",
    foreground: "#A435F0",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### يوّدمي\nدورات تقنية ومهنية بمدربين وخيارات متعددة.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### Udemy\nProfessional and technical courses across many topics.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["Udemy", "يوّدمي", "udemy"],
  featured: true,
  order: 63,
};
