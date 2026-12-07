import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "jetbrains",
  slug: "jetbrains",
  aliases: ["jetbrains-all-products", "intellij"],
  name: {
    ar: "JetBrains",
    en: "JetBrains",
  },
  description: {
    ar: "بيئات تطوير احترافية متكاملة لجميع لغات البرمجة الحديثة.",
    en: "Professional IDE suite for modern software engineering workflows.",
  },
  categoryId: "productivity",
  status: "active",
  brand: {
    monogram: "JB",
    background: "#1c1026",
    foreground: "#FF318C",
  },
  searchTerms: [
    "jetbrains",
    "intellij",
    "pycharm",
    "webstorm",
    "phpstorm",
    "ide",
    "جيت برينز",
    "برمجة",
  ],
  featured: false,
  order: 88,
};
