import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "anthropic-api",
  slug: "anthropic-api",
  aliases: ["anthropic", "claude-api"],
  name: {
    ar: "Anthropic API",
    en: "Anthropic API",
  },
  description: {
    ar: "مفاتيح وأرصدة API لنماذج Claude للمطورين — قيد الإعداد وتأكيد التسعير.",
    en: "API keys and credit tiers for Claude developer models — pricing and availability coming soon.",
  },
  categoryId: "api",
  status: "coming-soon",
  brand: {
    monogram: "A",
    background: "#261a14",
    foreground: "#e89274",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### Anthropic API\nأرصدة ومفاتيح API لنماذج **Claude** للمطورين.\n\nهذه الفئة مجهزة ضمن بنية الكتالوج وبانتظار اعتماد الفئات والأسعار النهائية قبل التفعيل.",
      en: "### Anthropic API\nDeveloper API keys and credit tiers for **Claude** models.\n\nThis listing is structured in the catalog and awaiting confirmed pricing and credit tiers prior to launch.",
    },
  },
  attributes: [
    {
      id: "category",
      label: { ar: "الفئة", en: "Category" },
      value: { ar: "مفاتيح وأرصدة API", en: "API Keys & Credits" },
    },
    {
      id: "availability",
      label: { ar: "الحالة", en: "Status" },
      value: { ar: "قريبًا", en: "Coming soon" },
    },
  ],
  searchTerms: [
    "anthropic",
    "anthropic api",
    "claude api",
    "api",
    "مفتاح api",
    "كلود",
  ],
  featured: false,
  order: 21,
};
