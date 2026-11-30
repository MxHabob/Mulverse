import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "chatgpt-plus",
  slug: "chatgpt-plus",
  name: {
    ar: "ChatGPT Plus",
    en: "ChatGPT Plus",
  },
  description: {
    ar: "مساعد ذكي للكتابة والتعلّم والعمل.",
    en: "An AI assistant for writing, learning, and work.",
  },
  categoryId: "ai",
  status: "coming-soon",
  brand: {
    monogram: "AI",
    background: "#132c26",
    foreground: "#a4f5d6",
  },
  searchTerms: ["chatgpt", "openai", "شات جي بي تي", "ذكاء اصطناعي"],
  featured: true,
  order: 1,
};
