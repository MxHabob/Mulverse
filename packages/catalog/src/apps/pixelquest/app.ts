import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "minecraft",
  slug: "minecraft",
  name: {
    ar: "ماينكرافت",
    en: "Minecraft",
  },
  description: {
    ar: "بناء واستكشاف عوالم إبداعية بلا حدود.",
    en: "Creative exploration and building in open worlds.",
  },
  categoryId: "gaming",
  status: "active",
  brand: {
    monogram: "M",
    background: "#101828",
    foreground: "#62B47A",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### ماينكرافت\nبناء واستكشاف عوالم إبداعية بلا حدود.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### Minecraft\nCreative exploration and building in open worlds.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["Minecraft", "ماينكرافت", "minecraft"],
  featured: true,
  order: 53,
};
