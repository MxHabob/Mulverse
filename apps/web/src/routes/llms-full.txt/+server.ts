import { mulverse } from "@mulverse/content/company";
import people from "@mulverse/content/people";
import { projects } from "@mulverse/content/projects";
import { getPublicPosts } from "#lib/api/platform.js";
import { siteConfig } from "#lib/app/config/site.js";
import type { RequestHandler } from "./$types";

export const prerender = false;

export const GET: RequestHandler = async () => {
  const posts = await getPublicPosts().catch(() => []);

  const servicesSection = mulverse.services
    .map((svc) => {
      const opts = svc.options
        .map((o) => `  - **${o.title}**: ${o.description}`)
        .join("\n");
      return `### ${svc.label}: ${svc.title}\n${svc.description}\n${opts}`;
    })
    .join("\n\n");

  const productsSection = projects
    .map((p) => {
      const features = p.features
        .map((f) => `  - **${f.title}**: ${f.description}`)
        .join("\n");
      return `### ${p.title} (${p.category})
- URL: ${siteConfig.url}/p/${p.id}
- Arabic URL: ${siteConfig.url}/ar/p/${p.id}
- Platforms: ${p.platforms.join(", ")}
${p.liveLink ? `- Live Product: ${p.liveLink}\n` : ""}- Summary: ${p.summary}
- Vision: ${p.vision}
- Story: ${p.story}
- Key Capabilities:
${features}`;
    })
    .join("\n\n");

  const postsSection =
    posts.length > 0
      ? posts
          .map((post) => {
            const date = post.published_at || post.created_at;
            return `- [${post.title_en}](${siteConfig.url}/m/${post.slug}) (${post.post_type}, ${date.slice(0, 10)}): ${post.excerpt_en || post.subtitle_en || ""}`;
          })
          .join("\n")
      : "No public editorial posts currently indexed.";

  const content = `# ${siteConfig.name} (${siteConfig.nameAr}) — Comprehensive Public Index

> ${siteConfig.promise}
> ${siteConfig.essence}

## Identity & Leadership

- Brand Name: ${siteConfig.name} / ${siteConfig.nameAr}
- Canonical Website: ${siteConfig.url}
- Vision: ${siteConfig.vision}
- Mission: ${siteConfig.mission}
- Overview: ${mulverse.description}
- About: ${mulverse.aboutDescription}
- Founder: ${people.founder.profile.name} (${people.founder.profile.role})
- Contact: ${mulverse.contact.generalEmail} (General), ${mulverse.contact.businessEmail} (Business)
- Official Channels: ${mulverse.socialLinks.map((s) => `${s.name}: ${s.url}`).join(" | ")}

## Core Capabilities

${servicesSection}

## Products & Ventures

${productsSection}

## Publications, News & Research

${postsSection}
`;

  return new Response(content, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=1800, s-maxage=3600",
    },
  });
};
