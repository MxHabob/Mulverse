import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "adguard-vpn",
  slug: "adguard-vpn",
  aliases: ["adguard"],
  name: {
    ar: "AdGuard VPN",
    en: "AdGuard VPN",
  },
  description: {
    ar: "حماية خصوصية وحجب إعلانات مع اتصال VPN مشفّر وسريع على كل أجهزتك.",
    en: "Privacy-first VPN and ad-blocking ecosystem across desktop and mobile.",
  },
  categoryId: "security",
  status: "active",
  brand: {
    monogram: "AG",
    background: "#0d2914",
    foreground: "#68BC71",
  },
  searchTerms: [
    "adguard",
    "adguard vpn",
    "vpn",
    "ادجارد",
    "حجب اعلانات",
    "أمان",
  ],
  featured: false,
  order: 146,
};
