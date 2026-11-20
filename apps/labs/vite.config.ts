import path from "node:path";
import { fileURLToPath } from "node:url";
import { paraglideVitePlugin } from "@inlang/paraglide-js";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import glsl from "vite-plugin-glsl";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  base: "./",
  plugins: [
    react({
      // @ts-expect-error babel config is supported at runtime
      babel: {
        plugins: ["babel-plugin-react-compiler"],
      },
    }),
    glsl(),
    tailwindcss(),
    paraglideVitePlugin({
      project: path.resolve(__dirname, "../web/project.inlang"),
      outdir: path.resolve(__dirname, "src/lib/paraglide"),
      strategy: ["cookie", "preferredLanguage", "baseLocale"],
      emitTsDeclarations: true,
    }),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
});
