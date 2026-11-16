<script lang="ts">
	import { getLocale } from '#lib/paraglide/runtime.js';
	import { mulverse } from '@mulverse/content/company';
	import { siteConfig } from '#lib/app/config/site.js';

	type Props = {
		title: string;
		description: string;
		path: string;
		image?: string;
		imageAlt?: string;
		themeColor?: string;
	};

	let {
		title,
		description,
		path,
		image = siteConfig.image,
		imageAlt = mulverse.name,
		themeColor = '#f5f4f6'
	}: Props = $props();

	let canonicalUrl = $derived(new URL(path, siteConfig.url).href);
	let imageUrl = $derived(new URL(image, siteConfig.url).href);
	let locale = $derived(getLocale() === 'ar' ? 'ar_AR' : 'en_US');
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<meta name="robots" content="index, follow, max-image-preview:large" />
	<meta name="theme-color" content={themeColor} />
	<link rel="canonical" href={canonicalUrl} />

	<meta property="og:type" content="website" />
	<meta property="og:site_name" content={mulverse.name} />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content={canonicalUrl} />
	<meta property="og:image" content={imageUrl} />
	<meta property="og:image:alt" content={imageAlt} />
	<meta property="og:locale" content={locale} />

	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content={title} />
	<meta name="twitter:description" content={description} />
	<meta name="twitter:image" content={imageUrl} />
	<meta name="twitter:image:alt" content={imageAlt} />
</svelte:head>
