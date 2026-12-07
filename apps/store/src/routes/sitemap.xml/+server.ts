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
  "/",
  "/catalog",
  "/how-to-order",
  "/warranty",
  "/terms",
  "/privacy",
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
  });

  const lastmod = resolved.syncedAt
    ? new Date(resolved.syncedAt).toISOString().slice(0, 10)
    : undefined;
  const entries: string[] = [];

  for (const path of PUBLIC_STORE_PATHS) {
    const loc = buildCanonicalUrl(origin, path);
    const includeImage = path === "/" || path === "/catalog";
    const pathLastmod = includeImage ? lastmod : undefined;
    entries.push(
      [
        "  <url>",
        `    <loc>${escapeXml(loc)}</loc>`,
        ...(pathLastmod ? [`    <lastmod>${pathLastmod}</lastmod>`] : []),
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

  if (!resolved.isCatalogUnavailable) {
    const activeApps = resolved.catalog.apps.filter(
      (app) => app.status === "active" && hasAppOrderableOffer(app),
    );
    const usedCategories = new Set(activeApps.map((app) => app.categoryId));

    for (const category of resolved.catalog.categories) {
      if (!usedCategories.has(category.id)) continue;
      const path = `/catalog?category=${encodeURIComponent(category.id)}`;
      const loc = buildCanonicalUrl(origin, path);
      entries.push(
        [
          "  <url>",
          `    <loc>${escapeXml(loc)}</loc>`,
          ...(lastmod ? [`    <lastmod>${lastmod}</lastmod>`] : []),
          "  </url>",
        ].join("\n"),
      );
    }

    for (const app of activeApps) {
      const path = `/catalog?app=${encodeURIComponent(app.slug)}`;
      const loc = buildCanonicalUrl(origin, path);
      entries.push(
        [
          "  <url>",
          `    <loc>${escapeXml(loc)}</loc>`,
          ...(lastmod ? [`    <lastmod>${lastmod}</lastmod>`] : []),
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
