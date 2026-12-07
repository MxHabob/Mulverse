import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "nintendo",
  slug: "nintendo",
  aliases: ["nintendo-switch", "eshop"],
  name: {
    ar: "Nintendo",
    en: "Nintendo",
  },
  description: {
    ar: "اشتراكات Nintendo Switch Online وبطاقات متجر eShop.",
    en: "Nintendo Switch Online memberships and eShop cards.",
  },
  categoryId: "gaming",
  status: "active",
  brand: {
    monogram: "NT",
    background: "#360808",
    foreground: "#E60012",
  },
  searchTerms: [
    "nintendo",
    "nintendo switch",
    "eshop",
    "نينتندو",
    "سويتش",
    "ألعاب",
  ],
  featured: false,
  order: 138,
};
