import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "max-hbo",
  slug: "max-hbo",
  aliases: ["hbo", "hbo-max", "max"],
  name: {
    ar: "Max (HBO)",
    en: "Max (HBO)",
  },
  description: {
    ar: "أضخم إنتاجات HBO وWarner Bros وDC وأشهر المسلسلات والأفلام العالمية.",
    en: "HBO Originals, Warner Bros. films, and DC series streaming platform.",
  },
  categoryId: "entertainment",
  status: "active",
  brand: {
    monogram: "MX",
    background: "#12151c",
    foreground: "#111216",
  },
  searchTerms: [
    "max",
    "hbo",
    "hbo max",
    "ماكس",
    "اتش بي او",
    "مسلسلات",
    "افلام",
  ],
  featured: false,
  order: 142,
};
