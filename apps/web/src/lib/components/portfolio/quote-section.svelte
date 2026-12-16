<script lang="ts">
import { onMount } from "svelte";
import { prefersReducedMotion } from "@mulverse/ui";
import { gsap } from "#lib/motion/gsap.js";
import { m } from "#lib/paraglide/messages.js";

let section: HTMLElement;
let quote: HTMLHeadingElement;
let halo: SVGSVGElement;
const words = m.company_vision().split(" ");

onMount(() => {
  if (prefersReducedMotion()) return;
  const context = gsap.context(() => {
    const scroller = document.getElementById("main-content") ?? undefined;
    const quoteWords = quote.querySelectorAll<HTMLElement>(".quote-word");
    gsap.set(quoteWords, { opacity: 0 });
    gsap.fromTo(
      quoteWords,
      {
        willChange: "opacity, transform",
        z: () => gsap.utils.random(500, 950),
        opacity: 0,
        xPercent: () => gsap.utils.random(-100, 100),
        yPercent: () => gsap.utils.random(-10, 10),
        rotationX: () => gsap.utils.random(-90, 90),
      },
      {
        ease: "expo",
        opacity: 1,
        rotationX: 0,
        rotationY: 0,
        xPercent: 0,
        yPercent: 0,
        z: 0,
        scrollTrigger: {
          trigger: section,
          scroller,
          start: "top top",
          end: "bottom bottom",
          scrub: true,
          invalidateOnRefresh: true,
        },
        stagger: { each: 0.006, from: "random" },
      },
    );

    if (halo) {
      gsap.fromTo(
        halo,
        { scale: 0.68, opacity: 0.14, rotation: -18 },
        {
          scale: 1.15,
          opacity: 0.52,
          rotation: 24,
          ease: "none",
          scrollTrigger: {
            trigger: section,
            scroller,
            start: "top top",
            end: "bottom bottom",
            scrub: true,
            invalidateOnRefresh: true,
          },
        },
      );
    }
  }, section);
  return () => context.revert();
});
</script>

<section
	class="quote-section layout-block-inner"
	id="vision"
	bind:this={section}
	aria-label={m.vision_aria_label()}
>
	<h3 bind:this={quote} class="quote-text">
		<svg
			bind:this={halo}
			class="quote-orbit-halo"
			viewBox="0 0 600 600"
			aria-hidden="true"
		>
			<circle class="halo-ring halo-outer" cx="300" cy="300" r="245" />
			<circle class="halo-ring halo-mid" cx="300" cy="300" r="185" />
			<circle class="halo-ring halo-inner" cx="300" cy="300" r="122" />
			<ellipse class="halo-ring halo-tilt" cx="300" cy="300" rx="272" ry="96" transform="rotate(-22 300 300)" />
			<circle class="halo-node" cx="545" cy="300" r="3.5" />
			<circle class="halo-node" cx="115" cy="300" r="2.5" />
		</svg>
		<span class="quote-title">
			{#each words as word, index (`${index}-${word}`)}
				<span class="quote-word">{word}{index < words.length - 1 ? '\u00a0' : ''}</span>
			{/each}
		</span>
	</h3>
</section>

<style>
	.quote-section {
		position: relative;
		width: 100%;
		height: 220svh;
		min-height: 100svh;
		background: var(--canvas);
	}

	.quote-text {
		position: sticky;
		top: 0;
		display: flex;
		flex-direction: column;
		width: 100%;
		min-height: 100svh;
		justify-content: center;
		align-items: center;
		margin: 0;
		font-size: var(--text-heading);
		font-weight: var(--font-weight-medium);
		letter-spacing: var(--tracking-heading);
		line-height: var(--leading-heading);
		text-align: center;
	}

	.quote-title {
		position: relative;
		z-index: 1;
		display: block;
		width: 63%;
		perspective: 1000px;
	}

	.quote-orbit-halo {
		position: absolute;
		width: min(56vw, 44rem);
		aspect-ratio: 1;
		pointer-events: none;
		z-index: 0;
		opacity: 0.25;
	}

	.halo-ring {
		fill: none;
		stroke: var(--border);
		stroke-width: 1;
	}

	.halo-mid {
		stroke: color-mix(in srgb, var(--brand-primary) 26%, transparent);
		stroke-dasharray: 4 7;
	}

	.halo-tilt {
		stroke: color-mix(in srgb, var(--foreground) 14%, transparent);
	}

	.halo-node {
		fill: var(--brand-primary);
		opacity: 0.72;
	}

	.quote-word {
		display: inline-block;
		transform-style: preserve-3d;
	}

	:global(html[dir='rtl']) .quote-text {
		letter-spacing: 0;
	}

	@media (max-width: 811px) {
		.quote-title {
			width: 100%;
		}

		.quote-text {
			font-size: var(--text-heading);
			line-height: var(--leading-heading);
		}
	}
</style>
