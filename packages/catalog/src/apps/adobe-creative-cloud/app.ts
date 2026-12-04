import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "adobe",
  slug: "adobe",
  aliases: ["adobe-creative-cloud", "adobe-photoshop", "adobe-illustrator"],
  name: {
    ar: "Adobe",
    en: "Adobe",
  },
  description: {
    ar: "حزمة Adobe Creative Cloud للتصميم والمونتاج والتصوير الاحترافي.",
    en: "Adobe Creative Cloud apps for design, video editing, and creative workflows.",
  },
  categoryId: "design",
  status: "active",
  brand: {
    monogram: "AD",
    background: "#381b20",
    foreground: "#FA0F00",
  },
  searchTerms: [
    "adobe",
    "creative cloud",
    "photoshop",
    "illustrator",
    "premiere",
    "أدوبي",
    "فوتوشوب",
  ],
  featured: true,
  order: 10,
};
