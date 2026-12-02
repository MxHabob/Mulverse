import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "youtube",
  slug: "youtube",
  aliases: ["youtube-premium", "youtube-music", "youtube-kids"],
  name: {
    ar: "YouTube",
    en: "YouTube",
  },
  description: {
    ar: "باقات YouTube Premium وYouTube Music وYouTube Kids للمشاهدة والاستماع دون انقطاع.",
    en: "YouTube Premium, YouTube Music, and YouTube Kids plans in one unified listing.",
  },
  categoryId: "entertainment",
  status: "active",
  brand: {
    monogram: "▶",
    background: "#361c1d",
    foreground: "#ff8581",
  },
  offerGroups: [
    {
      id: "premium",
      label: { ar: "Premium", en: "Premium" },
      description: {
        ar: "مشاهدة بلا إعلانات وتشغيل في الخلفية وتنزيل دون اتصال.",
        en: "Ad-free videos, background playback, and offline downloads.",
      },
      order: 1,
    },
    {
      id: "music",
      label: { ar: "Music", en: "Music" },
      description: {
        ar: "موسيقى وبودكاست دون إعلانات مع تشغيل دون اتصال.",
        en: "Ad-free music and podcasts with offline listening.",
      },
      order: 2,
    },
    {
      id: "kids",
      label: { ar: "Kids", en: "Kids" },
      description: {
        ar: "محتوى آمن ومناسب للأطفال مع أدوات رقابة عائلية.",
        en: "Family-friendly content experience designed for kids.",
      },
      order: 3,
    },
  ],
  details: {
    format: "markdown",
    content: {
      ar: "### YouTube\nجميع اشتراكات **YouTube** (Premium وMusic وKids) مجمّعة في مكان واحد بدل تكرار البطاقات.\n\nالأسعار والباقات المعروضة حاليًا بيانات تجريبية بانتظار اعتماد العروض النهائية.",
      en: "### YouTube\nAll **YouTube** subscriptions (Premium, Music, and Kids) consolidated under a single app listing.\n\nDisplayed plans currently use placeholder demo pricing awaiting confirmed commercial offers.",
    },
  },
  attributes: [
    {
      id: "category",
      label: { ar: "الفئة", en: "Category" },
      value: { ar: "الترفيه", en: "Entertainment" },
    },
    {
      id: "plans",
      label: { ar: "الخدمات المدمجة", en: "Included tiers" },
      value: { ar: "Premium · Music · Kids", en: "Premium · Music · Kids" },
    },
    {
      id: "data-mode",
      label: { ar: "نوع البيانات", en: "Data mode" },
      value: { ar: "تجريبية", en: "Demo" },
    },
  ],
  searchTerms: [
    "يوتيوب",
    "youtube",
    "youtube premium",
    "youtube music",
    "youtube kids",
    "بريميوم",
    "موسيقى",
  ],
  featured: true,
  order: 10,
};
