import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "proton",
  slug: "proton",
  aliases: ["proton-vpn", "proton-mail"],
  name: {
    ar: "Proton",
    en: "Proton",
  },
  description: {
    ar: "منظومة Proton للخصوصية: Proton VPN وProton Mail بتشفير قوي في مكان واحد.",
    en: "Proton privacy suite combining Proton VPN and Proton Mail with end-to-end encryption.",
  },
  categoryId: "security",
  status: "active",
  brand: {
    monogram: "P",
    background: "#101828",
    foreground: "#6D4AFF",
  },
  offerGroups: [
    {
      id: "vpn",
      label: { ar: "Proton VPN", en: "Proton VPN" },
      description: {
        ar: "اتصال مشفر عالي السرعة وخصوصية شبكية موثوقة.",
        en: "High-speed encrypted VPN connectivity.",
      },
      order: 1,
    },
    {
      id: "mail",
      label: { ar: "Proton Mail", en: "Proton Mail" },
      description: {
        ar: "بريد إلكتروني مشفر بالكامل لحماية مراسلاتك.",
        en: "End-to-end encrypted private email.",
      },
      order: 2,
    },
  ],
  details: {
    format: "markdown",
    content: {
      ar: "### Proton\nخدمات **Proton VPN** و**Proton Mail** للخصوصية والأمان مجمّعة ضمن بطاقة واحدة.\n\nالباقات المعروضة حاليًا بيانات تجريبية بانتظار اعتماد العروض النهائية.",
      en: "### Proton\n**Proton VPN** and **Proton Mail** consolidated under one privacy suite listing.\n\nDisplayed plans currently use placeholder demo pricing awaiting confirmed offers.",
    },
  },
  attributes: [
    {
      id: "category",
      label: { ar: "الفئة", en: "Category" },
      value: { ar: "الأمان والخصوصية", en: "Security & Privacy" },
    },
    {
      id: "plans",
      label: { ar: "الخدمات المدمجة", en: "Included services" },
      value: { ar: "VPN · Mail", en: "VPN · Mail" },
    },
  ],
  searchTerms: [
    "Proton",
    "Proton VPN",
    "Proton Mail",
    "بروتون",
    "بروتون في بي إن",
    "proton-vpn",
    "proton-mail",
  ],
  featured: true,
  order: 69,
};
