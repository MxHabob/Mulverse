<script lang="ts">
	import { onMount } from 'svelte';
	import { createFloatingMeshScene } from '#lib/graphics/core/create-floating-mesh-scene.js';

	let host: HTMLDivElement;

	onMount(() => {
		const mobileMedia = window.matchMedia('(max-width: 811px)');
		let disposeScene = mountScene();

		function mountScene(): () => void {
			try {
				return createFloatingMeshScene(host, mobileMedia.matches);
			} catch (error) {
				console.error(
					'[FloatingMeshes] WebGL is unavailable; the hero background remains visible.',
					error
				);
				return () => {};
			}
		}

		const onViewportChange = (): void => {
			disposeScene();
			disposeScene = mountScene();
		};
		mobileMedia.addEventListener('change', onViewportChange);

		return () => {
			mobileMedia.removeEventListener('change', onViewportChange);
			disposeScene();
		};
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
		background: transparent;
		pointer-events: none;
	}
</style>
