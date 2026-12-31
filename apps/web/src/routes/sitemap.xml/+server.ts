import { projects } from "@mulverse/content/projects";
import { getPublicJobs, getPublicPosts } from "#lib/api/platform.js";
import { localizePath, toAbsoluteUrl } from "#lib/seo/schema.js";
import type { RequestHandler } from "./$types";

export const prerender = false;

type SitemapEntry = {
  path: string;
  lastmod?: string;
  changefreq?: "daily" | "weekly" | "monthly";
  priority?: string;
};

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function formatDate(iso: string | null | undefined): string | undefined {
  if (!iso) return undefined;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return undefined;
  return d.toISOString();
}

export const GET: RequestHandler = async () => {
  const staticEntries: SitemapEntry[] = [
    { path: "/", changefreq: "weekly", priority: "1.0" },
    { path: "/p", changefreq: "weekly", priority: "0.9" },
    { path: "/r", changefreq: "weekly", priority: "0.9" },
    { path: "/m", changefreq: "daily", priority: "0.9" },
    { path: "/m/press", changefreq: "monthly", priority: "0.7" },
    { path: "/c/about", changefreq: "monthly", priority: "0.8" },
    { path: "/c/vision", changefreq: "monthly", priority: "0.8" },
    { path: "/c/security", changefreq: "monthly", priority: "0.8" },
    { path: "/c/careers", changefreq: "weekly", priority: "0.8" },
    { path: "/c/contact", changefreq: "monthly", priority: "0.7" },
    ...projects.flatMap((product): SitemapEntry[] => [
      {
        path: `/p/${product.id}`,
        changefreq: "weekly",
        priority: "0.9",
      },
      {
        path: `/p/${product.id}/terms`,
        changefreq: "monthly",
        priority: "0.4",
      },
      {
        path: `/p/${product.id}/privacy`,
        changefreq: "monthly",
        priority: "0.4",
      },
    ]),
  ];

  const [postsResult, jobsResult] = await Promise.allSettled([
    getPublicPosts(),
    getPublicJobs(),
  ]);

  const dynamicEntries: SitemapEntry[] = [];

  if (postsResult.status === "fulfilled") {
    for (const post of postsResult.value) {
      dynamicEntries.push({
        path: `/m/${post.slug}`,
        lastmod: formatDate(post.updated_at || post.published_at || post.created_at),
        changefreq: "weekly",
        priority: post.post_type === "research" ? "0.85" : "0.8",
      });
    }
  }

  if (jobsResult.status === "fulfilled") {
    for (const job of jobsResult.value) {
      dynamicEntries.push({
        path: `/c/careers/${job.slug}`,
        lastmod: formatDate(job.updated_at || job.published_at || job.created_at),
        changefreq: "weekly",
        priority: "0.7",
      });
    }
  }

  const allEntries = [...staticEntries, ...dynamicEntries];

  const urlBlocks = allEntries.flatMap((entry) => {
    const enHref = toAbsoluteUrl(localizePath(entry.path, "en"));
    const arHref = toAbsoluteUrl(localizePath(entry.path, "ar"));
    const alternates = [
      `    <xhtml:link rel="alternate" hreflang="en" href="${escapeXml(enHref)}" />`,
      `    <xhtml:link rel="alternate" hreflang="ar" href="${escapeXml(arHref)}" />`,
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(enHref)}" />`,
    ].join("\n");

    const meta = [
      entry.lastmod ? `    <lastmod>${escapeXml(entry.lastmod)}</lastmod>` : "",
      entry.changefreq
        ? `    <changefreq>${entry.changefreq}</changefreq>`
        : "",
      entry.priority ? `    <priority>${entry.priority}</priority>` : "",
    ]
      .filter(Boolean)
      .join("\n");

    return [enHref, arHref].map(
      (loc) =>
        `  <url>\n    <loc>${escapeXml(loc)}</loc>\n${alternates}${meta ? `\n${meta}` : ""}\n  </url>`,
    );
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urlBlocks.join("\n")}
</urlset>
`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=1800, s-maxage=3600",
    },
  });
};
