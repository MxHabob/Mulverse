<script lang="ts">
	import { onMount } from 'svelte';
	import { createFloatingMeshScene } from '#lib/graphics/core/create-floating-mesh-scene.js';

	let host: HTMLDivElement;

	onMount(() => {
		try {
			return createFloatingMeshScene(host);
		} catch (error) {
			console.error('[FloatingMeshes] WebGL is unavailable; the hero background remains visible.', error);
			return;
		}
	});
</script>

<div class="floating-meshes" bind:this={host} aria-hidden="true"></div>

<style>
	.floating-meshes {
		position: absolute;
		z-index: 1;
		inset: 0;
		overflow: hidden;
		border-radius: inherit;
		background:
			radial-gradient(ellipse at 42% 42%, rgb(91 108 100 / 24%), transparent 42%),
			linear-gradient(145deg, #1d2020, #090b0b 70%);
	}
</style>
