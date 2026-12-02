import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "chatgpt",
  slug: "chatgpt",
  aliases: ["chatgpt-plus"],
  name: {
    ar: "ChatGPT",
    en: "ChatGPT",
  },
  description: {
    ar: "باقات Plus وBusiness وPro من OpenAI للكتابة والبرمجة والبحث في مكان واحد.",
    en: "OpenAI's Plus, Business, and Pro plans for writing, coding, and research in one place.",
  },
  categoryId: "ai",
  status: "active",
  brand: {
    monogram: "AI",
    background: "#132c26",
    foreground: "#a4f5d6",
  },
  offerGroups: [
    {
      id: "plus",
      label: { ar: "Plus", en: "Plus" },
      description: {
        ar: "باقات ChatGPT Plus الشهرية بخيارات ضمان متعددة وخصومات كميات.",
        en: "Monthly ChatGPT Plus options with flexible warranty coverage and bulk tiers.",
      },
      order: 1,
    },
    {
      id: "business",
      label: { ar: "Business", en: "Business" },
      description: {
        ar: "مقاعد Business وتمديدات شهرية وشهرين لفرق العمل.",
        en: "Business workspace slots and 1-month / 2-month renewal options.",
      },
      order: 2,
    },
    {
      id: "pro",
      label: { ar: "Pro", en: "Pro" },
      description: {
        ar: "فئات Pro ذات الحدود الأعلى للاستخدام المكثف.",
        en: "High-capacity Pro tiers for heavy research and production workloads.",
      },
      order: 3,
    },
    {
      id: "other",
      label: { ar: "خيارات إضافية", en: "Extras & Utilities" },
      description: {
        ar: "خيارات تجريبية وأرقام تحقق OTP مخصصة لـ Codex وChatGPT.",
        en: "Trial access and dedicated OTP verification numbers for Codex & ChatGPT.",
      },
      order: 4,
    },
  ],
  details: {
    format: "markdown",
    content: {
      ar: "### ChatGPT\nجميع فئات **ChatGPT** مجتمعة تحت بطاقة واحدة: اختر من فئة **Plus** أو **Business** أو **Pro** أو الخيارات الإضافية، مع توضيح مدة الاشتراك والضمان والمخزون وخصومات الجملة لكل عرض.\n\n- العروض المسعّرة تعكس قائمة المرجع المعتمدة بعملة الدولار الأمريكي.\n- العروض التي تحمل وسم «قيد التأكيد» بانتظار اعتماد السعر والمخزون النهائي.",
      en: "### ChatGPT\nEvery **ChatGPT** tier consolidated under one app: compare **Plus**, **Business**, **Pro**, and extra utility options with transparent duration, warranty, stock status, and volume discounts.\n\n- Priced offers reflect the verified USD reference listing.\n- Offers marked pending confirmation await final pricing and stock verification.",
    },
  },
  attributes: [
    {
      id: "category",
      label: { ar: "الفئة", en: "Category" },
      value: { ar: "الذكاء الاصطناعي", en: "AI" },
    },
    {
      id: "plans",
      label: { ar: "الفئات المتاحة", en: "Plan tiers" },
      value: { ar: "Plus · Business · Pro", en: "Plus · Business · Pro" },
    },
  ],
  searchTerms: [
    "chatgpt",
    "chatgpt plus",
    "gpt plus",
    "chatgpt pro",
    "chatgpt business",
    "openai",
    "codex",
    "شات جي بي تي",
    "ذكاء اصطناعي",
  ],
  featured: true,
  order: 2,
};
