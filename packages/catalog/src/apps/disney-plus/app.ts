import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "disney-plus",
  slug: "disney-plus",
  name: {
    ar: "Disney+",
    en: "Disney+",
  },
  description: {
    ar: "عالم من القصص والأفلام لكل العائلة.",
    en: "A world of stories and films for the whole family.",
  },
  categoryId: "entertainment",
  status: "coming-soon",
  brand: {
    monogram: "D+",
    background: "#1b2549",
    foreground: "#91b5ff",
  },
  searchTerms: ["ديزني", "disney", "أفلام"],
  order: 3,
};
