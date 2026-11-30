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
  status: "active",
  brand: {
    monogram: "AI",
    background: "#132c26",
    foreground: "#a4f5d6",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### ChatGPT Plus\nمساعد ذكي للكتابة والتعلّم والعمل.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### ChatGPT Plus\nAn AI assistant for writing, learning, and work.\n\nFictional demo listing with sample data for storefront testing.",
    },
  },
  attributes: [
    {
      id: "category",
      label: {
        ar: "الفئة",
        en: "Category",
      },
      value: {
        ar: "الذكاء الاصطناعي",
        en: "AI",
      },
    },
    {
      id: "market",
      label: {
        ar: "السوق",
        en: "Market",
      },
      value: {
        ar: "السعودية",
        en: "Saudi Arabia",
      },
    },
    {
      id: "data-mode",
      label: {
        ar: "نوع البيانات",
        en: "Data mode",
      },
      value: {
        ar: "تجريبية",
        en: "Demo",
      },
    },
  ],
  searchTerms: ["chatgpt", "openai", "شات جي بي تي", "ذكاء اصطناعي"],
  featured: true,
  order: 2,
};
