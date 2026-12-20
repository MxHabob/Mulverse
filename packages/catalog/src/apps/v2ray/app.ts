import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "v2ray",
  slug: "v2ray",
  aliases: ["vless", "trojan-vpn", "v2ray-vpn"],
  name: {
    ar: "V2Ray VPN",
    en: "V2Ray VPN",
  },
  description: {
    ar: "حسابات V2Ray سريعة ببروتوكولي VLESS وTrojan لاتصال مستقر وعالي السرعة.",
    en: "Fast V2Ray VLESS & Trojan tunnel accounts for stable high-speed connectivity.",
  },
  categoryId: "security",
  status: "active",
  brand: {
    monogram: "V2",
    background: "#0b2436",
    foreground: "#0EA5E9",
  },
  searchTerms: ["v2ray", "vless", "trojan", "vpn", "بروكسي", "في تو راي"],
  featured: false,
  order: 165,
};
