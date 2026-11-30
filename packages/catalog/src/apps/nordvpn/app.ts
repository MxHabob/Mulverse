import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "nordvpn",
  slug: "nordvpn",
  name: {
    ar: "NordVPN",
    en: "NordVPN",
  },
  description: {
    ar: "أدوات تساعد على حماية اتصالك وخصوصيتك.",
    en: "Tools to help protect your connection and privacy.",
  },
  categoryId: "security",
  status: "active",
  brand: {
    monogram: "N",
    background: "#1b2d42",
    foreground: "#87c9ff",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### NordVPN\nأدوات تساعد على حماية اتصالك وخصوصيتك.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### NordVPN\nTools to help protect your connection and privacy.\n\nFictional demo listing with sample data for storefront testing.",
    },
  },
  attributes: [
    {
      id: "category",
      label: {
        ar: "الفئة",
        en: "Category",
      },
      value: {
        ar: "الأمان والخصوصية",
        en: "Security & Privacy",
      },
    },
    {
      id: "market",
      label: {
        ar: "السوق",
        en: "Market",
      },
      value: {
        ar: "السعودية",
        en: "Saudi Arabia",
      },
    },
    {
      id: "data-mode",
      label: {
        ar: "نوع البيانات",
        en: "Data mode",
      },
      value: {
        ar: "تجريبية",
        en: "Demo",
      },
    },
  ],
  searchTerms: ["نورد في بي ان", "nord vpn", "خصوصية", "حماية"],
  featured: false,
  order: 5,
};
