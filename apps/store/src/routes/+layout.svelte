<script lang="ts">
import Lenis from "lenis";
import { prefersReducedMotion } from "@mulverse/ui";
import { InteractionProvider } from "@mulverse/ui/interactions";
import { onMount } from "svelte";
import Background from "#lib/components/graphics/background.svelte";
import FluidField from "#lib/components/graphics/fluid-field.svelte";
import { m } from "#lib/paraglide/messages.js";
import "../app.css";
import type { LayoutProps } from "./$types";

let { children }: LayoutProps = $props();
let isDark = $state(false);

onMount(() => {
  const root = document.documentElement;
  const syncTheme = () => {
    isDark = root.classList.contains("dark");
  };
  const themeObserver = new MutationObserver(syncTheme);
  themeObserver.observe(root, { attributes: true, attributeFilter: ["class"] });
  syncTheme();

  if (prefersReducedMotion()) {
    return () => themeObserver.disconnect();
  }

  const lenis = new Lenis({
    allowNestedScroll: true,
    lerp: 0.12,
    smoothWheel: true,
    syncTouch: true,
    syncTouchLerp: 0.12,
    touchMultiplier: 1,
  });
  let animationFrame = 0;

  function raf(time: number): void {
    lenis.raf(time);
    animationFrame = window.requestAnimationFrame(raf);
  }

  animationFrame = window.requestAnimationFrame(raf);
  return () => {
    themeObserver.disconnect();
    window.cancelAnimationFrame(animationFrame);
    lenis.destroy();
  };
});
</script>

<svelte:head>
	<title>{m.store_title()}</title>
	<meta name="description" content={m.store_description()} />
</svelte:head>

<InteractionProvider>
	{#if isDark}
		<div class="store-background-layer" aria-hidden="true">
			<Background />
		</div>
		<div class="store-effects-layer">
			<FluidField />
		</div>
	{/if}
	<div class="store-content">
		{@render children()}
	</div>
</InteractionProvider>
