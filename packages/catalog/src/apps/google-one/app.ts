import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "google-one",
  slug: "google-one",
  aliases: ["google-storage", "google-drive"],
  name: {
    ar: "Google One",
    en: "Google One",
  },
  description: {
    ar: "مساحة تخزين سحابية موسعة عبر Drive وGmail والصور مع مزايا حماية إضافية.",
    en: "Expanded Google cloud storage across Drive, Gmail, and Photos.",
  },
  categoryId: "productivity",
  status: "active",
  brand: {
    monogram: "G1",
    background: "#0f213a",
    foreground: "#4285F4",
  },
  searchTerms: [
    "google one",
    "google drive",
    "cloud storage",
    "جوجل ون",
    "تخزين سحابي",
    "جوجل درايف",
  ],
  featured: false,
  order: 95,
};
