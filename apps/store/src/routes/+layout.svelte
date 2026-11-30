<script lang="ts">
	import { InteractionProvider } from '@mulverse/ui/interactions';
	import { m } from '#lib/paraglide/messages.js';
	import '../app.css';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<title>{m.store_title()}</title>
	<meta name="description" content={m.store_description()} />
</svelte:head>

<InteractionProvider>
	{@render children()}
</InteractionProvider>
