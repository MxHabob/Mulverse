import { getText } from "@mulverse/catalog";
import { hasAppOrderableOffer } from "#lib/catalog-helpers.js";
import { defaultStoreOrderConfig } from "#lib/config/order-config.js";
import {
  buildCanonicalUrl,
  STORE_OG_IMAGE_PATH,
} from "#lib/config/site-config.js";
import {
  getStoreSiteOrigin,
  isCommercialProductionEnvironment,
  resolveActiveStoreCatalog,
} from "#lib/server/store-mode.js";
import type { RequestHandler } from "./$types";

const PUBLIC_STORE_PATHS = [
  { path: "/", changefreq: "daily", priority: "1.0" },
  { path: "/catalog", changefreq: "daily", priority: "0.9" },
  { path: "/how-to-order", changefreq: "monthly", priority: "0.6" },
  { path: "/warranty", changefreq: "monthly", priority: "0.6" },
  { path: "/terms", changefreq: "monthly", priority: "0.5" },
  { path: "/privacy", changefreq: "monthly", priority: "0.5" },
] as const;

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export const GET: RequestHandler = async ({ url, request }) => {
  const isProd = isCommercialProductionEnvironment();
  const origin = getStoreSiteOrigin(url.origin);
  const ogImageUrl = buildCanonicalUrl(origin, STORE_OG_IMAGE_PATH);
  const imageTitle = `${getText(defaultStoreOrderConfig.whatsapp.businessName, "ar")} — ${getText(defaultStoreOrderConfig.whatsapp.businessName, "en")}`;

  const resolved = await resolveActiveStoreCatalog({
    hostname: url.hostname,
    headers: request.headers,
  }).catch(() => null);

  const lastmod = (resolved?.syncedAt ?? new Date().toISOString()).slice(0, 10);
  const entries: string[] = [];

  for (const item of PUBLIC_STORE_PATHS) {
    const loc = buildCanonicalUrl(origin, item.path);
    const includeImage = item.path === "/" || item.path === "/catalog";
    entries.push(
      [
        "  <url>",
        `    <loc>${escapeXml(loc)}</loc>`,
        `    <lastmod>${lastmod}</lastmod>`,
        `    <changefreq>${item.changefreq}</changefreq>`,
        `    <priority>${item.priority}</priority>`,
        ...(includeImage
          ? [
              "    <image:image>",
              `      <image:loc>${escapeXml(ogImageUrl)}</image:loc>`,
              `      <image:title>${escapeXml(imageTitle)}</image:title>`,
              "    </image:image>",
            ]
          : []),
        "  </url>",
      ].join("\n"),
    );
  }

  if (resolved && !resolved.isCatalogUnavailable) {
    const activeApps = resolved.catalog.apps.filter(
      (app) => app.status === "active" && hasAppOrderableOffer(app),
    );
    const usedCategories = new Set(activeApps.map((app) => app.categoryId));

    for (const category of resolved.catalog.categories) {
      if (!usedCategories.has(category.id)) continue;
      const loc = `${origin}/catalog?category=${encodeURIComponent(category.id)}`;
      entries.push(
        [
          "  <url>",
          `    <loc>${escapeXml(loc)}</loc>`,
          `    <lastmod>${lastmod}</lastmod>`,
          "    <changefreq>daily</changefreq>",
          "    <priority>0.8</priority>",
          "  </url>",
        ].join("\n"),
      );
    }

    for (const app of activeApps) {
      const loc = `${origin}/catalog?app=${encodeURIComponent(app.slug)}`;
      entries.push(
        [
          "  <url>",
          `    <loc>${escapeXml(loc)}</loc>`,
          `    <lastmod>${lastmod}</lastmod>`,
          "    <changefreq>daily</changefreq>",
          "    <priority>0.75</priority>",
          "  </url>",
        ].join("\n"),
      );
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${entries.join("\n")}\n</urlset>\n`;

  return new Response(xml, {
    headers: {
      "content-type": "application/xml; charset=utf-8",
      "cache-control": isProd
        ? "public, max-age=1800, s-maxage=3600, stale-while-revalidate=86400"
        : "no-store",
      ...(isProd ? {} : { "x-robots-tag": "noindex, nofollow" }),
    },
  });
};
