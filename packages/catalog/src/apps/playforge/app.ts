import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "playforge",
  slug: "playforge",
  name: {
    ar: "بلاي فورج",
    en: "PlayForge",
  },
  description: {
    ar: "منصة لجلسات اللعب الجماعي والليالي الممتعة.",
    en: "A hub for multiplayer sessions and game nights.",
  },
  categoryId: "gaming",
  status: "active",
  brand: {
    monogram: "P",
    background: "#1f3a32",
    foreground: "#9ce5c0",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### بلاي فورج\nمنصة لجلسات اللعب الجماعي والليالي الممتعة.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### PlayForge\nA hub for multiplayer sessions and game nights.\n\nFictional demo listing with sample data for storefront testing.",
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
        ar: "الألعاب",
        en: "Gaming",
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
  searchTerms: ["playforge", "playforge", "بلاي فورج"],
  featured: false,
  order: 54,
};
