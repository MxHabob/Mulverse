import type { Category } from "../shared/types.js";

export const categories: readonly Category[] = [
  {
    id: "ai",
    name: { ar: "الذكاء الاصطناعي", en: "AI" },
    description: {
      ar: "أدوات ذكية تساعدك على إنجاز المزيد.",
      en: "Smart tools to help you get more done.",
    },
    accent: "#b7a3ff",
    order: 1,
  },
  {
    id: "entertainment",
    name: { ar: "الترفيه", en: "Entertainment" },
    description: {
      ar: "منصاتك المفضلة للأفلام والمحتوى.",
      en: "Your favorite platforms for films and entertainment.",
    },
    accent: "#ff7288",
    order: 2,
  },
  {
    id: "music",
    name: { ar: "الموسيقى", en: "Music" },
    description: {
      ar: "موسيقى وبودكاست بلا حدود.",
      en: "Music and podcasts without limits.",
    },
    accent: "#62e6b5",
    order: 3,
  },
  {
    id: "design",
    name: { ar: "التصميم والإبداع", en: "Design & Creativity" },
    description: {
      ar: "مساحة أوسع لأفكارك الإبداعية.",
      en: "More room for your creative ideas.",
    },
    accent: "#ffb86b",
    order: 4,
  },
  {
    id: "productivity",
    name: { ar: "الإنتاجية", en: "Productivity" },
    description: {
      ar: "أدوات تنظم عملك وتختصر وقتك.",
      en: "Tools to organize your work and save time.",
    },
    accent: "#70c7ff",
    order: 5,
  },
  {
    id: "gaming",
    name: { ar: "الألعاب", en: "Gaming" },
    description: {
      ar: "مكتبات ألعاب وتجارب جديدة.",
      en: "Game libraries and new experiences.",
    },
    accent: "#a3e577",
    order: 6,
  },
  {
    id: "learning",
    name: { ar: "التعلّم", en: "Learning" },
    description: {
      ar: "تعلم مهارات جديدة كل يوم.",
      en: "Learn new skills every day.",
    },
    accent: "#f48de0",
    order: 7,
  },
  {
    id: "security",
    name: { ar: "الأمان والخصوصية", en: "Security & Privacy" },
    description: {
      ar: "حماية وخصوصية أينما كنت.",
      en: "Protection and privacy wherever you are.",
    },
    accent: "#8fa4ff",
    order: 8,
  },
];
