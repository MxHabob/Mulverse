import { mulverse } from "@mulverse/content/company";
import { getPublicPosts } from "#lib/api/platform.js";
import { siteConfig } from "#lib/app/config/site.js";
import type { RequestHandler } from "./$types";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export const GET: RequestHandler = async () => {
  const posts = await getPublicPosts();
  const lastBuildDate =
    posts.length > 0
      ? new Date(
          posts[0].updated_at || posts[0].published_at || posts[0].created_at,
        ).toUTCString()
      : new Date().toUTCString();

  const items = posts
    .map((post) => {
      const link = new URL(`/m/${post.slug}`, siteConfig.url).href;
      const pubDate = new Date(
        post.published_at || post.created_at,
      ).toUTCString();
      const desc = post.excerpt_en || post.subtitle_en || post.title_en;
      return `    <item>
      <title>${escapeXml(post.title_en)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${escapeXml(pubDate)}</pubDate>
      <category>${escapeXml(post.post_type)}</category>
      <description>${escapeXml(desc)}</description>
    </item>`;
    })
    .join("\n");

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(siteConfig.name)} Media Center</title>
    <link>${escapeXml(new URL("/m", siteConfig.url).href)}</link>
    <description>${escapeXml(mulverse.description)}</description>
    <language>en-us</language>
    <lastBuildDate>${escapeXml(lastBuildDate)}</lastBuildDate>
    <atom:link href="${escapeXml(new URL("/m/rss.xml", siteConfig.url).href)}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;

  return new Response(rss, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=1800, s-maxage=3600",
    },
  });
};
