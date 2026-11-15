<script lang="ts">
	import { onMount } from 'svelte';
	import type { ProductContent } from '@mulverse/content/products';
	import { createClientBadgeScene } from '#lib/graphics/core/create-client-badge-scene.js';

	type Props = {
		company: 1 | 2 | 3;
		product: ProductContent;
	};

	let { company, product }: Props = $props();
	let host: HTMLDivElement;
	let failed = $state(false);

	onMount(() => {
		let disposed = false;
		let cleanup: (() => void) | undefined;

		void createClientBadgeScene(host, company, product.image)
			.then((dispose) => {
				if (disposed) dispose();
				else cleanup = dispose;
			})
			.catch((error: unknown) => {
				failed = true;
				console.error(`[ProductBadge] Unable to load the ${product.title} badge scene.`, error);
			});

		return () => {
			disposed = true;
			cleanup?.();
		};
	});
</script>

<div
	class="badge-scene"
	class:failed
	bind:this={host}
	role="img"
	aria-label={`${product.title} 3D product badge`}
>
	<img src={product.image} alt="" />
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
