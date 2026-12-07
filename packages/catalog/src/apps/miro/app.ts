import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "miro",
  slug: "miro",
  aliases: ["miro-board"],
  name: {
    ar: "Miro",
    en: "Miro",
  },
  description: {
    ar: "سبورة تعاونية ذكية للعصف الذهني وتخطيط المنتجات والمشاريع.",
    en: "Collaborative online whiteboard for mapping, workshops, and product planning.",
  },
  categoryId: "design",
  status: "active",
  brand: {
    monogram: "MR",
    background: "#2b2404",
    foreground: "#FFDD33",
  },
  searchTerms: [
    "miro",
    "whiteboard",
    "brainstorming",
    "diagrams",
    "ميرو",
    "سبورة",
    "تخطيط",
  ],
  featured: false,
  order: 85,
};
