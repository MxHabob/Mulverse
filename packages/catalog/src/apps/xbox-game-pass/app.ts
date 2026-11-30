import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "xbox-game-pass",
  slug: "xbox-game-pass",
  name: {
    ar: "Xbox Game Pass",
    en: "Xbox Game Pass",
  },
  description: {
    ar: "مجموعة ألعاب تتجدد لتكتشف المزيد.",
    en: "A rotating collection of games to discover.",
  },
  categoryId: "gaming",
  status: "coming-soon",
  brand: {
    monogram: "X",
    background: "#1e3525",
    foreground: "#a9ef8b",
  },
  searchTerms: ["اكس بوكس", "إكس بوكس", "xbox", "ألعاب"],
  order: 1,
};
