import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "pangram",
  slug: "pangram",
  aliases: ["pangram-labs", "pangram-professional"],
  name: {
    ar: "Pangram",
    en: "Pangram",
  },
  description: {
    ar: "أداة متقدمة بدقة عالية لكشف النصوص المولّدة بالذكاء الاصطناعي والتحقق الأكاديمي.",
    en: "High-accuracy AI text detection and writing authenticity verification platform.",
  },
  categoryId: "ai",
  status: "active",
  brand: {
    monogram: "PG",
    background: "#111216",
    foreground: "#111216",
  },
  searchTerms: [
    "pangram",
    "pangram professional",
    "ai detector",
    "كشف الذكاء الاصطناعي",
    "بانغرام",
  ],
  featured: false,
  order: 158,
};
