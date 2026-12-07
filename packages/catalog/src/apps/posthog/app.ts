import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "posthog",
  slug: "posthog",
  aliases: ["posthog-scale"],
  name: {
    ar: "PostHog",
    en: "PostHog",
  },
  description: {
    ar: "منصة تحليلات المنتجات وتتبع المستخدمين وتسجيل الجلسات واختبارات A/B للمطورين.",
    en: "All-in-one product analytics, session replay, feature flags, and A/B testing suite.",
  },
  categoryId: "productivity",
  status: "active",
  brand: {
    monogram: "PH",
    background: "#14161c",
    foreground: "#111216",
  },
  searchTerms: ["posthog", "analytics", "بوست هوق", "تحليلات"],
  featured: false,
  order: 119,
};
