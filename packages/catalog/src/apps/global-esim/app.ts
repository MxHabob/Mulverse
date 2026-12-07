import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "global-esim",
  slug: "global-esim",
  aliases: ["esim", "travel-esim"],
  name: {
    ar: "Global eSIM",
    en: "Global eSIM",
  },
  description: {
    ar: "شرائح إنترنت إلكترونية دولية (eSIM) فورية للسفر والاتصال في عشرات الدول.",
    en: "Instant international travel eSIM data plans working across dozens of countries.",
  },
  categoryId: "security",
  status: "active",
  brand: {
    monogram: "ES",
    background: "#082436",
    foreground: "#0EA5E9",
  },
  searchTerms: [
    "esim",
    "global esim",
    "sim",
    "شريحة الكترونية",
    "انترنت سفر",
    "بيانات",
  ],
  featured: false,
  order: 150,
};
