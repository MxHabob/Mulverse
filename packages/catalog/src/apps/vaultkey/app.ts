import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "expressvpn",
  slug: "expressvpn",
  name: {
    ar: "ExpressVPN",
    en: "ExpressVPN",
  },
  description: {
    ar: "تشفير اتصالاتك والوصول إلى الإنترنت بخصوصية.",
    en: "Encrypted internet access and VPN privacy.",
  },
  categoryId: "security",
  status: "active",
  brand: {
    monogram: "E",
    background: "#101828",
    foreground: "#DA3940",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### ExpressVPN\nتشفير اتصالاتك والوصول إلى الإنترنت بخصوصية.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### ExpressVPN\nEncrypted internet access and VPN privacy.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["ExpressVPN", "ExpressVPN", "expressvpn"],
  featured: true,
  order: 65,
};
