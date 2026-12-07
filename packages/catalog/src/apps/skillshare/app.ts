import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "skillshare",
  slug: "skillshare",
  aliases: ["skillshare-premium"],
  name: {
    ar: "Skillshare",
    en: "Skillshare",
  },
  description: {
    ar: "دروس إبداعية بالفيديو في التصميم والتصوير وصناعة المحتوى الرقمي.",
    en: "Creative video classes in illustration, design, editing, and freelancing.",
  },
  categoryId: "learning",
  status: "active",
  brand: {
    monogram: "SK",
    background: "#002333",
    foreground: "#002333",
  },
  searchTerms: [
    "skillshare",
    "creative classes",
    "design courses",
    "سكيل شير",
    "دورات إبداعية",
    "تعلّم",
  ],
  featured: false,
  order: 101,
};
