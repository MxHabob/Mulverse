import {
  getStoreSiteOrigin,
  isCommercialProductionEnvironment,
} from "#lib/server/store-mode.js";
import type { RequestHandler } from "./$types";

const PUBLIC_STORE_PATHS = [
  "/",
  "/catalog",
  "/how-to-order",
  "/warranty",
  "/terms",
  "/privacy",
] as const;

export const GET: RequestHandler = ({ url }) => {
  const isProd = isCommercialProductionEnvironment();
  const origin = getStoreSiteOrigin(url.origin);

  const urls = PUBLIC_STORE_PATHS.map(
    (path) =>
      `  <url>\n    <loc>${origin}${path}</loc>\n    <changefreq>${path === "/" || path === "/catalog" ? "weekly" : "monthly"}</changefreq>\n    <priority>${path === "/" ? "1.0" : path === "/catalog" ? "0.9" : "0.6"}</priority>\n  </url>`,
  ).join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;

  return new Response(xml, {
    headers: {
      "content-type": "application/xml; charset=utf-8",
      "cache-control": isProd ? "public, max-age=3600" : "no-store",
      ...(isProd ? {} : { "x-robots-tag": "noindex, nofollow" }),
    },
  });
};
