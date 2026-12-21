import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "hotspot-shield",
  slug: "hotspot-shield",
  aliases: ["hotspot-shield-vpn", "hotspot"],
  name: {
    ar: "Hotspot Shield VPN",
    en: "Hotspot Shield VPN",
  },
  description: {
    ar: "شبكة VPN عالية السرعة لتشفير الاتصال وحماية الخصوصية وتجاوز القيود.",
    en: "High-speed encrypted VPN for browsing security, privacy, and streaming access.",
  },
  categoryId: "security",
  status: "active",
  brand: {
    monogram: "HS",
    background: "#091d42",
    foreground: "#0066FF",
  },
  searchTerms: [
    "hotspot shield",
    "hotspot shield vpn",
    "vpn",
    "هوتسبوت شيلد",
    "في بي ان",
  ],
  featured: false,
  order: 163,
};
