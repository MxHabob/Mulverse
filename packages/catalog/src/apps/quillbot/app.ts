import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "quillbot",
  slug: "quillbot",
  aliases: ["quillbot-premium"],
  name: {
    ar: "QuillBot",
    en: "QuillBot",
  },
  description: {
    ar: "أداة إعادة الصياغة والتدقيق اللغوي والاكاديمي للطلاب والباحثين والكتّاب.",
    en: "AI paraphrasing, grammar checking, and academic writing assistant.",
  },
  categoryId: "learning",
  status: "active",
  brand: {
    monogram: "QB",
    background: "#0e2915",
    foreground: "#499557",
  },
  searchTerms: [
    "quillbot",
    "كويل بوت",
    "إعادة صياغة",
    "كتابة اكاديمية",
    "تعلّم",
  ],
  featured: false,
  order: 135,
};
