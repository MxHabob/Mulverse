export const siteConfig = {
  url: "https://www.mulverse.com",
  name: "MULVERSE",
  nameAr: "مالفيرس",
  legalName:
    (import.meta.env.VITE_COMPANY_LEGAL_NAME as string | undefined)?.trim() ||
    undefined,
  promise: "We build what moves humanity forward.",
  essence: "Progress Through Integrated Innovation.",
  vision: "Limitless Possibilities.",
  mission: "Integrated Innovation.",
  image: "/brand/mulverse-og.png",
  logo: "/brand/mulverse-icon-512.png",
  twitterHandle: "@mulverseco",
  verification: {
    google:
      (import.meta.env.VITE_GSC_VERIFICATION as string | undefined)?.trim() ||
      undefined,
    bing:
      (import.meta.env.VITE_BING_VERIFICATION as string | undefined)?.trim() ||
      "F932195226923CDBE780791D3B551EB1",
  },
} as const;
