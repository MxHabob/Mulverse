import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "blender",
  slug: "blender",
  name: {
    ar: "بلندر",
    en: "Blender",
  },
  description: {
    ar: "تحريك وتصميم ثلاثي الأبعاد وإنتاج بصري مفتوح المصدر.",
    en: "Open-source 3D modeling, animation, and rendering.",
  },
  categoryId: "design",
  status: "active",
  brand: {
    monogram: "B",
    background: "#101828",
    foreground: "#F5792A",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### بلندر\nتحريك وتصميم ثلاثي الأبعاد وإنتاج بصري مفتوح المصدر.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### Blender\nOpen-source 3D modeling, animation, and rendering.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["Blender", "بلندر", "blender"],
  featured: true,
  order: 43,
};
