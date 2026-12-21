import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "mercury",
  slug: "mercury",
  aliases: ["mercury-personal", "mercury-banking"],
  name: {
    ar: "Mercury",
    en: "Mercury",
  },
  description: {
    ar: "منصة مالية رقمية لإدارة المدفوعات والحسابات والمزايا الشخصية ورواد الأعمال.",
    en: "Modern digital financial management and Mercury Personal subscription perks.",
  },
  categoryId: "productivity",
  status: "active",
  brand: {
    monogram: "MR",
    background: "#161c3d",
    foreground: "#5469D4",
  },
  searchTerms: ["mercury", "mercury personal", "fintech", "ميركوري", "مدفوعات"],
  featured: false,
  order: 159,
};
