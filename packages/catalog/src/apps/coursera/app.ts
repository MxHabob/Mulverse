import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "coursera",
  slug: "coursera",
  aliases: ["coursera-plus"],
  name: {
    ar: "Coursera",
    en: "Coursera",
  },
  description: {
    ar: "دورات وشهادات معتمدة من أفضل الجامعات والشركات العالمية.",
    en: "Accredited courses and professional certificates from top global universities.",
  },
  categoryId: "learning",
  status: "active",
  brand: {
    monogram: "CO",
    background: "#071f45",
    foreground: "#0056D2",
  },
  searchTerms: [
    "coursera",
    "coursera plus",
    "courses",
    "certificates",
    "كورسيرا",
    "دورات",
    "شهادات",
    "تعلّم",
  ],
  featured: false,
  order: 96,
};
