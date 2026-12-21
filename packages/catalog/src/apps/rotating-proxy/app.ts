import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "rotating-proxy",
  slug: "rotating-proxy",
  aliases: ["proxy", "http-proxy", "socks5-proxy"],
  name: {
    ar: "Rotating Proxy",
    en: "Rotating Proxy",
  },
  description: {
    ar: "بروكسيات دوّارة سريعة (HTTP / SOCKS5) للاستخدام البرمجي والأتمتة بأحجام مرنة.",
    en: "Fast rotating HTTP and SOCKS5 proxies for automation, scraping, and workflows.",
  },
  categoryId: "security",
  status: "active",
  brand: {
    monogram: "RP",
    background: "#0c2b29",
    foreground: "#14B8A6",
  },
  searchTerms: [
    "rotating proxy",
    "proxy",
    "socks5",
    "http proxy",
    "بروكسي",
    "شبكة",
  ],
  featured: false,
  order: 166,
};
