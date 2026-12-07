import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "linear",
  slug: "linear",
  aliases: ["linear-app"],
  name: {
    ar: "Linear",
    en: "Linear",
  },
  description: {
    ar: "إدارة المهام والمشاريع البرمجية بسرعة وتنظيم عالٍ للفرق التقنية.",
    en: "Streamlined issue tracking and sprint planning for product teams.",
  },
  categoryId: "productivity",
  status: "active",
  brand: {
    monogram: "LN",
    background: "#151936",
    foreground: "#5E6AD2",
  },
  searchTerms: [
    "linear",
    "issue tracker",
    "project management",
    "agile",
    "لينيار",
    "إدارة مشاريع",
  ],
  featured: false,
  order: 89,
};
