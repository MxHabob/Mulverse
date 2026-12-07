import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "kaspersky",
  slug: "kaspersky",
  aliases: ["kaspersky-plus", "kaspersky-premium"],
  name: {
    ar: "Kaspersky",
    en: "Kaspersky",
  },
  description: {
    ar: "حماية متكاملة ضد الفيروسات والبرمجيات الخبيثة وتصفح آمن للأجهزة.",
    en: "Comprehensive antivirus, malware protection, and internet security suite.",
  },
  categoryId: "security",
  status: "active",
  brand: {
    monogram: "KS",
    background: "#042922",
    foreground: "#006D5C",
  },
  searchTerms: [
    "kaspersky",
    "antivirus",
    "security",
    "malware",
    "vpn",
    "كاسبرسكي",
    "مكافحة فيروسات",
    "أمان",
  ],
  featured: false,
  order: 102,
};
