import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "bandcamp",
  slug: "bandcamp",
  name: {
    ar: "باندكامب",
    en: "Bandcamp",
  },
  description: {
    ar: "اكتشاف موسيقى مستقلة ودعم الفنانين مباشرة.",
    en: "Discover independent music and support artists directly.",
  },
  categoryId: "music",
  status: "active",
  brand: {
    monogram: "B",
    background: "#101828",
    foreground: "#1DA0C3",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### باندكامب\nاكتشاف موسيقى مستقلة ودعم الفنانين مباشرة.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### Bandcamp\nDiscover independent music and support artists directly.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["Bandcamp", "باندكامب", "bandcamp"],
  featured: true,
  order: 35,
};
