import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "disney-plus",
  slug: "disney-plus",
  aliases: ["disney", "disney+"],
  name: {
    ar: "Disney+",
    en: "Disney+",
  },
  description: {
    ar: "أفلام ومسلسلات ديزني وبيكسار ومارفل وستار وورز وناشيونال جيوغرافيك بدقة 4K.",
    en: "Disney, Pixar, Marvel, Star Wars, and National Geographic streaming in 4K.",
  },
  categoryId: "entertainment",
  status: "active",
  brand: {
    monogram: "D+",
    background: "#08193d",
    foreground: "#113CCF",
  },
  searchTerms: [
    "disney",
    "disney+",
    "disney plus",
    "ديزني",
    "ديزني بلس",
    "مارفل",
    "افلام",
  ],
  featured: true,
  order: 141,
};
