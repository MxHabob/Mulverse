import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "claude",
  slug: "claude",
  aliases: ["claude-pro"],
  name: {
    ar: "Claude",
    en: "Claude",
  },
  description: {
    ar: "مساعد ذكي من Anthropic للبحث والكتابة والبرمجة والتحليل العميق.",
    en: "Anthropic's AI assistant for deep research, writing, coding, and analysis.",
  },
  categoryId: "ai",
  status: "active",
  brand: {
    monogram: "C",
    background: "#35291f",
    foreground: "#ffc48e",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### Claude\nمساعد ذكي من Anthropic للبحث والكتابة والتحليل.\n\nالباقات المعروضة حاليًا بيانات تجريبية بانتظار اعتماد العروض النهائية.",
      en: "### Claude\nAnthropic's AI assistant for research, writing, and analysis.\n\nCurrent plans use placeholder demo data awaiting confirmed offer details.",
    },
  },
  attributes: [
    {
      id: "category",
      label: { ar: "الفئة", en: "Category" },
      value: { ar: "الذكاء الاصطناعي", en: "AI" },
    },
    {
      id: "data-mode",
      label: { ar: "نوع البيانات", en: "Data mode" },
      value: { ar: "تجريبية", en: "Demo" },
    },
  ],
  searchTerms: ["claude", "claude pro", "anthropic", "كلود"],
  featured: true,
  order: 11,
};
