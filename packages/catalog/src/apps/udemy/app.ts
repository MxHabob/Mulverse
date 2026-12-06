import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "udemy",
  slug: "udemy",
  aliases: ["udemy-business", "udemy-personal"],
  name: {
    ar: "Udemy",
    en: "Udemy",
  },
  description: {
    ar: "مكتبة ضخمة من الدورات العملية في البرمجة والتصميم والأعمال.",
    en: "Practical video courses across coding, design, and business skills.",
  },
  categoryId: "learning",
  status: "active",
  brand: {
    monogram: "UD",
    background: "#240e38",
    foreground: "#A435F0",
  },
  searchTerms: ["udemy", "courses", "programming", "يوديمي", "دورات", "تعلّم"],
  featured: false,
  order: 97,
};
