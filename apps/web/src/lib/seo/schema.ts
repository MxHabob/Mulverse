import { mulverse } from "@mulverse/content/company";
import people from "@mulverse/content/people";
import type { ProjectContent, ProjectPlatform } from "@mulverse/content/projects";
import type { EditorialPost, JobPosting } from "@mulverse/sdk";
import { siteConfig } from "#lib/app/config/site.js";

export type BreadcrumbItem = {
  name: string;
  path: string;
};

export function toAbsoluteUrl(pathOrUrl: string): string {
  return new URL(pathOrUrl, siteConfig.url).href;
}

export function localizePath(path: string, locale: "en" | "ar"): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  if (locale === "en") return normalized;
  return normalized === "/" ? "/ar" : `/ar${normalized}`;
}

export function buildOrganizationSchema(): Record<string, unknown> {
  const sameAs = mulverse.socialLinks
    .map((link) => link.url)
    .filter((url) => !url.startsWith(siteConfig.url));

  return {
    "@type": "Organization",
    "@id": `${siteConfig.url}/#organization`,
    name: siteConfig.name,
    alternateName: siteConfig.nameAr,
    ...(siteConfig.legalName ? { legalName: siteConfig.legalName } : {}),
    url: siteConfig.url,
    description: mulverse.description,
    slogan: siteConfig.promise,
    email: mulverse.contact.generalEmail,
    logo: {
      "@type": "ImageObject",
      url: toAbsoluteUrl(siteConfig.logo),
      width: 512,
      height: 512,
    },
    image: toAbsoluteUrl(siteConfig.image),
    founder: {
      "@id": `${siteConfig.url}/#founder`,
    },
    contactPoint: [
      {
        "@type": "ContactPoint",
        contactType: "customer support",
        email: mulverse.contact.generalEmail,
        availableLanguage: ["English", "Arabic"],
      },
      {
        "@type": "ContactPoint",
        contactType: "sales",
        email: mulverse.contact.businessEmail,
        availableLanguage: ["English", "Arabic"],
      },
    ],
    knowsAbout: [
      "Enterprise Software",
      "Applied Artificial Intelligence",
      "Deepfake and Media Authentication",
      "Distributed Systems",
      "Cryptographic Licensing",
      "Enterprise Resource Planning",
      "Travel Technology",
      "Healthcare Communication",
    ],
    sameAs,
  };
}

export function buildFounderPersonSchema(): Record<string, unknown> {
  const founder = people.founder;
  const sameAs = [
    founder.links.linkedin,
    founder.links.github,
    founder.links.twitter,
    founder.links.instagram,
    founder.links.website,
  ].filter(Boolean);

  return {
    "@type": "Person",
    "@id": `${siteConfig.url}/#founder`,
    name: founder.profile.name,
    jobTitle: founder.profile.role,
    worksFor: {
      "@id": `${siteConfig.url}/#organization`,
    },
    ...(sameAs.length > 0 ? { sameAs } : {}),
  };
}

export function buildWebSiteSchema(): Record<string, unknown> {
  return {
    "@type": "WebSite",
    "@id": `${siteConfig.url}/#website`,
    url: siteConfig.url,
    name: siteConfig.name,
    alternateName: siteConfig.nameAr,
    description: mulverse.description,
    inLanguage: ["en", "ar"],
    publisher: {
      "@id": `${siteConfig.url}/#organization`,
    },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${siteConfig.url}/m?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export function buildBreadcrumbSchema(
  items: BreadcrumbItem[],
  locale: "en" | "ar",
  pageUrl: string,
): Record<string, unknown> {
  return {
    "@type": "BreadcrumbList",
    "@id": `${pageUrl}#breadcrumb`,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: toAbsoluteUrl(localizePath(item.path, locale)),
    })),
  };
}

export function buildWebPageSchema(params: {
  type?: "WebPage" | "AboutPage" | "CollectionPage" | "ContactPage";
  url: string;
  name: string;
  description: string;
  locale: "en" | "ar";
  hasBreadcrumb?: boolean;
}): Record<string, unknown> {
  return {
    "@type": params.type ?? "WebPage",
    "@id": `${params.url}#webpage`,
    url: params.url,
    name: params.name,
    description: params.description,
    inLanguage: params.locale,
    isPartOf: {
      "@id": `${siteConfig.url}/#website`,
    },
    about: {
      "@id": `${siteConfig.url}/#organization`,
    },
    ...(params.hasBreadcrumb
      ? { breadcrumb: { "@id": `${params.url}#breadcrumb` } }
      : {}),
  };
}

function mapPlatformsToOS(platforms: ProjectPlatform[]): string {
  const mapped = new Set<string>();
  for (const p of platforms) {
    if (p === "Web") mapped.add("Web");
    if (p === "Desktop") {
      mapped.add("Windows");
      mapped.add("macOS");
      mapped.add("Linux");
    }
    if (p === "Mobile") {
      mapped.add("iOS");
      mapped.add("Android");
    }
  }
  return Array.from(mapped).join(", ");
}

export function buildSoftwareApplicationSchema(
  project: ProjectContent,
  localized: {
    title: string;
    category: string;
    summary: string;
    image: string;
  },
  locale: "en" | "ar",
): Record<string, unknown> {
  const appUrl = toAbsoluteUrl(localizePath(`/p/${project.id}`, locale));
  return {
    "@type": "SoftwareApplication",
    "@id": `${appUrl}#software`,
    name: localized.title,
    applicationCategory: localized.category,
    operatingSystem: mapPlatformsToOS(project.platforms),
    description: localized.summary,
    url: project.liveLink || appUrl,
    mainEntityOfPage: appUrl,
    image: toAbsoluteUrl(localized.image),
    inLanguage: ["en", "ar"],
    creator: {
      "@id": `${siteConfig.url}/#organization`,
    },
    publisher: {
      "@id": `${siteConfig.url}/#organization`,
    },
  };
}

export function buildArticleSchema(
  post: EditorialPost,
  params: {
    url: string;
    title: string;
    description: string;
    imageUrl: string;
    section?: string | null;
    keywords?: string[];
    locale: "en" | "ar";
  },
): Record<string, unknown> {
  const schemaType =
    post.post_type === "research"
      ? "ScholarlyArticle"
      : post.post_type === "press" || post.post_type === "news"
        ? "NewsArticle"
        : "Article";

  return {
    "@type": schemaType,
    "@id": `${params.url}#article`,
    headline: params.title,
    description: params.description,
    url: params.url,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${params.url}#webpage`,
    },
    image: [params.imageUrl],
    datePublished: post.published_at || post.created_at,
    dateModified: post.updated_at || post.published_at || post.created_at,
    inLanguage: params.locale,
    ...(params.section ? { articleSection: params.section } : {}),
    ...(params.keywords && params.keywords.length > 0
      ? { keywords: params.keywords.join(", ") }
      : {}),
    author: {
      "@id": `${siteConfig.url}/#organization`,
    },
    publisher: {
      "@id": `${siteConfig.url}/#organization`,
    },
  };
}

export function buildJobPostingSchema(
  job: JobPosting,
  locale: "en" | "ar",
): Record<string, unknown> {
  const isAr = locale === "ar";
  const url = toAbsoluteUrl(localizePath(`/c/careers/${job.slug}`, locale));
  const employmentTypeMap: Record<string, string> = {
    full_time: "FULL_TIME",
    part_time: "PART_TIME",
    contract: "CONTRACTOR",
    internship: "INTERN",
  };

  return {
    "@type": "JobPosting",
    "@id": `${url}#job`,
    title: isAr ? job.title_ar : job.title_en,
    description: isAr ? job.summary_ar : job.summary_en,
    datePosted: job.published_at || job.created_at,
    employmentType:
      employmentTypeMap[job.employment_type.toLowerCase()] ?? "FULL_TIME",
    ...(job.work_mode === "remote" ? { jobLocationType: "TELECOMMUTE" } : {}),
    hiringOrganization: {
      "@id": `${siteConfig.url}/#organization`,
    },
    url,
  };
}
