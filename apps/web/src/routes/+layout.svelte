<script lang="ts">
	import ApplicationShell from '#lib/components/layout/application-shell.svelte';
	import { siteConfig } from '#lib/app/config/site.js';
	import '../app.css';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>{siteConfig.name}</title>
</svelte:head>

<ApplicationShell>
	{@render children()}
</ApplicationShell>
