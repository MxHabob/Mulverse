import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "photoroom",
  slug: "photoroom",
  aliases: ["photoroom-max", "photoroom-pro"],
  name: {
    ar: "Photoroom",
    en: "Photoroom",
  },
  description: {
    ar: "إزالة الخلفيات وتصميم صور المنتجات الاحترافية بالذكاء الاصطناعي للمتاجر والمصممين.",
    en: "AI background removal and studio product photography editor for creators & stores.",
  },
  categoryId: "design",
  status: "active",
  brand: {
    monogram: "PR",
    background: "#191233",
    foreground: "#111216",
  },
  searchTerms: [
    "photoroom",
    "photoroom max",
    "فوتو روم",
    "ازالة الخلفية",
    "تصميم صور",
  ],
  featured: false,
  order: 129,
};
