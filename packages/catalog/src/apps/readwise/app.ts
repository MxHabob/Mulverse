import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "readwise",
  slug: "readwise",
  aliases: ["readwise-reader"],
  name: {
    ar: "Readwise",
    en: "Readwise",
  },
  description: {
    ar: "حفظ ومزامنة ومراجعة أبرز الاقتباسات والمقالات والملخصات القرائية.",
    en: "Capture, sync, and review highlights from books, articles, and newsletters.",
  },
  categoryId: "productivity",
  status: "active",
  brand: {
    monogram: "RW",
    background: "#111216",
    foreground: "#111216",
  },
  searchTerms: [
    "readwise",
    "readwise reader",
    "highlights",
    "reading",
    "ريدوايز",
    "اقتباسات",
    "قراءة",
  ],
  featured: false,
  order: 91,
};
