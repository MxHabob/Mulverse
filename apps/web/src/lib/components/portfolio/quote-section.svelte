<script lang="ts">
import { onMount } from "svelte";
import { prefersReducedMotion } from "@mulverse/ui";
import { gsap } from "#lib/motion/gsap.js";
import { m } from "#lib/paraglide/messages.js";

let section: HTMLElement;
let quote: HTMLHeadingElement;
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
		background: transparent;
	}

	.quote-text {
		position: sticky;
		z-index: 2;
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
