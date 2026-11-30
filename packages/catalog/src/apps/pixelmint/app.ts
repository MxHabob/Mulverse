import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "adobe-photoshop",
  slug: "adobe-photoshop",
  name: {
    ar: "أدوبي فوتوشوب",
    en: "Adobe Photoshop",
  },
  description: {
    ar: "تعديل صور وتصميم بصري بأدوات احترافية.",
    en: "Professional image editing and visual design tools.",
  },
  categoryId: "design",
  status: "active",
  brand: {
    monogram: "AP",
    background: "#101828",
    foreground: "#31A8FF",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### أدوبي فوتوشوب\nتعديل صور وتصميم بصري بأدوات احترافية.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### Adobe Photoshop\nProfessional image editing and visual design tools.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["Adobe Photoshop", "أدوبي فوتوشوب", "adobe-photoshop"],
  featured: true,
  order: 40,
};
