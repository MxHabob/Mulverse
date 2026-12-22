<script lang="ts">
import { onMount } from "svelte";
import { prefersReducedMotion } from "@mulverse/ui";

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
  void mountScene();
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
		inset: 0;
		overflow: hidden;
		border-radius: inherit;
		background:
			radial-gradient(
				ellipse 65% 58% at 52% 48%,
				color-mix(in srgb, var(--brand-primary) 26%, transparent),
				transparent 64%
			),
			radial-gradient(
				ellipse 50% 45% at 28% 76%,
				color-mix(in srgb, var(--brand-primary) 16%, transparent),
				transparent 68%
			),
			linear-gradient(170deg, #05070f 0%, #03040a 58%, #070b18 100%);
		pointer-events: none;
	}
</style>
