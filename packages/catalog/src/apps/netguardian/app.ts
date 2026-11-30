import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "proton-vpn",
  slug: "proton-vpn",
  name: {
    ar: "بروتون في بي إن",
    en: "Proton VPN",
  },
  description: {
    ar: "خصوصية وأمان اتصال شبكي بتشفير قوي.",
    en: "Private, secure VPN access with strong encryption.",
  },
  categoryId: "security",
  status: "active",
  brand: {
    monogram: "PV",
    background: "#101828",
    foreground: "#6D4AFF",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### بروتون في بي إن\nخصوصية وأمان اتصال شبكي بتشفير قوي.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### Proton VPN\nPrivate, secure VPN access with strong encryption.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["Proton VPN", "بروتون في بي إن", "proton-vpn"],
  featured: true,
  order: 69,
};
