import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "speechify",
  slug: "speechify",
  aliases: ["speechify-premium"],
  name: {
    ar: "Speechify",
    en: "Speechify",
  },
  description: {
    ar: "تحويل النصوص والمقالات وملفات PDF إلى صوت طبيعي بالذكاء الاصطناعي للاستماع السريع.",
    en: "AI text-to-speech reader turning PDFs, articles, and books into natural audio.",
  },
  categoryId: "ai",
  status: "active",
  brand: {
    monogram: "SF",
    background: "#0c1b3b",
    foreground: "#2563EB",
  },
  searchTerms: ["speechify", "tts", "سبيتشيفاي", "قراءة صوتية", "ذكاء اصطناعي"],
  featured: false,
  order: 130,
};
