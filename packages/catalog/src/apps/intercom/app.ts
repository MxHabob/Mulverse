import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "intercom",
  slug: "intercom",
  aliases: ["fin-ai", "intercom-fin"],
  name: {
    ar: "Intercom / Fin AI",
    en: "Intercom / Fin AI",
  },
  description: {
    ar: "منصة خدمة العملاء والدردشة المباشرة المدعومة بوكيل Fin AI الذكي للشركات.",
    en: "Customer support messenger and Fin AI agent suite for modern businesses.",
  },
  categoryId: "productivity",
  status: "active",
  brand: {
    monogram: "IC",
    background: "#0b2429",
    foreground: "#1F8DED",
  },
  searchTerms: [
    "intercom",
    "fin ai",
    "fin ia",
    "انتركوم",
    "دعم عملاء",
    "شات بوت",
  ],
  featured: false,
  order: 121,
};
