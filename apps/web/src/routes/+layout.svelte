<script lang="ts">
	import ApplicationShell from '#lib/components/layout/application-shell.svelte';
	import { siteConfig } from '#lib/app/config/site.js';
	import '../app.css';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href="/portfolio/favicon.ico" />
	<link rel="icon" type="image/png" sizes="32x32" href="/portfolio/favicon-32x32.png" />
	<link rel="icon" type="image/png" sizes="16x16" href="/portfolio/favicon-16x16.png" />
	<link rel="apple-touch-icon" sizes="180x180" href="/portfolio/apple-touch-icon.png" />
	<link rel="manifest" href="/portfolio/site.webmanifest" />
	<link rel="mask-icon" href="/portfolio/safari-pinned-tab.svg" color="#333333" />
	<meta name="theme-color" content="#f0f4f1" />
	<title>{siteConfig.name}</title>
</svelte:head>

<ApplicationShell>
	{@render children()}
</ApplicationShell>
