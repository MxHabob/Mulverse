import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "playstation",
  slug: "playstation",
  aliases: ["psn", "ps-plus", "playstation-plus"],
  name: {
    ar: "PlayStation Plus",
    en: "PlayStation Plus",
  },
  description: {
    ar: "اشتراكات PlayStation Plus وبطاقات شحن متجر بلايستيشن.",
    en: "PlayStation Plus memberships and PSN store gift cards.",
  },
  categoryId: "gaming",
  status: "active",
  brand: {
    monogram: "PS",
    background: "#081c3d",
    foreground: "#0070D1",
  },
  searchTerms: ["playstation", "psn", "ps plus", "بلايستيشن", "سوني", "ألعاب"],
  featured: true,
  order: 137,
};
