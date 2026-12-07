import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "prime-video",
  slug: "prime-video",
  aliases: ["amazon-prime-video", "amazon-prime"],
  name: {
    ar: "Prime Video",
    en: "Prime Video",
  },
  description: {
    ar: "أفلام ومسلسلات أصلية بجودة عالية وبث مباشر عبر Amazon Prime Video.",
    en: "Original series, movies, and exclusive entertainment on Amazon Prime Video.",
  },
  categoryId: "entertainment",
  status: "active",
  brand: {
    monogram: "PV",
    background: "#0c1f2e",
    foreground: "#00A8E1",
  },
  searchTerms: [
    "prime video",
    "amazon prime",
    "streaming",
    "movies",
    "برايم فيديو",
    "امازون برايم",
    "أفلام",
    "مسلسلات",
  ],
  featured: false,
  order: 78,
};
