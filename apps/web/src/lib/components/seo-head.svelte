<script lang="ts">
import { mulverse } from "@mulverse/content/company";
import { siteConfig } from "#lib/app/config/site.js";
import { getLocale } from "#lib/paraglide/runtime.js";

type Props = {
  title: string;
  description: string;
  path: string;
  image?: string;
  imageAlt?: string;
  themeColor?: string;
  type?: "website" | "article";
  publishedTime?: string | null;
  section?: string | null;
};

let {
  title,
  description,
  path,
  image = siteConfig.image,
  imageAlt = mulverse.name,
  themeColor = "#f5f4f6",
  type = "website",
  publishedTime = null,
  section = null,
}: Props = $props();

let canonicalUrl = $derived(new URL(path, siteConfig.url).href);
let imageUrl = $derived(new URL(image, siteConfig.url).href);
let logoUrl = $derived(new URL(siteConfig.logo, siteConfig.url).href);
let locale = $derived(getLocale() === "ar" ? "ar_AR" : "en_US");
let jsonLdScript = $derived.by(() => {
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${siteConfig.url}/#organization`,
        name: mulverse.name,
        url: siteConfig.url,
        description: mulverse.description,
        logo: {
          "@type": "ImageObject",
          url: logoUrl,
          width: 512,
          height: 512,
        },
        sameAs: mulverse.socialLinks.map((link) => link.url),
      },
      {
        "@type": "WebSite",
        "@id": `${siteConfig.url}/#website`,
        url: siteConfig.url,
        name: mulverse.name,
        publisher: {
          "@id": `${siteConfig.url}/#organization`,
        },
      },
    ],
  };
  const json = JSON.stringify(schema).replace(/</g, "\\u003c");
  return `<script type="application/ld+json">${json}<${"/"}script>`;
});
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<meta name="robots" content="index, follow, max-image-preview:large" />
	<meta name="theme-color" content={themeColor} />
	<link rel="canonical" href={canonicalUrl} />

	<meta property="og:type" content={type} />
	<meta property="og:site_name" content={mulverse.name} />
	{#if type === "article" && publishedTime}
		<meta property="article:published_time" content={publishedTime} />
	{/if}
	{#if type === "article" && section}
		<meta property="article:section" content={section} />
	{/if}
	<link rel="alternate" type="application/rss+xml" title="{mulverse.name} Media Center RSS" href="/m/rss.xml" />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content={canonicalUrl} />
	<meta property="og:image" content={imageUrl} />
	<meta property="og:image:secure_url" content={imageUrl} />
	<meta property="og:image:type" content="image/png" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content={imageAlt} />
	<meta property="og:locale" content={locale} />

	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content={title} />
	<meta name="twitter:description" content={description} />
	<meta name="twitter:image" content={imageUrl} />
	<meta name="twitter:image:alt" content={imageAlt} />

	{@html jsonLdScript}
</svelte:head>
