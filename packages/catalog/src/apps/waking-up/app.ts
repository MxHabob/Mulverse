import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "waking-up",
  slug: "waking-up",
  aliases: ["wakingup"],
  name: {
    ar: "Waking Up",
    en: "Waking Up",
  },
  description: {
    ar: "تطبيق للتأمل والتركيز الذهني وتنمية الوعي عبر دروس صوتية منظمة.",
    en: "Guided mindfulness, meditation, and audio learning courses.",
  },
  categoryId: "learning",
  status: "active",
  brand: {
    monogram: "WU",
    background: "#2e2009",
    foreground: "#F59E0B",
  },
  searchTerms: [
    "waking up",
    "meditation",
    "mindfulness",
    "تأمل",
    "تطوير الذات",
  ],
  featured: false,
  order: 162,
};
