import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "steam",
  slug: "steam",
  aliases: ["steam-account", "steam-wallet"],
  name: {
    ar: "Steam",
    en: "Steam",
  },
  description: {
    ar: "حسابات وبطاقات Steam لأكبر مكتبة ألعاب الحاسوب العالمية.",
    en: "Steam accounts and cards for the world’s largest PC gaming store.",
  },
  categoryId: "gaming",
  status: "active",
  brand: {
    monogram: "SM",
    background: "#0e1726",
    foreground: "#111216",
  },
  searchTerms: ["steam", "ستيم", "ألعاب", "العاب", "gaming", "pc"],
  featured: true,
  order: 136,
};
