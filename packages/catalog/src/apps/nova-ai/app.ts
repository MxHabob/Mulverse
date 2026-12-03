import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "gemini",
  slug: "gemini",
  aliases: ["google-gemini"],
  name: {
    "ar": "Gemini",
    "en": "Gemini"
  },
  description: {
    "ar": "منصة الذكاء الاصطناعي من Google للبحث والإنتاجية والوسائط المتعددة.",
    "en": "Google's multimodal AI suite for research, writing, and productivity."
  },
  categoryId: "ai",
  status: "active",
  brand: {
    "monogram": "GM",
    "background": "#14243e",
    "foreground": "#4285F4"
  },
  searchTerms: ["gemini","google gemini","google ai","جيميني","جوجل"],
  featured: true,
  order: 4,
};
