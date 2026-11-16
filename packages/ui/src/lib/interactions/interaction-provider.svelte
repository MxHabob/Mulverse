<script lang="ts">
	import { onDestroy, type Snippet } from 'svelte';
	import { createInteractionSystem } from './system.js';
	import { setInteractionContext } from './context.js';

	type Props = {
		children?: Snippet;
		soundEnabled?: boolean;
		soundVolume?: number;
		soundCooldownMs?: number;
	};

	let {
		children,
		soundEnabled = false,
		soundVolume = 0.65,
		soundCooldownMs = 120
	}: Props = $props();

	const interactions = createInteractionSystem();
	setInteractionContext(interactions);

	$effect(() => {
		interactions.setSoundEnabled(soundEnabled);
		interactions.setSoundVolume(soundVolume);
		interactions.setSoundCooldown(soundCooldownMs);
	});

	onDestroy(() => interactions.destroy());
</script>

{@render children?.()}
