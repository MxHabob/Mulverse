import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "edx",
  slug: "edx",
  aliases: ["edx-verified"],
  name: {
    ar: "edX",
    en: "edX",
  },
  description: {
    ar: "برامج تعليمية جامعية وشهادات مهنية معتمدة عبر منصة edX.",
    en: "University-backed courses and professional certificates on edX.",
  },
  categoryId: "learning",
  status: "active",
  brand: {
    monogram: "EX",
    background: "#02262B",
    foreground: "#02262B",
  },
  searchTerms: [
    "edx",
    "courses",
    "university",
    "certificates",
    "إي دي إكس",
    "دورات",
    "تعلّم",
  ],
  featured: false,
  order: 98,
};
