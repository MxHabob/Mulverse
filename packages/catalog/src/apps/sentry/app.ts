import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "sentry",
  slug: "sentry",
  aliases: ["sentry-io"],
  name: {
    ar: "Sentry",
    en: "Sentry",
  },
  description: {
    ar: "مراقبة الأخطاء والأداء للتطبيقات والمواقع لحظياً لفرق التطوير.",
    en: "Real-time application error tracking and performance monitoring for dev teams.",
  },
  categoryId: "productivity",
  status: "active",
  brand: {
    monogram: "SN",
    background: "#1b152b",
    foreground: "#111216",
  },
  searchTerms: ["sentry", "error tracking", "سنتري", "مراقبة اخطاء", "مطورين"],
  featured: false,
  order: 120,
};
