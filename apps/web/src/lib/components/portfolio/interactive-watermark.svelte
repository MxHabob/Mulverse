<script lang="ts">
import { onMount } from "svelte";
import { prefersReducedMotion } from "@mulverse/ui";
import { gsap, ScrollTrigger } from "#lib/motion/gsap.js";

let {
  words,
}: {
  words: string[];
} = $props();

let root: HTMLDivElement;
let rowEls: Array<HTMLDivElement | null> = [];
let textEls: Array<HTMLSpanElement | null> = [];

onMount(() => {
  if (!root || prefersReducedMotion()) return;

  const scroller = document.getElementById("main-content");
  const container = root.parentElement;
  if (!container) return;

  let targetNormX = 0;
  let curNormX = 0;
  let prevNormX = 0;
  let velX = 0;
  let rafId = 0;

  const updatePointerMotion = () => {
    rafId = 0;
    curNormX += (targetNormX - curNormX) * 0.08;
    const rawVel = (curNormX - prevNormX) * 28;
    prevNormX = curNormX;
    velX += (rawVel - velX) * 0.14;

    for (let i = 0; i < textEls.length; i += 1) {
      const el = textEls[i];
      if (!el) continue;
      const dir = i % 2 === 0 ? 1 : -1;
      const offsetX = curNormX * 42 * dir;
      const skew = Math.max(-6, Math.min(6, velX * dir));
      el.style.transform = `translate3d(${offsetX.toFixed(2)}px, 0, 0) skewX(${skew.toFixed(2)}deg)`;
    }

    if (
      Math.abs(targetNormX - curNormX) > 0.001 ||
      Math.abs(velX) > 0.01
    ) {
      rafId = window.requestAnimationFrame(updatePointerMotion);
    }
  };

  const handlePointerMove = (event: PointerEvent): void => {
    if (event.pointerType === "touch") return;
    const rect = root.getBoundingClientRect();
    if (rect.width <= 0) return;
    targetNormX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    if (!rafId) rafId = window.requestAnimationFrame(updatePointerMotion);
  };

  const handlePointerLeave = (): void => {
    targetNormX = 0;
    if (!rafId) rafId = window.requestAnimationFrame(updatePointerMotion);
  };

  window.addEventListener("pointermove", handlePointerMove, {
    passive: true,
  });
  window.addEventListener("pointerleave", handlePointerLeave, {
    passive: true,
  });

  const context = gsap.context(() => {
    rowEls.forEach((el, index) => {
      if (!el) return;
      const dir = index % 2 === 0 ? -1 : 1;
      gsap.fromTo(
        el,
        { xPercent: dir * -8 },
        {
          xPercent: dir * 10,
          ease: "none",
          scrollTrigger: {
            trigger: container,
            scroller: scroller ?? undefined,
            start: "top bottom",
            end: "bottom top",
            scrub: true,
            invalidateOnRefresh: true,
          },
        },
      );
    });
    ScrollTrigger.refresh();
  }, root);

  return () => {
    if (rafId) window.cancelAnimationFrame(rafId);
    window.removeEventListener("pointermove", handlePointerMove);
    window.removeEventListener("pointerleave", handlePointerLeave);
    context.revert();
  };
});
</script>

<div class="interactive-watermark" bind:this={root} aria-hidden="true">
	{#each words as word, index (word + index)}
		<div class="watermark-row" bind:this={rowEls[index]}>
			<span class="watermark-text" bind:this={textEls[index]}>{word}</span>
		</div>
	{/each}
</div>

<style>
	.interactive-watermark {
		position: absolute;
		inset: 0;
		z-index: -1;
		display: flex;
		flex-direction: column;
		justify-content: space-around;
		overflow: hidden;
		pointer-events: none;
		user-select: none;
	}

	.watermark-row {
		position: relative;
		display: grid;
		place-items: center;
		white-space: nowrap;
		will-change: transform;
	}

	.watermark-text {
		display: inline-block;
		color: transparent;
		-webkit-text-stroke: 1.5px color-mix(in srgb, var(--foreground-inverse) 10%, transparent);
		font-size: clamp(7rem, 23vw, 28rem);
		font-weight: var(--font-weight-semibold);
		letter-spacing: -0.06em;
		line-height: 0.86;
		text-transform: uppercase;
		white-space: nowrap;
		will-change: transform;
	}

	:global(html[dir='rtl']) .watermark-text {
		letter-spacing: 0;
		line-height: 1.05;
	}

	@media (max-width: 811px) {
		.watermark-text {
			font-size: clamp(4.5rem, 24vw, 10rem);
		}
	}
</style>
