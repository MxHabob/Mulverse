import { defineConfig } from "@inlang/paraglide-js";

export default defineConfig({
  strategy: ["url", "cookie", "preferredLanguage", "baseLocale"],
});
