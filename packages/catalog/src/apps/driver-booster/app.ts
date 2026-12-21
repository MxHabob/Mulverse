import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "driver-booster",
  slug: "driver-booster",
  aliases: ["iobit-driver-booster"],
  name: {
    ar: "Driver Booster",
    en: "Driver Booster",
  },
  description: {
    ar: "تحديث تعريفات نظام ويندوز وتحسين أداء الحاسوب والألعاب تلقائيًا.",
    en: "Automated Windows driver updater and PC performance optimization utility.",
  },
  categoryId: "productivity",
  status: "active",
  brand: {
    monogram: "DB",
    background: "#350d0d",
    foreground: "#E53935",
  },
  searchTerms: ["driver booster", "iobit", "drivers", "windows", "تعريفات"],
  featured: false,
  order: 177,
};
