import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "voicecraft-ai",
  slug: "voicecraft-ai",
  name: {
    ar: "فويس كرافت",
    en: "VoiceCraft AI",
  },
  description: {
    ar: "أدوات لكتابة المحتوى الصوتي وتنظيمه.",
    en: "Tools for drafting and organizing spoken content.",
  },
  categoryId: "ai",
  status: "active",
  brand: {
    monogram: "VA",
    background: "#202e49",
    foreground: "#9cc5ff",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### فويس كرافت\nأدوات لكتابة المحتوى الصوتي وتنظيمه.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### VoiceCraft AI\nTools for drafting and organizing spoken content.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["voicecraft ai", "voicecraft-ai", "فويس كرافت"],
  featured: false,
  order: 24,
};
