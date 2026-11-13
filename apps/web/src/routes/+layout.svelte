<script lang="ts">
	import { InteractionProvider, Toaster } from '@mulverse/ui';
	import '../app.css';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<InteractionProvider>
	{@render children()}
	<Toaster />
</InteractionProvider>
