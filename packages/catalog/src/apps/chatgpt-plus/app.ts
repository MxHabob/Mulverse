import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "chatgpt",
  slug: "chatgpt",
  aliases: ["chatgpt-plus"],
  name: {
    ar: "ChatGPT",
    en: "ChatGPT",
  },
  description: {
    ar: "باقات Plus وBusiness وPro من OpenAI للكتابة والبرمجة والبحث.",
    en: "OpenAI Plus, Business, and Pro plans for writing, coding, and research.",
  },
  categoryId: "ai",
  status: "active",
  brand: {
    monogram: "CG",
    background: "#132c26",
    foreground: "#10A37F",
  },
  offerGroups: [
    {
      id: "plus",
      label: { ar: "Plus", en: "Plus" },
      description: {
        ar: "باقات ChatGPT Plus الشهرية وخيارات الترقية الرسمية.",
        en: "Monthly ChatGPT Plus options and official upgrade tiers.",
      },
      order: 1,
    },
    {
      id: "business",
      label: { ar: "Business", en: "Business" },
      description: {
        ar: "مقاعد Business وتمديدات شهر وشهرين لفرق العمل.",
        en: "Business workspace slots and 1-month / 2-month renewal options.",
      },
      order: 2,
    },
    {
      id: "pro",
      label: { ar: "Pro", en: "Pro" },
      description: {
        ar: "فئات Pro ذات الحدود الأعلى للاستخدام المكثف.",
        en: "High-capacity Pro tiers for heavy research and production workloads.",
      },
      order: 3,
    },
  ],
  searchTerms: [
    "chatgpt",
    "gpt",
    "openai",
    "plus",
    "pro",
    "business",
    "شات جي بي تي",
    "ذكاء اصطناعي",
  ],
  featured: true,
  order: 1,
};
