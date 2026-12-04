import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "proton",
  slug: "proton",
  aliases: ["proton-mail", "proton-vpn"],
  name: {
    ar: "Proton",
    en: "Proton",
  },
  description: {
    ar: "منظومة الخصوصية السويسرية المشفّرة: Proton VPN وMail وPass وDrive.",
    en: "Swiss-encrypted privacy suite: Proton VPN, Mail, Pass, and Drive.",
  },
  categoryId: "security",
  status: "active",
  brand: {
    monogram: "PR",
    background: "#21164a",
    foreground: "#6D4AFF",
  },
  searchTerms: [
    "proton",
    "proton vpn",
    "proton mail",
    "بروتون",
    "خصوصية",
    "أمان",
  ],
  featured: false,
  order: 62,
};
