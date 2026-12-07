import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "supabase",
  slug: "supabase",
  aliases: ["supabase-pro"],
  name: {
    ar: "Supabase",
    en: "Supabase",
  },
  description: {
    ar: "قواعد بيانات PostgreSQL مُدارة ومصادقة وتخزين سحابي للمطورين.",
    en: "Managed PostgreSQL database, auth, storage, and edge functions for developers.",
  },
  categoryId: "productivity",
  status: "active",
  brand: {
    monogram: "SB",
    background: "#09261b",
    foreground: "#3FCF8E",
  },
  searchTerms: ["supabase", "postgres", "سوبابيس", "قواعد بيانات", "برمجة"],
  featured: false,
  order: 124,
};
