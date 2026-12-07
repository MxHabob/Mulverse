import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "osn-plus",
  slug: "osn-plus",
  aliases: ["osn", "osn+"],
  name: {
    ar: "OSN+",
    en: "OSN+",
  },
  description: {
    ar: "أعمال HBO الأصلية وأحدث الأفلام العالمية والإنتاجات العربية الحصرية بترجمة عربية.",
    en: "HBO originals, Hollywood blockbusters, and exclusive Arabic series with Arabic subtitles.",
  },
  categoryId: "entertainment",
  status: "active",
  brand: {
    monogram: "OS",
    background: "#082924",
    foreground: "#00D2A0",
  },
  searchTerms: [
    "osn",
    "osn+",
    "osn plus",
    "او اس ان",
    "افلام",
    "مسلسلات",
    "عربي",
  ],
  featured: false,
  order: 108,
};
