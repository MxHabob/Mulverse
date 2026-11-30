import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "pixelpilot-ai",
  slug: "pixelpilot-ai",
  name: {
    ar: "بيكسل بايلوت",
    en: "PixelPilot AI",
  },
  description: {
    ar: "أداة لتوليد أفكار بصرية وتجربتها.",
    en: "An image ideation tool for visual experiments.",
  },
  categoryId: "ai",
  status: "active",
  brand: {
    monogram: "PA",
    background: "#1f3a32",
    foreground: "#9ce5c0",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### بيكسل بايلوت\nأداة لتوليد أفكار بصرية وتجربتها.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### PixelPilot AI\nAn image ideation tool for visual experiments.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["pixelpilot ai", "pixelpilot-ai", "بيكسل بايلوت"],
  featured: false,
  order: 22,
};
