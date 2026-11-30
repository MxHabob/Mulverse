import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "1password",
  slug: "1password",
  name: {
    ar: "1Password",
    en: "1Password",
  },
  description: {
    ar: "إدارة كلمات مرور آمنة ومفاتيح دخول للمؤسسات والأفراد.",
    en: "Secure password and passkey management.",
  },
  categoryId: "security",
  status: "active",
  brand: {
    monogram: "1",
    background: "#101828",
    foreground: "#0A7CFF",
  },
  details: {
    format: "markdown",
    content: {
      ar: "### 1Password\nإدارة كلمات مرور آمنة ومفاتيح دخول للمؤسسات والأفراد.\n\nخدمة عالمية حقيقية ومشهورة متاحة للاشتراك.",
      en: "### 1Password\nSecure password and passkey management.\n\nA globally recognized service available for subscription.",
    },
  },
  searchTerms: ["1Password", "1Password", "1password"],
  featured: true,
  order: 68,
};
