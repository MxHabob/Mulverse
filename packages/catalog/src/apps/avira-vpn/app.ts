import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "avira-vpn",
  slug: "avira-vpn",
  aliases: ["avira", "avira-phantom"],
  name: {
    ar: "Avira VPN",
    en: "Avira VPN",
  },
  description: {
    ar: "حماية ألمانية مع Avira Phantom VPN Prime لتشفير الاتصال وتأمين الأجهزة.",
    en: "German-engineered Avira Phantom VPN Prime for secure encrypted browsing.",
  },
  categoryId: "security",
  status: "active",
  brand: {
    monogram: "AV",
    background: "#33090a",
    foreground: "#E02027",
  },
  searchTerms: ["avira", "avira vpn", "avira phantom", "vpn", "افيرا", "أمان"],
  featured: false,
  order: 149,
};
