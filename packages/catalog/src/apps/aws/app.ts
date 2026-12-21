import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "aws",
  slug: "aws",
  aliases: ["amazon-web-services", "aws-credits"],
  name: {
    ar: "AWS",
    en: "AWS",
  },
  description: {
    ar: "منصة السحابة من Amazon مع أرصدة سحابية جاهزة لتشغيل الخوادم والذكاء الاصطناعي.",
    en: "Amazon Web Services cloud platform with ready-to-redeem developer cloud credits.",
  },
  categoryId: "productivity",
  status: "active",
  brand: {
    monogram: "AW",
    background: "#232F3E",
    foreground: "#FF9900",
  },
  searchTerms: [
    "aws",
    "amazon web services",
    "cloud",
    "credits",
    "سحابة",
    "أمازون",
  ],
  featured: false,
  order: 169,
};
