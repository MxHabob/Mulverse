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
let rowEls = $state<Array<HTMLDivElement | null>>([]);
let textEls = $state<Array<HTMLSpanElement | null>>([]);

onMount(() => {
  if (!root || prefersReducedMotion()) return;

  const scroller = document.getElementById("main-content");
  const container = root.parentElement;
  if (!container) return;

  let targetNormX = 0;
  let curNormX = 0;
  let prevNormX = 0;
  let velX = 0;
  let pointerClientX = 0;
  let pointerClientY = 0;
  let targetGlow = 0;
  let curGlow = 0;
  let rafId = 0;

  const updatePointerMotion = () => {
    rafId = 0;
    curNormX += (targetNormX - curNormX) * 0.08;
    const rawVel = (curNormX - prevNormX) * 28;
    prevNormX = curNormX;
    velX += (rawVel - velX) * 0.14;
    curGlow += (targetGlow - curGlow) * 0.1;

    for (let i = 0; i < textEls.length; i += 1) {
      const el = textEls[i];
      if (!el) continue;
      const dir = i % 2 === 0 ? 1 : -1;
      const offsetX = curNormX * 42 * dir;
      const skew = Math.max(-6, Math.min(6, velX * dir));
      el.style.transform = `translate3d(${offsetX.toFixed(2)}px, 0, 0) skewX(${skew.toFixed(2)}deg)`;

      if (curGlow > 0.01) {
        const rect = el.getBoundingClientRect();
        el.style.setProperty(
          "--mx",
          `${(pointerClientX - rect.left).toFixed(1)}px`,
        );
        el.style.setProperty(
          "--my",
          `${(pointerClientY - rect.top).toFixed(1)}px`,
        );
      }
      el.style.setProperty("--glow", curGlow.toFixed(3));
    }

    if (
      Math.abs(targetNormX - curNormX) > 0.001 ||
      Math.abs(velX) > 0.01 ||
      Math.abs(targetGlow - curGlow) > 0.005
    ) {
      rafId = window.requestAnimationFrame(updatePointerMotion);
    }
  };

  const handlePointerMove = (event: PointerEvent): void => {
    if (event.pointerType === "touch") return;
    const rect = root.getBoundingClientRect();
    if (rect.width <= 0) return;
    pointerClientX = event.clientX;
    pointerClientY = event.clientY;
    const insideY =
      event.clientY >= rect.top - 120 && event.clientY <= rect.bottom + 120;
    targetGlow = insideY ? 1 : 0;
    targetNormX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    if (!rafId) rafId = window.requestAnimationFrame(updatePointerMotion);
  };

  const handlePointerLeave = (): void => {
    targetNormX = 0;
    targetGlow = 0;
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

<div
	class="interactive-watermark"
	data-rows={words.length}
	bind:this={root}
	aria-hidden="true"
>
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
		--mx: 50%;
		--my: 50%;
		--glow: 0;
		display: inline-block;
		color: transparent;
		background-image: radial-gradient(
			circle clamp(10rem, 22vw, 24rem) at var(--mx) var(--my),
			color-mix(in srgb, var(--foreground-inverse) calc(45% * var(--glow)), transparent),
			color-mix(in srgb, var(--brand-primary) calc(35% * var(--glow)), transparent) 48%,
			transparent 76%
		);
		-webkit-background-clip: text;
		background-clip: text;
		-webkit-text-stroke: 1.5px color-mix(in srgb, var(--foreground-inverse) 10%, transparent);
		font-size: clamp(7rem, 23vw, 28rem);
		font-weight: var(--font-weight-semibold);
		letter-spacing: -0.06em;
		line-height: 0.86;
		text-transform: uppercase;
		white-space: nowrap;
		will-change: transform;
	}

	.interactive-watermark[data-rows='2'] .watermark-text {
		font-size: clamp(4.5rem, 13.5vw, 15.5rem);
	}

	:global(html[dir='rtl']) .watermark-text {
		letter-spacing: 0;
		line-height: 1.05;
	}

	@media (max-width: 811px) {
		.watermark-text,
		.interactive-watermark[data-rows='2'] .watermark-text {
			font-size: clamp(4.25rem, 22vw, 9rem);
		}
	}
</style>
