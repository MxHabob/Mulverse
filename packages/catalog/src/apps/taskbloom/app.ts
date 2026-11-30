import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "google-keep",
  slug: "google-keep",
  name: {
    ar: "Google Keep",
    en: "Google Keep",
  },
  description: {
    ar: "ملاحظات وتذكيرات مرنة ومزامنة سريعة.",
    en: "Fast notes and reminders with Google account sync.",
  },
  categoryId: "productivity",
  status: "active",
  brand: {
    monogram: "GK",
    background: "#101828",
    foreground: "#FFBB00",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### Google Keep\nملاحظات وتذكيرات مرنة ومزامنة سريعة.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### Google Keep\nFast notes and reminders with Google account sync.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["Google Keep", "Google Keep", "google-keep"],
  featured: true,
  order: 45,
};
