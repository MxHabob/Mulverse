<script lang="ts">
import type { ResolvedStoreSeo } from "#lib/seo/resolve-route-seo.js";
import { buildJsonLdScriptTag } from "#lib/seo/structured-data.js";

type Props = ResolvedStoreSeo;

let {
  title,
  description,
  siteName,
  canonicalUrl,
  ogUrl,
  ogType,
  image,
  imageWidth,
  imageHeight,
  imageAlt,
  localeCode,
  alternateLocaleCode,
  robots,
  keywords,
  jsonLd,
}: Props = $props();

const jsonLdScript = $derived(jsonLd ? buildJsonLdScriptTag(jsonLd) : "");
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<meta name="robots" content={robots} />
	<meta name="keywords" content={keywords} />
	<meta name="application-name" content={siteName} />
	<link rel="canonical" href={canonicalUrl} />

	<!-- Open Graph -->
	<meta property="og:type" content={ogType} />
	<meta property="og:site_name" content={siteName} />
	<meta property="og:url" content={ogUrl} />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:image" content={image} />
	<meta property="og:image:secure_url" content={image} />
	<meta property="og:image:type" content="image/png" />
	<meta property="og:image:width" content={String(imageWidth)} />
	<meta property="og:image:height" content={String(imageHeight)} />
	<meta property="og:image:alt" content={imageAlt} />
	<meta property="og:locale" content={localeCode} />
	<meta property="og:locale:alternate" content={alternateLocaleCode} />

	<!-- Twitter / X -->
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content={title} />
	<meta name="twitter:description" content={description} />
	<meta name="twitter:image" content={image} />
	<meta name="twitter:image:alt" content={imageAlt} />

	{#if jsonLdScript}
		{@html jsonLdScript}
	{/if}
</svelte:head>
