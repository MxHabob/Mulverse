import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "wordwall",
  slug: "wordwall",
  aliases: ["wordwall-pro"],
  name: {
    ar: "Wordwall",
    en: "Wordwall",
  },
  description: {
    ar: "إنشاء أنشطة وألعاب تعليمية تفاعلية مخصصة للمعلمين والطلاب.",
    en: "Custom interactive classroom activities and printable learning games.",
  },
  categoryId: "learning",
  status: "active",
  brand: {
    monogram: "WW",
    background: "#072c40",
    foreground: "#29B6F6",
  },
  searchTerms: [
    "wordwall",
    "classroom",
    "games",
    "teachers",
    "وورد وول",
    "أنشطة تعليمية",
    "تعلّم",
  ],
  featured: false,
  order: 100,
};
