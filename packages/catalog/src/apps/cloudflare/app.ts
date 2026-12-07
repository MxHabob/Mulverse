import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "cloudflare",
  slug: "cloudflare",
  aliases: ["cloudflare-pro"],
  name: {
    ar: "Cloudflare",
    en: "Cloudflare",
  },
  description: {
    ar: "حماية المواقع وتسريعها وخدمات Workers وCDN السحابية العالمية.",
    en: "Global CDN, DDoS security, DNS, and Cloudflare Workers edge platform.",
  },
  categoryId: "productivity",
  status: "active",
  brand: {
    monogram: "CF",
    background: "#2e1808",
    foreground: "#F38020",
  },
  searchTerms: ["cloudflare", "cdn", "كلاودفلير", "حماية مواقع", "سحابة"],
  featured: false,
  order: 125,
};
