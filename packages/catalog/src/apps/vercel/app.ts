import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "vercel",
  slug: "vercel",
  aliases: ["vercel-pro"],
  name: {
    ar: "Vercel",
    en: "Vercel",
  },
  description: {
    ar: "نشر واستضافة تطبيقات الويب الحديثة Next.js وSvelteKit بسرعة عالمية.",
    en: "Frontend cloud platform for deploying Next.js, SvelteKit, and web apps globally.",
  },
  categoryId: "productivity",
  status: "active",
  brand: {
    monogram: "VC",
    background: "#111216",
    foreground: "#111216",
  },
  searchTerms: ["vercel", "vercel pro", "فيرسل", "استضافة", "مطورين"],
  featured: false,
  order: 123,
};
