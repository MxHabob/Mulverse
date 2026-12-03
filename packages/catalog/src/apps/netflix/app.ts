import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "netflix",
  slug: "netflix",
  name: {
    "ar": "Netflix",
    "en": "Netflix"
  },
  description: {
    "ar": "أفلام ومسلسلات وعروض أصلية بجودة عالية على جميع أجهزتك.",
    "en": "Movies, series, and originals in high definition across your devices."
  },
  categoryId: "entertainment",
  status: "active",
  brand: {
    "monogram": "NF",
    "background": "#351012",
    "foreground": "#E50914"
  },
  searchTerms: ["netflix","نتفلكس","افلام","مسلسلات"],
  featured: true,
  order: 14,
};
