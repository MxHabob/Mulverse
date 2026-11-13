<script lang="ts">
	import { InteractionProvider, Toaster } from '@mulverse/ui';
	import { m } from '#lib/paraglide/messages.js';
	import type { Snippet } from 'svelte';

	let { children }: { children?: Snippet } = $props();
</script>

<InteractionProvider>
	<a class="skip-link" href="#main-content">
		{m.skip_to_content()}
	</a>
	<main id="main-content">
		{@render children?.()}
	</main>
	<Toaster />
</InteractionProvider>

<style>
	.skip-link {
		position: fixed;
		z-index: var(--layer-toast);
		inset-block-start: 1rem;
		inset-inline-start: 1rem;
		transform: translateY(-160%);
		border-radius: var(--radius-md);
		background: var(--foreground);
		padding: 0.75rem 1rem;
		color: var(--background);
		font-size: 0.875rem;
		transition: transform var(--motion-fast) var(--motion-ease-standard);
	}

	.skip-link:focus {
		transform: translateY(0);
	}
</style>
