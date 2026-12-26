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
  robots,
  jsonLd,
}: Props = $props();

const jsonLdScript = $derived(jsonLd ? buildJsonLdScriptTag(jsonLd) : "");
const ogImageType = $derived(
  image && /\.(jpe?g)(?:\?|$)/i.test(image) ? "image/jpeg" : "image/png",
);
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<meta name="robots" content={robots} />
	<meta name="application-name" content={siteName} />
	<link rel="canonical" href={canonicalUrl} />

	<!-- Open Graph -->
	<meta property="og:type" content={ogType} />
	<meta property="og:site_name" content={siteName} />
	<meta property="og:url" content={ogUrl} />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	{#if image}
		<meta property="og:image" content={image} />
		<meta property="og:image:secure_url" content={image} />
		<meta property="og:image:type" content={ogImageType} />
		{#if imageWidth}
			<meta property="og:image:width" content={String(imageWidth)} />
		{/if}
		{#if imageHeight}
			<meta property="og:image:height" content={String(imageHeight)} />
		{/if}
		{#if imageAlt}
			<meta property="og:image:alt" content={imageAlt} />
		{/if}
	{/if}
	<meta property="og:locale" content={localeCode} />
	<meta
		property="og:locale:alternate"
		content={localeCode === "ar_YE" ? "en_US" : "ar_YE"}
	/>

	<!-- Twitter / X -->
	<meta name="twitter:card" content={image ? "summary_large_image" : "summary"} />
	<meta name="twitter:url" content={ogUrl} />
	<meta name="twitter:title" content={title} />
	<meta name="twitter:description" content={description} />
	{#if image}
		<meta name="twitter:image" content={image} />
		{#if imageAlt}
			<meta name="twitter:image:alt" content={imageAlt} />
		{/if}
	{/if}

	{#if jsonLdScript}
		{@html jsonLdScript}
	{/if}
</svelte:head>
