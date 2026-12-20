import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "tradingview",
  slug: "tradingview",
  aliases: ["trading-view", "tradingview-premium"],
  name: {
    ar: "TradingView",
    en: "TradingView",
  },
  description: {
    ar: "منصة تحليل الأسواق والرسوم البيانية الاحترافية للأسهم والعملات والكريبتو.",
    en: "Advanced charting and market analysis platform for stocks, forex, and crypto.",
  },
  categoryId: "productivity",
  status: "active",
  brand: {
    monogram: "TV",
    background: "#131722",
    foreground: "#131722",
  },
  searchTerms: [
    "tradingview",
    "tradingview premium",
    "charts",
    "تريدنج فيو",
    "تداول",
  ],
  featured: false,
  order: 168,
};
