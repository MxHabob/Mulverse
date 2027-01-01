<script lang="ts">
import { siteConfig } from "#lib/app/config/site.js";
import { getLocale } from "#lib/paraglide/runtime.js";
import {
  type BreadcrumbItem,
  buildBreadcrumbSchema,
  buildOrganizationSchema,
  buildWebPageSchema,
  buildWebSiteSchema,
  localizePath,
  toAbsoluteUrl,
} from "#lib/seo/schema.js";

type Props = {
  title: string;
  description: string;
  path: string;
  image?: string;
  imageAlt?: string;
  themeColor?: string;
  type?: "website" | "article";
  pageType?: "WebPage" | "AboutPage" | "CollectionPage" | "ContactPage";
  publishedTime?: string | null;
  modifiedTime?: string | null;
  section?: string | null;
  keywords?: string[];
  noindex?: boolean;
  breadcrumbs?: BreadcrumbItem[];
  extraSchemas?: Record<string, unknown>[];
  localizedUrls?: boolean;
};

let {
  title,
  description,
  path,
  image = siteConfig.image,
  imageAlt = siteConfig.name,
  themeColor = "#f5f4f6",
  type = "website",
  pageType = "WebPage",
  publishedTime = null,
  modifiedTime = null,
  section = null,
  keywords = [],
  noindex = false,
  breadcrumbs = [],
  extraSchemas = [],
  localizedUrls = false,
}: Props = $props();

let currentLocale = $derived<"en" | "ar">(
  getLocale() === "ar" ? "ar" : "en",
);
let canonicalPath = $derived(
  localizedUrls ? localizePath(path, currentLocale) : path,
);
let canonicalUrl = $derived(toAbsoluteUrl(canonicalPath));
let enUrl = $derived(toAbsoluteUrl(localizePath(path, "en")));
let arUrl = $derived(toAbsoluteUrl(localizePath(path, "ar")));
let imageUrl = $derived(toAbsoluteUrl(image));
let isDefaultOgImage = $derived(image === siteConfig.image);
let ogLocale = $derived(currentLocale === "ar" ? "ar_AR" : "en_US");
let ogLocaleAlternate = $derived(currentLocale === "ar" ? "en_US" : "ar_AR");
let robotsContent = $derived(
  noindex
    ? "noindex, nofollow"
    : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
);

let jsonLdScript = $derived.by(() => {
  if (noindex) return "";

  const graph: Record<string, unknown>[] = [
    buildOrganizationSchema(),
    buildWebSiteSchema(),
    buildWebPageSchema({
      type: pageType,
      url: canonicalUrl,
      name: title,
      description,
      locale: currentLocale,
      hasBreadcrumb: breadcrumbs.length > 0,
    }),
  ];

  if (breadcrumbs.length > 0) {
    graph.push(buildBreadcrumbSchema(breadcrumbs, currentLocale, canonicalUrl));
  }

  for (const extra of extraSchemas) {
    graph.push(extra);
  }

  const schema = {
    "@context": "https://schema.org",
    "@graph": graph,
  };
  const json = JSON.stringify(schema).replace(/</g, "\\u003c");
  return `<script type="application/ld+json">${json}<${"/"}script>`;
});
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<meta name="robots" content={robotsContent} />
	<meta name="theme-color" content={themeColor} />
	{#if !noindex}
		<link rel="canonical" href={canonicalUrl} />
		{#if localizedUrls}
			<link rel="alternate" hreflang="en" href={enUrl} />
			<link rel="alternate" hreflang="ar" href={arUrl} />
			<link rel="alternate" hreflang="x-default" href={enUrl} />
		{/if}
	{/if}

	{#if siteConfig.verification.google}
		<meta name="google-site-verification" content={siteConfig.verification.google} />
	{/if}
	{#if siteConfig.verification.bing}
		<meta name="msvalidate.01" content={siteConfig.verification.bing} />
	{/if}

	<link rel="alternate" type="application/rss+xml" title="{siteConfig.name} Media Center RSS" href="/m/rss.xml" />

	<meta property="og:type" content={type} />
	<meta property="og:site_name" content={siteConfig.name} />
	{#if type === "article" && publishedTime}
		<meta property="article:published_time" content={publishedTime} />
	{/if}
	{#if type === "article" && modifiedTime}
		<meta property="article:modified_time" content={modifiedTime} />
	{/if}
	{#if type === "article" && section}
		<meta property="article:section" content={section} />
	{/if}
	{#if type === "article" && keywords.length > 0}
		<meta property="article:tag" content={keywords.join(", ")} />
	{/if}
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content={canonicalUrl} />
	<meta property="og:image" content={imageUrl} />
	<meta property="og:image:secure_url" content={imageUrl} />
	{#if isDefaultOgImage}
		<meta property="og:image:type" content="image/png" />
		<meta property="og:image:width" content="1200" />
		<meta property="og:image:height" content="630" />
	{/if}
	<meta property="og:image:alt" content={imageAlt} />
	<meta property="og:locale" content={ogLocale} />
	<meta property="og:locale:alternate" content={ogLocaleAlternate} />

	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:site" content={siteConfig.twitterHandle} />
	<meta name="twitter:title" content={title} />
	<meta name="twitter:description" content={description} />
	<meta name="twitter:image" content={imageUrl} />
	<meta name="twitter:image:alt" content={imageAlt} />

	{#if jsonLdScript}
		{@html jsonLdScript}
	{/if}
</svelte:head>
