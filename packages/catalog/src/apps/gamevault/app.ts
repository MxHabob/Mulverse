import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "epic-games",
  slug: "epic-games",
  name: {
    ar: "Epic Games",
    en: "Epic Games",
  },
  description: {
    ar: "متجر ألعاب وعناوين حصرية وألعاب متعددة اللاعبين.",
    en: "Game store, exclusive releases, and multiplayer experiences.",
  },
  categoryId: "gaming",
  status: "active",
  brand: {
    monogram: "EG",
    background: "#101828",
    foreground: "#2A2A2A",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### Epic Games\nمتجر ألعاب وعناوين حصرية وألعاب متعددة اللاعبين.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### Epic Games\nGame store, exclusive releases, and multiplayer experiences.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["Epic Games", "Epic Games", "epic-games"],
  featured: true,
  order: 51,
};
