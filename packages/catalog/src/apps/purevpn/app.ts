import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "purevpn",
  slug: "purevpn",
  aliases: ["pure-vpn"],
  name: {
    ar: "PureVPN",
    en: "PureVPN",
  },
  description: {
    ar: "خدمة VPN سريعة وآمنة بآلاف الخوادم العالمية لتصفح خاص ومشفّر.",
    en: "Fast encrypted VPN with thousands of global servers for secure browsing.",
  },
  categoryId: "security",
  status: "active",
  brand: {
    monogram: "PV",
    background: "#072b1c",
    foreground: "#00B67A",
  },
  searchTerms: ["purevpn", "pure vpn", "vpn", "بيور في بي ان", "أمان"],
  featured: false,
  order: 145,
};
