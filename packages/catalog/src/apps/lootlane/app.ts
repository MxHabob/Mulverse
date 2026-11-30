import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "lootlane",
  slug: "lootlane",
  name: {
    ar: "لوت لين",
    en: "LootLane",
  },
  description: {
    ar: "تابع مجموعاتك ومكافآتك وأهداف اللعب.",
    en: "Track collections, rewards, and gaming goals.",
  },
  categoryId: "gaming",
  status: "active",
  brand: {
    monogram: "L",
    background: "#432b1f",
    foreground: "#ffd091",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### لوت لين\nتابع مجموعاتك ومكافآتك وأهداف اللعب.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### LootLane\nTrack collections, rewards, and gaming goals.\n\nFictional demo listing with sample data for storefront testing.",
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
  searchTerms: ["lootlane", "lootlane", "لوت لين"],
  featured: false,
  order: 55,
};
