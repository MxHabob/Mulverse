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
  status: "active",
  brand: {
    monogram: "S",
    background: "#17382b",
    foreground: "#7ef0b4",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### Spotify Premium\nموسيقى وبودكاستك المفضلان دون إعلانات.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### Spotify Premium\nYour favorite music and podcasts, ad-free.\n\nFictional demo listing with sample data for storefront testing.",
    },
  },
  attributes: [
    {
      id: "category",
      label: {
        ar: "الفئة",
        en: "Category",
      },
      value: {
        ar: "الموسيقى",
        en: "Music",
      },
    },
    {
      id: "market",
      label: {
        ar: "السوق",
        en: "Market",
      },
      value: {
        ar: "السعودية",
        en: "Saudi Arabia",
      },
    },
    {
      id: "data-mode",
      label: {
        ar: "نوع البيانات",
        en: "Data mode",
      },
      value: {
        ar: "تجريبية",
        en: "Demo",
      },
    },
  ],
  searchTerms: ["سبوتيفاي", "spotify", "موسيقى"],
  featured: true,
  order: 3,
};
