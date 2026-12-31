import { existsSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { paraglideVitePlugin } from "@inlang/paraglide-js";
import adapter from "@sveltejs/adapter-vercel";
import { sveltekit } from "@sveltejs/kit/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, type Plugin } from "vite";

/**
 * Ensures apps/web serves its dynamic /robots.txt route instead of the shared
 * static robots.txt inside packages/content/src/projects/assets.
 */
function webDynamicRobotsPlugin(): Plugin {
  return {
    name: "web-dynamic-robots",
    enforce: "post",
    closeBundle() {
      for (const rel of [
        ".svelte-kit/output/client/robots.txt",
        ".vercel/output/static/robots.txt",
      ]) {
        const target = resolve(process.cwd(), rel);
        if (existsSync(target)) {
          rmSync(target, { force: true });
        }
      }
    },
  };
}

export default defineConfig({
  ssr: {
    noExternal: ["gsap"],
  },
  plugins: [
    tailwindcss(),
    sveltekit({
      compilerOptions: {
        // Force runes mode for the project, except for libraries. Can be removed in svelte 6.
        runes: ({ filename }) =>
          filename.split(/[/\\]/).includes("node_modules") ? undefined : true,
      },
      files: {
        assets: "../../packages/content/src/projects/assets",
      },
      adapter: adapter(),
    }),

    paraglideVitePlugin({
      project: "./project.inlang",
      outdir: "./src/lib/paraglide",
      strategy: ["url", "cookie", "preferredLanguage", "baseLocale"],
      emitTsDeclarations: true,
    }),

    webDynamicRobotsPlugin(),
  ],
});
