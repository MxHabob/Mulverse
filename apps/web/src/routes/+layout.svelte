<script lang="ts">
	import ApplicationShell from '#lib/components/layout/application-shell.svelte';
	import '../app.css';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" type="image/png" href="/brand/mulverse-logo.png" />
	<link rel="apple-touch-icon" href="/brand/mulverse-logo.png" />
	<link rel="manifest" href="/portfolio/site.webmanifest" />
</svelte:head>

<ApplicationShell>
	{@render children()}
</ApplicationShell>
