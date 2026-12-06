<script lang="ts">
import { onMount } from "svelte";

type Props = {
  paused?: boolean;
};

let { paused = false }: Props = $props();

let thumbEl = $state<HTMLSpanElement | null>(null);
let visible = $state(false);

onMount(() => {
  let frame = 0;
  let fadeTimer = 0;

  const update = (): void => {
    frame = 0;
    if (paused || document.hidden) {
      visible = false;
      return;
    }

    const doc = document.documentElement;
    const maxScroll = doc.scrollHeight - window.innerHeight;
    if (maxScroll <= 1) {
      visible = false;
      return;
    }

    const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    if (thumbEl) {
      thumbEl.style.transform = `translate3d(0, ${progress * 13.5}svh, 0)`;
    }

    visible = true;
    window.clearTimeout(fadeTimer);
    fadeTimer = window.setTimeout(() => {
      visible = false;
      fadeTimer = 0;
    }, 1500);
  };

  const onScroll = (): void => {
    if (!frame) {
      frame = requestAnimationFrame(update);
    }
  };

  const onVisibilityChange = (): void => {
    if (document.hidden) {
      visible = false;
      window.clearTimeout(fadeTimer);
      fadeTimer = 0;
    }
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  document.addEventListener("visibilitychange", onVisibilityChange);

  return () => {
    if (frame) cancelAnimationFrame(frame);
    window.clearTimeout(fadeTimer);
    window.removeEventListener("scroll", onScroll);
    document.removeEventListener("visibilitychange", onVisibilityChange);
  };
});

$effect(() => {
  if (paused) {
    visible = false;
  }
});
</script>

<div
	id="scrollbar"
	class="store-scrollbar"
	data-visible={visible && !paused ? "true" : "false"}
	aria-hidden="true"
>
	<span bind:this={thumbEl} class="store-scrollbar-thumb"></span>
</div>

<style>
	.store-scrollbar {
		position: fixed;
		z-index: var(--z-index-scrollbar);
		top: 40svh;
		inset-inline-end: 6px;
		width: 6px;
		height: 20svh;
		border-radius: 4px;
		background: color-mix(in srgb, var(--brand-foreground) 12%, transparent);
		mix-blend-mode: difference;
		opacity: 0;
		pointer-events: none;
		will-change: opacity;
		transition: opacity 500ms ease;
	}

	.store-scrollbar[data-visible="true"] {
		opacity: 1;
		transition: opacity 120ms ease;
	}

	.store-scrollbar-thumb {
		position: absolute;
		top: 0;
		inset-inline-start: 0;
		width: 6px;
		height: 6.5svh;
		border-radius: 4px;
		background: var(--brand-foreground);
		will-change: transform;
		transition: transform 240ms cubic-bezier(0.2, 0, 0, 1);
	}

	@media (max-width: 811px) {
		.store-scrollbar {
			inset-inline-end: 3px;
			width: 5px;
		}

		.store-scrollbar-thumb {
			width: 5px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.store-scrollbar,
		.store-scrollbar-thumb {
			transition: none !important;
		}
	}
</style>
