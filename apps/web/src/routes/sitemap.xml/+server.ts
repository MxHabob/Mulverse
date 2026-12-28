import { projects } from "@mulverse/content/projects";
import { siteConfig } from "#lib/app/config/site.js";
import type { RequestHandler } from "./$types";

export const prerender = true;

const paths = [
  "/",
  "/r",
  "/c",
  "/c/about",
  "/c/vision",
  "/c/security",
  "/c/careers",
  "/c/contact",
  "/m",
  "/m/press",
  "/p",
  ...projects.flatMap((product) => [
    `/p/${product.id}`,
    `/p/${product.id}/terms`,
    `/p/${product.id}/privacy`,
  ]),
];

export const GET: RequestHandler = () => {
  const urls = paths
    .map(
      (path) => `\t<url><loc>${new URL(path, siteConfig.url).href}</loc></url>`,
    )
    .join("\n");

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
      },
    },
  );
};
