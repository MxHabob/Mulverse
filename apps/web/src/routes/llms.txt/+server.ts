import { mulverse } from "@mulverse/content/company";
import { projects } from "@mulverse/content/projects";
import { getPublicPostsPaginated } from "#lib/api/platform.js";
import { siteConfig } from "#lib/app/config/site.js";
import type { RequestHandler } from "./$types";

export const prerender = false;

export const GET: RequestHandler = async ({ fetch }) => {
  const recentPosts = await getPublicPostsPaginated(
    { page: 1, per_page: 20 },
    fetch,
  ).catch(() => ({ items: [] }));

  const productLines = projects
    .map(
      (p) =>
        `- [${p.title}](${siteConfig.url}/p/${p.id}): ${p.category} — ${p.summary}`,
    )
    .join("\n");

  const postLines = recentPosts.items
    .map(
      (post) =>
        `- [${post.title_en}](${siteConfig.url}/m/${post.slug}) (${post.post_type}): ${post.excerpt_en || post.subtitle_en || post.title_en}`,
    )
    .join("\n");

  const content = `# ${siteConfig.name} (${siteConfig.nameAr})

> ${siteConfig.promise} ${mulverse.description}

- Website: ${siteConfig.url}
- Languages: English & Arabic (switchable via site locale)
- Vision: ${siteConfig.vision}
- Mission: ${siteConfig.mission}
- Brand Essence: ${siteConfig.essence}
- General Contact: ${mulverse.contact.generalEmail}
- Business Contact: ${mulverse.contact.businessEmail}

## Company & Architecture

- [About MULVERSE](${siteConfig.url}/c/about): Company overview, leadership, and product philosophy.
- [Vision & Strategy](${siteConfig.url}/c/vision): Unified multi-product fabric, local-first resilience, and applied AI.
- [Security & Trust](${siteConfig.url}/c/security): Ed25519 cryptographic licensing, zero-trust RBAC, and sovereign readiness.
- [Careers](${siteConfig.url}/c/careers): Open engineering, AI, and product roles.
- [Contact & Partnerships](${siteConfig.url}/c/contact): Direct business and general inquiry channels.

## Products & Ventures

${productLines}

## Research & Media Center

- [Research & R&D](${siteConfig.url}/r): Applied AI, systems engineering, and research publications.
- [Media Center](${siteConfig.url}/m): Newsroom, engineering articles, and announcements.
- [Press Kit](${siteConfig.url}/m/press): Official logos, palette, and brand resources.
- [Media RSS Feed](${siteConfig.url}/m/rss.xml): Machine-readable RSS 2.0 feed.
- [Full Content Index](${siteConfig.url}/llms-full.txt): Extended structured overview of MULVERSE products and publications.
${postLines ? `\n### Recent Publications\n\n${postLines}\n` : ""}`;

  return new Response(content, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=1800, s-maxage=3600",
    },
  });
};
