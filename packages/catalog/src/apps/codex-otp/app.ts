import type { AppInfo } from "../../shared/types.js";

export const appInfo: AppInfo = {
  id: "codex-otp",
  slug: "codex-otp",
  aliases: ["codex-verify-phone", "gpt-otp", "openai-otp"],
  name: {
    ar: "Codex / GPT OTP",
    en: "Codex / GPT OTP",
  },
  description: {
    ar: "أرقام تحقق وتفعيل فوري (OTP) مخصصة لتفعيل حسابات Codex و OpenAI و ChatGPT.",
    en: "Dedicated phone verification numbers (OTP) for activating Codex, OpenAI, and ChatGPT accounts.",
  },
  categoryId: "productivity",
  status: "active",
  brand: {
    monogram: "OT",
    background: "#0d2922",
    foreground: "#10A37F",
  },
  searchTerms: [
    "codex otp",
    "gpt otp",
    "codex verify phone",
    "otp",
    "تفعيل رقم",
    "كود تحقق",
  ],
  featured: false,
  order: 167,
};
