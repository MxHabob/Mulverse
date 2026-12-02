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
    ar: "Creative Cloud وPhotoshop وIllustrator للتصميم والتصوير والفيديو في بطاقة واحدة.",
    en: "Creative Cloud, Photoshop, and Illustrator for design, photography, and video in one place.",
  },
  categoryId: "design",
  status: "active",
  brand: {
    monogram: "A",
    background: "#381b20",
    foreground: "#ff858e",
  },
  offerGroups: [
    {
      id: "creative-cloud",
      label: { ar: "Creative Cloud", en: "Creative Cloud" },
      description: {
        ar: "الحزمة الشاملة لتطبيقات Adobe الإبداعية.",
        en: "Complete Adobe Creative Cloud suite.",
      },
      order: 1,
    },
    {
      id: "photoshop",
      label: { ar: "Photoshop", en: "Photoshop" },
      description: {
        ar: "معالجة الصور والتصميم الرقمي الاحترافي.",
        en: "Professional photo editing and digital design.",
      },
      order: 2,
    },
    {
      id: "illustrator",
      label: { ar: "Illustrator", en: "Illustrator" },
      description: {
        ar: "الرسم المتجهي والهويات البصرية والشعارات.",
        en: "Vector artwork, brand systems, and illustration.",
      },
      order: 3,
    },
  ],
  details: {
    format: "markdown",
    content: {
      ar: "### Adobe\nتطبيقات **Adobe** الإبداعية (Creative Cloud وPhotoshop وIllustrator) مجمّعة تحت علامة واحدة.\n\nالباقات المعروضة حاليًا بيانات تجريبية بانتظار اعتماد العروض النهائية.",
      en: "### Adobe\n**Adobe** creative apps (Creative Cloud, Photoshop, and Illustrator) grouped under one canonical listing.\n\nDisplayed plans currently use placeholder demo pricing awaiting confirmed offers.",
    },
  },
  attributes: [
    {
      id: "category",
      label: { ar: "الفئة", en: "Category" },
      value: { ar: "التصميم والإبداع", en: "Design & Creativity" },
    },
    {
      id: "plans",
      label: { ar: "المنتجات المدمجة", en: "Included apps" },
      value: {
        ar: "Creative Cloud · Photoshop · Illustrator",
        en: "Creative Cloud · Photoshop · Illustrator",
      },
    },
    {
      id: "data-mode",
      label: { ar: "نوع البيانات", en: "Data mode" },
      value: { ar: "تجريبية", en: "Demo" },
    },
  ],
  searchTerms: [
    "أدوبي",
    "adobe",
    "creative cloud",
    "photoshop",
    "illustrator",
    "فوتوشوب",
    "إليستريتور",
  ],
  featured: false,
  order: 15,
};
