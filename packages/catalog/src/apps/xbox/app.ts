import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "xbox",
  slug: "xbox",
  aliases: ["xbox-game-pass", "game-pass"],
  name: {
    ar: "Xbox",
    en: "Xbox",
  },
  description: {
    ar: "اشتراكات Xbox Game Pass ومكتبة ألعاب متجددة للحاسوب والمنصة.",
    en: "Xbox Game Pass subscriptions and rotating game library for PC and console.",
  },
  categoryId: "gaming",
  status: "active",
  brand: {
    monogram: "XB",
    background: "#0a290a",
    foreground: "#107C10",
  },
  searchTerms: [
    "xbox",
    "xbox game pass",
    "game pass",
    "gaming",
    "إكس بوكس",
    "جيم باس",
    "ألعاب",
  ],
  featured: false,
  order: 80,
};
