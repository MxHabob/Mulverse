import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "spotify",
  slug: "spotify",
  name: {
    ar: "Spotify Premium",
    en: "Spotify Premium",
  },
  description: {
    ar: "موسيقى وبودكاستك المفضلان دون إعلانات.",
    en: "Your favorite music and podcasts, ad-free.",
  },
  categoryId: "music",
  status: "coming-soon",
  brand: {
    monogram: "S",
    background: "#17382b",
    foreground: "#7ef0b4",
  },
  searchTerms: ["سبوتيفاي", "spotify", "موسيقى"],
  featured: true,
  order: 1,
};
