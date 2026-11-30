import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "beatbloom",
  slug: "beatbloom",
  name: {
    ar: "بيت بلوم",
    en: "BeatBloom",
  },
  description: {
    ar: "قوائم موسيقية متجددة لكل لحظة.",
    en: "A fresh mix of playlists for every moment.",
  },
  categoryId: "music",
  status: "active",
  brand: {
    monogram: "B",
    background: "#19244a",
    foreground: "#a9b8ff",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### بيت بلوم\nقوائم موسيقية متجددة لكل لحظة.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### BeatBloom\nA fresh mix of playlists for every moment.\n\nFictional demo listing with sample data for storefront testing.",
    },
  },
  attributes: [
    {
      id: "category",
      label: {
        ar: "الفئة",
        en: "Category",
      },
      value: {
        ar: "الموسيقى",
        en: "Music",
      },
    },
    {
      id: "market",
      label: {
        ar: "السوق",
        en: "Market",
      },
      value: {
        ar: "السعودية",
        en: "Saudi Arabia",
      },
    },
    {
      id: "data-mode",
      label: {
        ar: "نوع البيانات",
        en: "Data mode",
      },
      value: {
        ar: "تجريبية",
        en: "Demo",
      },
    },
  ],
  searchTerms: ["beatbloom", "beatbloom", "بيت بلوم"],
  featured: false,
  order: 33,
};
