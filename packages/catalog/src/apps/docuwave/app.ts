import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "docuwave",
  slug: "docuwave",
  name: {
    ar: "دوكو ويف",
    en: "DocuWave",
  },
  description: {
    ar: "أفلام وثائقية ومعرفية في مكتبة واحدة.",
    en: "Documentaries and learning films in one library.",
  },
  categoryId: "entertainment",
  status: "active",
  brand: {
    monogram: "D",
    background: "#1f3a32",
    foreground: "#9ce5c0",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### دوكو ويف\nأفلام وثائقية ومعرفية في مكتبة واحدة.\n\nإدراج تجريبي ببيانات غير حقيقية لاختبار المتجر.",
      en: "### DocuWave\nDocumentaries and learning films in one library.\n\nFictional demo listing with sample data for storefront testing.",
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
        ar: "الترفيه",
        en: "Entertainment",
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
  searchTerms: ["docuwave", "docuwave", "دوكو ويف"],
  featured: false,
  order: 30,
};
