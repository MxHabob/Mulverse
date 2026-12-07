import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "pia-vpn",
  slug: "pia-vpn",
  aliases: ["private-internet-access", "pia"],
  name: {
    ar: "PIA VPN",
    en: "PIA VPN",
  },
  description: {
    ar: "شبكة Private Internet Access مفتوحة المصدر للخصوصية الكاملة وحماية البيانات.",
    en: "Open-source Private Internet Access VPN for strict no-log privacy.",
  },
  categoryId: "security",
  status: "active",
  brand: {
    monogram: "PI",
    background: "#0a290b",
    foreground: "#1E811F",
  },
  searchTerms: ["pia", "pia vpn", "private internet access", "vpn", "أمان"],
  featured: false,
  order: 148,
};
