import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "asana",
  slug: "asana",
  name: {
    ar: "أسانا",
    en: "Asana",
  },
  description: {
    ar: "تخطيط وتنفيذ المشاريع وتتبع المهام والاتصالات.",
    en: "Project planning, task tracking, and team coordination.",
  },
  categoryId: "productivity",
  status: "active",
  brand: {
    monogram: "A",
    background: "#101828",
    foreground: "#F06A6A",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### أسانا\nتخطيط وتنفيذ المشاريع وتتبع المهام والاتصالات.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### Asana\nProject planning, task tracking, and team coordination.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["Asana", "أسانا", "asana"],
  featured: true,
  order: 50,
};
