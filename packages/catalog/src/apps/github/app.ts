import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "github",
  slug: "github",
  aliases: ["github-pro", "github-copilot"],
  name: {
    ar: "GitHub",
    en: "GitHub",
  },
  description: {
    ar: "اشتراكات GitHub Pro وGitHub Copilot للمطورين ومستودعات الكود والبرمجة بالذكاء الاصطناعي.",
    en: "GitHub Pro and GitHub Copilot subscriptions for developers, repos, and AI coding.",
  },
  categoryId: "productivity",
  status: "active",
  brand: {
    monogram: "GH",
    background: "#12151a",
    foreground: "#111216",
  },
  searchTerms: [
    "github",
    "github pro",
    "github copilot",
    "جيت هب",
    "جيتهاب",
    "برمجة",
    "مطورين",
  ],
  featured: true,
  order: 116,
};
