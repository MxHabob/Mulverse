import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "ipvanish",
  slug: "ipvanish",
  aliases: ["ipvanish-vpn"],
  name: {
    ar: "IPVanish VPN",
    en: "IPVanish VPN",
  },
  description: {
    ar: "اتصال VPN موثوق بدون حد للأجهزة وبسرعة عالية للبث والتصفح الآمن.",
    en: "High-speed VPN for unlimited devices with zero-log privacy protection.",
  },
  categoryId: "security",
  status: "active",
  brand: {
    monogram: "IV",
    background: "#122909",
    foreground: "#66B538",
  },
  searchTerms: ["ipvanish", "ipvanish vpn", "vpn", "اي بي فانيش", "أمان"],
  featured: false,
  order: 147,
};
