import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "mailpilot",
  slug: "mailpilot",
  name: {
    ar: "ميل بايلوت",
    en: "MailPilot",
  },
  description: {
    ar: "نظم البريد والتذكيرات في واجهة واحدة.",
    en: "Organize inboxes and reminders in one view.",
  },
  categoryId: "productivity",
  status: "active",
  brand: {
    monogram: "M",
    background: "#432b1f",
    foreground: "#ffd091",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### ميل بايلوت\nنظم البريد والتذكيرات في واجهة واحدة.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### MailPilot\nOrganize inboxes and reminders in one view.\n\nFictional demo listing with sample data for storefront testing.",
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
        ar: "الإنتاجية",
        en: "Productivity",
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
  searchTerms: ["mailpilot", "mailpilot", "ميل بايلوت"],
  featured: false,
  order: 47,
};
