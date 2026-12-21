import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "langsmith",
  slug: "langsmith",
  aliases: ["langchain", "langsmith-plus"],
  name: {
    ar: "LangSmith",
    en: "LangSmith",
  },
  description: {
    ar: "منصة LangChain لتتبع واختبار ومراقبة تطبيقات ووكلاء الذكاء الاصطناعي في الإنتاج.",
    en: "LangChain platform for tracing, evaluating, and monitoring LLM applications in production.",
  },
  categoryId: "ai",
  status: "active",
  brand: {
    monogram: "LS",
    background: "#132929",
    foreground: "#1C3C3C",
  },
  searchTerms: [
    "langsmith",
    "langchain",
    "llm tracing",
    "langsmith plus",
    "لانغ سميث",
    "ذكاء اصطناعي",
  ],
  featured: false,
  order: 153,
};
