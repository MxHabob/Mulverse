import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "hma-vpn",
  slug: "hma-vpn",
  aliases: ["hma"],
  name: {
    "ar": "HMA VPN",
    "en": "HMA VPN"
  },
  description: {
    "ar": "خوادم عالمية واسعة لتصفح آمن وتغيير الموقع الجغرافي بمرونة.",
    "en": "Global server network for secure, flexible VPN connectivity."
  },
  categoryId: "security",
  status: "active",
  brand: {
    "monogram": "HM",
    "background": "#0c2c38",
    "foreground": "#00A3C4"
  },
  searchTerms: ["hma","hma vpn","vpn","أمان","خصوصية"],
  featured: false,
  order: 63,
};
