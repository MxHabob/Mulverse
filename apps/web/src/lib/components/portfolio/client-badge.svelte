<script lang="ts">
	import { onMount } from 'svelte';
	import { createClientBadgeScene } from '#lib/graphics/core/create-client-badge-scene.js';

	type Props = {
		company: 1 | 2 | 3;
		label: string;
	};

	let { company, label }: Props = $props();
	let host: HTMLDivElement;
	let failed = $state(false);

	onMount(() => {
		let disposed = false;
		let cleanup: (() => void) | undefined;

		void createClientBadgeScene(host, company)
			.then((dispose) => {
				if (disposed) dispose();
				else cleanup = dispose;
			})
			.catch((error: unknown) => {
				failed = true;
				console.error(`[ClientBadge] Unable to load the ${label} badge scene.`, error);
			});

		return () => {
			disposed = true;
			cleanup?.();
		};
	});
</script>

<div class="badge-scene" class:failed bind:this={host} role="img" aria-label={`${label} 3D badge`}>
	<img src={`/portfolio/logos/${company === 1 ? 'gsap' : company === 2 ? 'threejs' : 'react'}.webp`} alt="" />
</div>

<style>
	.badge-scene {
		position: absolute;
		inset: 0;
		overflow: hidden;
	}

	.badge-scene img {
		position: absolute;
		top: 35%;
		left: 30%;
		width: 40%;
		height: 30%;
		object-fit: contain;
		opacity: 0;
	}

	.badge-scene.failed img {
		opacity: 0.75;
	}
</style>
