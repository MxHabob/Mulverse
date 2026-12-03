import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "claude",
  slug: "claude",
  aliases: ["claude-pro"],
  name: {
    "ar": "Claude",
    "en": "Claude"
  },
  description: {
    "ar": "مساعد الذكاء الاصطناعي من Anthropic للتحليل والكتابة والبرمجة الدقيقة.",
    "en": "Anthropic's AI assistant for deep reasoning, writing, and coding."
  },
  categoryId: "ai",
  status: "active",
  brand: {
    "monogram": "CL",
    "background": "#35291f",
    "foreground": "#D97757"
  },
  searchTerms: ["claude","anthropic","كلود","ذكاء اصطناعي"],
  featured: true,
  order: 3,
};
