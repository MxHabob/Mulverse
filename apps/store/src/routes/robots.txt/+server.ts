import {
  getStoreSiteOrigin,
  isCommercialProductionEnvironment,
} from "#lib/server/store-mode.js";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = ({ url }) => {
  const isProd = isCommercialProductionEnvironment();
  const origin = getStoreSiteOrigin(url.origin);

  const body = isProd
    ? [
        "User-agent: WhatsApp",
        "Allow: /",
        "",
        "User-agent: facebookexternalhit",
        "Allow: /",
        "",
        "User-agent: *",
        "Allow: /",
        "Disallow: /checkout",
        "Disallow: /order",
        "Disallow: /api/",
        `Sitemap: ${origin}/sitemap.xml`,
        "",
      ].join("\n")
    : ["User-agent: *", "Disallow: /", ""].join("\n");

  return new Response(body, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": isProd ? "public, max-age=3600" : "no-store",
    },
  });
};
