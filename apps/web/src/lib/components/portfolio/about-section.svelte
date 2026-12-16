<script lang="ts">
import { onMount } from "svelte";
import { prefersReducedMotion } from "@mulverse/ui";
import { m } from "#lib/paraglide/messages.js";
import { gsap, ScrollTrigger } from "#lib/motion/gsap.js";
import CtaButton from "./cta-button.svelte";

let section: HTMLElement;
let quote: HTMLParagraphElement;

function appearTitle(node: HTMLElement) {
  Array.from(node.children).forEach((child, index) => {
    if (child instanceof HTMLElement) {
      child.style.setProperty("--i", String(index + 1));
    }
  });

  const observer = new IntersectionObserver(([entry]) => {
    if (entry && entry.boundingClientRect.top > 0) {
      node.classList.toggle("visible", entry.isIntersecting);
    }
  });
  observer.observe(node);

  return {
    destroy() {
      observer.disconnect();
    },
  };
}

onMount(() => {
  const mobile = window.matchMedia("(max-width: 811px)");
  let context: gsap.Context | undefined;
  const setup = (): void => {
    context?.revert();
    if (mobile.matches || prefersReducedMotion()) return;
    context = gsap.context(() => {
      gsap.fromTo(
        quote,
        { top: "-20vw" },
        {
          top: "20vw",
          ease: "none",
          scrollTrigger: {
            trigger: section,
            scroller: document.getElementById("main-content") ?? undefined,
            start: "top bottom",
            end: "bottom top",
            scrub: true,
            invalidateOnRefresh: true,
          },
        },
      );
    }, section);
  };

  setup();
  mobile.addEventListener("change", setup);
  return () => {
    mobile.removeEventListener("change", setup);
    context?.revert();
  };
});
</script>

<section class="about-section" id="about" bind:this={section}>
	<div class="about-heading">
			<h2 class="about-title title-animation" use:appearTitle>
						{#each [m.about_title_line_one(), m.about_title_line_two()] as line (line)}
						<span class="title-mask"><span>{line}</span></span>
					{/each}
		</h2>
	</div>

	<div class="about-content page-grid">
			<p class="about-quote title-animation" bind:this={quote} use:appearTitle>
				<span class="title-mask"><span>{m.about_quote()}</span></span>
			</p>
			<div class="portrait">
				<iframe
					src="https://player.vimeo.com/video/761102167?title=0&byline=0&controls=0&app_id=122963"
					title={m.about_reel_video_title()}
					allow="autoplay; fullscreen; picture-in-picture"
					allowfullscreen
					loading="lazy"
				></iframe>
			</div>
		<div class="about-description">
				<p>{m.about_description()}</p>
				<div class="text-link">
					<CtaButton href="/about" label={m.about_button()} />
				</div>
			</div>
	</div>
</section>

<style>
	.about-section {
		position: relative;
		padding: calc(var(--layout-column-gap) * 6) var(--layout-margin)
			calc(var(--layout-column-gap) * 2);
		background: var(--canvas);
		box-shadow: 0 0 0 calc(var(--layout-column-gap) * 0.5) var(--canvas);
	}

	.about-heading {
		position: relative;
	}

	.about-title {
		display: flex;
		flex-direction: column;
		font-size: var(--text-display);
		font-weight: var(--font-weight-semibold);
		letter-spacing: var(--tracking-display);
		line-height: var(--leading-display);
	}

	.title-animation > .title-mask {
		display: block;
		overflow: hidden;
	}

	.title-animation > .title-mask > span {
		display: block;
		transform: translateY(100%) skewY(1deg);
		transition: transform 0.45s ease-out;
		transition-delay: calc(50ms * var(--i));
	}

	:global(.title-animation.visible > .title-mask > span) {
		transform: translateY(0) skewY(0);
	}

	.about-content {
		margin-top: calc(var(--layout-column-gap) * 2);
		align-items: center;
	}

	.about-quote {
		position: relative;
		grid-column: 3 / 7;
		font-size: var(--text-body);
		font-weight: var(--font-weight-medium);
		font-style: italic;
		line-height: var(--leading-copy);
	}

	.portrait {
		position: relative;
		grid-column: 9 / 17;
		overflow: hidden;
		aspect-ratio: 16 / 9;
		border-radius: var(--layout-column-gap);
		background:
			radial-gradient(
				ellipse at 70% 30%,
				color-mix(in srgb, var(--effect-mesh-accent-1) 48%, transparent),
				transparent 30%
			),
			radial-gradient(
				ellipse at 30% 70%,
				color-mix(in srgb, var(--effect-mesh-glass) 22%, transparent),
				transparent 32%
			),
			linear-gradient(
				145deg,
				var(--effect-fluid-background),
				var(--effect-wave-secondary) 55%,
				#08080a
			);
	}

	.portrait iframe {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		border: 0;
	}

	.about-description {
		grid-column: 9 / 15;
		font-size: var(--text-lead);
		font-weight: var(--font-weight-medium);
		line-height: var(--leading-copy);
	}

	.text-link {
			width: max-content;
			margin-top: var(--layout-column-gap);
	}

	@media (max-width: 811px) {
			.about-section {
				padding-top: calc(var(--layout-column-gap) * 4);
			}

			.about-title {
				font-size: var(--text-display);
				line-height: var(--leading-display);
			}

		.about-content {
				row-gap: var(--layout-column-gap);
		}

		.portrait {
			grid-row: 1;
			grid-column: 1 / -1;
			border-radius: calc(var(--layout-column-gap) * 0.5);
		}

		.about-quote {
				grid-row: 2;
				grid-column: 2 / 6;
				margin-top: var(--layout-column-gap);
				font-size: var(--text-body);
		}

		.about-description {
				grid-row: 3;
				grid-column: 1 / -1;
				margin-top: var(--layout-column-gap);
				font-size: var(--text-lead);
			}

	}
</style>
