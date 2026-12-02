import path from "node:path";
import { fileURLToPath } from "node:url";
import { paraglideVitePlugin } from "@inlang/paraglide-js";
import adapter from "@sveltejs/adapter-vercel";
import { sveltekit } from "@sveltejs/kit/vite";
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [
    tailwindcss(),
    sveltekit({
      adapter: adapter(),
      files: {
        assets: "public",
      },
      preprocess: vitePreprocess(),
      compilerOptions: {
        runes: true,
      },
    }),
    paraglideVitePlugin({
      project: path.resolve(__dirname, "../web/project.inlang"),
      outdir: path.resolve(__dirname, "src/lib/paraglide"),
      strategy: ["cookie", "preferredLanguage", "baseLocale"],
      emitTsDeclarations: true,
    }),
  ],
});
