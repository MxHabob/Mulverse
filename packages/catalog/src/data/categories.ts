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
    kind: "apps",
    order: 1,
  },
  {
    id: "api",
    name: { ar: "مفاتيح وأرصدة API", en: "API Keys & Credits" },
    description: {
      ar: "مفاتيح وأرصدة برمجية للمطورين وفرق العمل بمدد وضمانات واضحة.",
      en: "Developer API keys and credit balances with clear validity and warranty.",
    },
    accent: "#2eb8d6",
    kind: "api",
    order: 2,
  },
  {
    id: "entertainment",
    name: { ar: "الترفيه", en: "Entertainment" },
    description: {
      ar: "منصاتك المفضلة للأفلام والمحتوى.",
      en: "Your favorite platforms for films and entertainment.",
    },
    accent: "#ff7288",
    kind: "apps",
    order: 3,
  },
  {
    id: "gaming",
    name: { ar: "الألعاب", en: "Gaming" },
    description: {
      ar: "اشتراكات وبطاقات أشهر منصات الألعاب للحاسوب والكونسول.",
      en: "Subscriptions and gift cards for leading PC and console gaming platforms.",
    },
    accent: "#38d996",
    kind: "apps",
    order: 4,
  },
  {
    id: "music",
    name: { ar: "الموسيقى", en: "Music" },
    description: {
      ar: "موسيقى وبودكاست بلا حدود.",
      en: "Music and podcasts without limits.",
    },
    accent: "#62e6b5",
    kind: "apps",
    order: 5,
  },
  {
    id: "design",
    name: { ar: "التصميم والإبداع", en: "Design & Creativity" },
    description: {
      ar: "مساحة أوسع لأفكارك الإبداعية.",
      en: "More room for your creative ideas.",
    },
    accent: "#ffb86b",
    kind: "apps",
    order: 6,
  },
  {
    id: "productivity",
    name: { ar: "الإنتاجية", en: "Productivity" },
    description: {
      ar: "أدوات تنظم عملك وتختصر وقتك.",
      en: "Tools to organize your work and save time.",
    },
    accent: "#70c7ff",
    kind: "apps",
    order: 7,
  },
  {
    id: "learning",
    name: { ar: "التعلّم", en: "Learning" },
    description: {
      ar: "تعلم مهارات جديدة كل يوم.",
      en: "Learn new skills every day.",
    },
    accent: "#f48de0",
    kind: "apps",
    order: 8,
  },
  {
    id: "security",
    name: { ar: "الأمان والخصوصية", en: "Security & Privacy" },
    description: {
      ar: "حماية وخصوصية أينما كنت.",
      en: "Protection and privacy wherever you are.",
    },
    accent: "#8fa4ff",
    kind: "apps",
    order: 9,
  },
];
