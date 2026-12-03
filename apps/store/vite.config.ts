import { existsSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { paraglideVitePlugin } from "@inlang/paraglide-js";
import adapter from "@sveltejs/adapter-vercel";
import { sveltekit } from "@sveltejs/kit/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, type Plugin } from "vite";

/**
 * Ensures apps/store serves its dynamic /robots.txt route instead of the shared
 * robots.txt inside content/src/products/assets.
 */
function storeDynamicRobotsPlugin(): Plugin {
  return {
    name: "store-dynamic-robots",
    enforce: "post",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if ((req.url ?? "").split("?")[0] === "/robots.txt") {
          res.statusCode = 200;
          res.setHeader("Content-Type", "text/plain; charset=utf-8");
          res.end("User-agent: *\nDisallow: /\n");
          return;
        }
        next();
      });
    },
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
  plugins: [
    tailwindcss(),
    sveltekit({
      compilerOptions: {
        runes: true,
      },
      files: {
        assets: "../../content/src/products/assets",
      },
      adapter: adapter(),
    }),
    paraglideVitePlugin({
      project: "./project.inlang",
      outdir: "./src/lib/paraglide",
      strategy: ["cookie", "baseLocale"],
      emitTsDeclarations: true,
    }),
    storeDynamicRobotsPlugin(),
  ],
});
