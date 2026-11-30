import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "youtube-kids",
  slug: "youtube-kids",
  name: {
    ar: "يوتيوب للأطفال",
    en: "YouTube Kids",
  },
  description: {
    ar: "محتوى فيديو عائلي وآمن مصمم للأطفال.",
    en: "Family-friendly video content designed for children.",
  },
  categoryId: "entertainment",
  status: "active",
  brand: {
    monogram: "YK",
    background: "#101828",
    foreground: "#FF0000",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### يوتيوب للأطفال\nمحتوى فيديو عائلي وآمن مصمم للأطفال.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### YouTube Kids\nFamily-friendly video content designed for children.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["YouTube Kids", "يوتيوب للأطفال", "youtube-kids"],
  featured: true,
  order: 29,
};
