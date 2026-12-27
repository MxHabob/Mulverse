<script lang="ts">
import { onMount } from "svelte";
import { prefersReducedMotion } from "@mulverse/ui";
import { registerRouteAsset } from "#lib/motion/route-assets.js";

let host: HTMLDivElement;

onMount(() => {
  const mobileMedia = window.matchMedia("(max-width: 811px)");
  const reducedMotionMedia = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  );
  let disposeScene = (): void => {};
  let mountGeneration = 0;
  let disposed = false;

  async function mountScene(): Promise<void> {
    const generation = ++mountGeneration;
    disposeScene();
    disposeScene = () => {};
    if (prefersReducedMotion()) return;

    try {
      const { createFloatingMeshScene } = await import(
        "#lib/graphics/core/create-floating-mesh-scene.js"
      );
      if (disposed || generation !== mountGeneration) return;
      disposeScene = createFloatingMeshScene(host, mobileMedia.matches);
    } catch (error) {
      if (disposed || generation !== mountGeneration) return;
      console.error(
        "[FloatingMeshes] WebGL is unavailable; the hero background remains visible.",
        error,
      );
    }
  }

  const onMediaChange = (): void => void mountScene();
  void registerRouteAsset(mountScene());
  mobileMedia.addEventListener("change", onMediaChange);
  reducedMotionMedia.addEventListener("change", onMediaChange);

  return () => {
    disposed = true;
    mountGeneration += 1;
    mobileMedia.removeEventListener("change", onMediaChange);
    reducedMotionMedia.removeEventListener("change", onMediaChange);
    disposeScene();
  };
});
</script>

<div class="floating-meshes" bind:this={host} aria-hidden="true"></div>

<style>
	.floating-meshes {
		position: absolute;
		z-index: 1;
		inset: 1px;
		overflow: hidden;
		border-radius: inherit;
		background: #000000;
		pointer-events: none;
	}
</style>
