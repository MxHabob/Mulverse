import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "granola",
  slug: "granola",
  aliases: ["granola-ai"],
  name: {
    ar: "Granola",
    en: "Granola",
  },
  description: {
    ar: "تدوين وتلخيص ذكي للاجتماعات تلقائيًا دون إدخال بوتات إلى المكالمات.",
    en: "Bot-free AI notepad that transcribes, enhances, and summarizes meetings.",
  },
  categoryId: "ai",
  status: "active",
  brand: {
    monogram: "GR",
    background: "#1e1e1e",
    foreground: "#111216",
  },
  searchTerms: [
    "granola",
    "granola ai",
    "meeting notes",
    "notepad",
    "جرانولا",
    "تلخيص اجتماعات",
    "ذكاء اصطناعي",
  ],
  featured: false,
  order: 75,
};
