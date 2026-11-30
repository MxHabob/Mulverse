import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "evernote",
  slug: "evernote",
  name: {
    ar: "إيفرنوت",
    en: "Evernote",
  },
  description: {
    ar: "ملاحظات ومهام وأرشفة ذكية للمعلومات.",
    en: "Notes, tasks, and organized personal knowledge.",
  },
  categoryId: "productivity",
  status: "active",
  brand: {
    monogram: "E",
    background: "#101828",
    foreground: "#00A82D",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### إيفرنوت\nملاحظات ومهام وأرشفة ذكية للمعلومات.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### Evernote\nNotes, tasks, and organized personal knowledge.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["Evernote", "إيفرنوت", "evernote"],
  featured: true,
  order: 49,
};
