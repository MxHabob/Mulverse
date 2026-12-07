import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "slack",
  slug: "slack",
  aliases: ["slack-pro"],
  name: {
    ar: "Slack",
    en: "Slack",
  },
  description: {
    ar: "مساحة تواصل احترافية لفرق العمل والشركات مع أرشيف رسائل وتكاملات غير محدودة.",
    en: "Team messaging and collaboration hub with unlimited history and integrations.",
  },
  categoryId: "productivity",
  status: "active",
  brand: {
    monogram: "SL",
    background: "#260c29",
    foreground: "#4A154B",
  },
  searchTerms: ["slack", "slack pro", "سلاك", "فرق عمل", "شركات"],
  featured: false,
  order: 126,
};
