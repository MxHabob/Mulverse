import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "storytel",
  slug: "storytel",
  aliases: ["storytel-unlimited"],
  name: {
    ar: "Storytel",
    en: "Storytel",
  },
  description: {
    ar: "مئات الآلاف من الكتب الصوتية والإلكترونية بالعربية والإنجليزية للاستماع في أي وقت.",
    en: "Unlimited Arabic and English audiobooks and ebooks for listening anywhere.",
  },
  categoryId: "learning",
  status: "active",
  brand: {
    monogram: "SR",
    background: "#331205",
    foreground: "#FF5500",
  },
  searchTerms: ["storytel", "ستوري تل", "كتب صوتية", "بودكاست", "تعلّم"],
  featured: false,
  order: 115,
};
