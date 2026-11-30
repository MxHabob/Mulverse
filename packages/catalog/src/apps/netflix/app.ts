import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "netflix",
  slug: "netflix",
  name: {
    ar: "Netflix",
    en: "Netflix",
  },
  description: {
    ar: "أفلام ومسلسلات تناسب كل وقت.",
    en: "Films and series for every occasion.",
  },
  categoryId: "entertainment",
  status: "coming-soon",
  brand: {
    monogram: "N",
    background: "#35171b",
    foreground: "#ff6a74",
  },
  searchTerms: ["نتفلكس", "نتفليكس", "أفلام", "مسلسلات"],
  featured: true,
  order: 1,
};
