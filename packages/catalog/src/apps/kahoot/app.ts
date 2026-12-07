import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "kahoot",
  slug: "kahoot",
  aliases: ["kahoot-plus"],
  name: {
    ar: "Kahoot!",
    en: "Kahoot!",
  },
  description: {
    ar: "اختبارات وعروض تعليمية تفاعلية للمدارس والجامعات وفرق التدريب.",
    en: "Interactive quizzes and gamified learning sessions for classes and teams.",
  },
  categoryId: "learning",
  status: "active",
  brand: {
    monogram: "KH",
    background: "#1d093b",
    foreground: "#46178F",
  },
  searchTerms: [
    "kahoot",
    "quiz",
    "classroom",
    "education",
    "كاهوت",
    "اختبارات",
    "تعلّم",
  ],
  featured: false,
  order: 99,
};
