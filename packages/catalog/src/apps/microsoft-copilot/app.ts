import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "microsoft-copilot",
  slug: "microsoft-copilot",
  aliases: ["copilot-pro", "ms-copilot"],
  name: {
    ar: "Microsoft Copilot",
    en: "Microsoft Copilot",
  },
  description: {
    ar: "مساعد مايكروسوفت الذكي للكتابة والبحث وتعزيز إنتاجية تطبيقات Office.",
    en: "Microsoft's AI companion for writing, research, and Office productivity.",
  },
  categoryId: "ai",
  status: "active",
  brand: {
    monogram: "MC",
    background: "#0e1d34",
    foreground: "#2B7FFF",
  },
  searchTerms: [
    "microsoft copilot",
    "copilot pro",
    "ms copilot",
    "ai",
    "مايكروسوفت كوبايلوت",
    "كوبايلوت",
    "ذكاء اصطناعي",
  ],
  featured: false,
  order: 74,
};
