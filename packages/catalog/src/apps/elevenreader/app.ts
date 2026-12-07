import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "elevenreader",
  slug: "elevenreader",
  aliases: ["eleven-reader"],
  name: {
    ar: "ElevenReader",
    en: "ElevenReader",
  },
  description: {
    ar: "تحويل الكتب والمقالات وملفات PDF إلى صوت طبيعي فائق الواقعية.",
    en: "AI audio reader turning articles, PDFs, and books into natural voice.",
  },
  categoryId: "ai",
  status: "active",
  brand: {
    monogram: "ER",
    background: "#111216",
    foreground: "#111216",
  },
  searchTerms: [
    "elevenreader",
    "eleven reader",
    "elevenlabs reader",
    "tts",
    "audiobook",
    "إليفن ريدر",
    "قراءة صوتية",
    "ذكاء اصطناعي",
  ],
  featured: false,
  order: 73,
};
