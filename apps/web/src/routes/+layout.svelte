<script lang="ts">
	import ApplicationShell from '#lib/components/layout/application-shell.svelte';
	import { siteConfig } from '#lib/app/config/site.js';
	import '../app.css';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" type="image/png" href="/brand/mulverse-logo.png" />
	<link rel="apple-touch-icon" href="/brand/mulverse-logo.png" />
	<link rel="manifest" href="/portfolio/site.webmanifest" />
	<meta name="theme-color" content="#f0f4f1" />
	<meta name="description" content={siteConfig.description()} />
	<title>{siteConfig.name()}</title>
</svelte:head>

<ApplicationShell>
	{@render children()}
</ApplicationShell>
