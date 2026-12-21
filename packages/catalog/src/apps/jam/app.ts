import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "jam",
  slug: "jam",
  aliases: ["jam-dev", "jam-team"],
  name: {
    ar: "Jam",
    en: "Jam",
  },
  description: {
    ar: "تسجيل تقارير الأخطاء البرمجية بنقرة واحدة مع سجلات الشبكة والـ Console للفرق.",
    en: "One-click bug reporting with instant console logs, network traces, and replays for dev teams.",
  },
  categoryId: "productivity",
  status: "active",
  brand: {
    monogram: "JM",
    background: "#381410",
    foreground: "#FF5D47",
  },
  searchTerms: [
    "jam",
    "jam team",
    "jam.dev",
    "bug report",
    "تقارير الأخطاء",
    "جام",
  ],
  featured: false,
  order: 157,
};
