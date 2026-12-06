import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "microsoft-365",
  slug: "microsoft-365",
  aliases: ["microsoft-office"],
  name: {
    ar: "Microsoft Office",
    en: "Microsoft Office",
  },
  description: {
    ar: "تطبيقات Word وExcel وPowerPoint وتخزين سحابي للعمل والدراسة.",
    en: "Microsoft 365 & Office apps with cloud storage for work and study.",
  },
  categoryId: "productivity",
  status: "active",
  brand: {
    monogram: "M3",
    background: "#162447",
    foreground: "#0078D4",
  },
  searchTerms: [
    "microsoft",
    "microsoft 365",
    "microsoft office",
    "office",
    "أوفيس",
    "مايكروسوفت",
  ],
  featured: true,
  order: 20,
};
