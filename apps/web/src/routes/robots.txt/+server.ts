import { siteConfig } from "#lib/app/config/site.js";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = () =>
  new Response(
    `User-agent: *\nAllow: /\n\nSitemap: ${siteConfig.url}/sitemap.xml\n`,
    {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
      },
    },
  );
