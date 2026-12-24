<script lang="ts">
import { onMount } from "svelte";
import { MULVERSE_MARK } from "@mulverse/identity";
import { prefersReducedMotion } from "@mulverse/ui";
import { m } from "#lib/paraglide/messages.js";
import { gsap } from "#lib/motion/gsap.js";
import CtaButton from "./cta-button.svelte";

let section: HTMLElement;
let quote: HTMLParagraphElement;
let titleLineOne: HTMLSpanElement;
let titleLineTwo: HTMLSpanElement;
let portraitFrame: HTMLDivElement;

function appearTitle(node: HTMLElement) {
  Array.from(node.children).forEach((child, index) => {
    if (child instanceof HTMLElement) {
      child.style.setProperty("--i", String(index + 1));
    }
  });

  if (prefersReducedMotion()) {
    node.classList.add("visible");
    return;
  }

  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry) return;
      if (
        entry.isIntersecting ||
        entry.boundingClientRect.top < window.innerHeight * 0.9
      ) {
        node.classList.add("visible");
      }
    },
    { threshold: 0.1 },
  );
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
    const scroller = document.getElementById("main-content") ?? undefined;
    const dir = document.documentElement.dir === "rtl" ? -1 : 1;
    context = gsap.context(() => {
      gsap.fromTo(
        titleLineOne,
        { xPercent: 0 },
        {
          xPercent: dir * -4,
          ease: "none",
          scrollTrigger: {
            trigger: section,
            scroller,
            start: "top bottom",
            end: "center top",
            scrub: true,
          },
        },
      );
      gsap.fromTo(
        titleLineTwo,
        { xPercent: 0 },
        {
          xPercent: dir * 4,
          ease: "none",
          scrollTrigger: {
            trigger: section,
            scroller,
            start: "top bottom",
            end: "center top",
            scrub: true,
          },
        },
      );
      gsap.fromTo(
        portraitFrame,
        { scale: 0.93 },
        {
          scale: 1,
          ease: "none",
          scrollTrigger: {
            trigger: portraitFrame,
            scroller,
            start: "top bottom",
            end: "center center",
            scrub: true,
          },
        },
      );
      gsap.fromTo(
        quote,
        { y: "-4rem" },
        {
          y: "4rem",
          ease: "none",
          scrollTrigger: {
            trigger: section,
            scroller,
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
			<span class="title-mask" bind:this={titleLineOne}><span>{m.about_title_line_one()}</span></span>
			<span class="title-mask" bind:this={titleLineTwo}><span>{m.about_title_line_two()}</span></span>
		</h2>
	</div>

	<div class="about-content page-grid">
		<p class="about-quote title-animation" bind:this={quote} use:appearTitle>
			<span class="title-mask"><span>{m.about_quote()}</span></span>
		</p>
		<div class="portrait" bind:this={portraitFrame} role="img" aria-label={m.orbit_label()}>
			<svg
				class="portrait-logo"
				viewBox={MULVERSE_MARK.viewBox}
				fill="currentColor"
				aria-hidden="true"
			>
				<path d={MULVERSE_MARK.path} />
			</svg>
		</div>
		<div class="about-description">
			<p>{m.about_description()}</p>
			<p class="about-bridge">{m.about_custom_bridge()}</p>
			<div class="text-link">
				<CtaButton href="/about" label={m.about_button()} />
			</div>
		</div>
	</div>
</section>

<style>
	.about-section {
		position: relative;
		padding: calc(var(--layout-column-gap) * 5) var(--layout-margin)
			calc(var(--layout-column-gap) * 2);
		background: transparent;
	}

	.about-heading,
	.about-content {
		position: relative;
		z-index: 2;
	}

	.about-title {
		display: flex;
		flex-direction: column;
		font-size: var(--text-display);
		font-weight: var(--font-weight-semibold);
		letter-spacing: var(--tracking-display);
		line-height: var(--leading-display);
	}

	:global(html[dir='rtl']) .about-title {
		letter-spacing: 0;
		line-height: 1.24;
	}

	.title-animation > .title-mask {
		display: block;
		overflow: hidden;
		padding-top: 0.08em;
		margin-top: -0.08em;
		padding-bottom: 0.16em;
		margin-bottom: -0.16em;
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

	@media (prefers-reduced-motion: reduce) {
		.title-animation > .title-mask > span {
			transform: none;
		}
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

	:global(html[dir='rtl']) .about-quote {
		font-style: normal;
	}

	.portrait {
		position: relative;
		grid-column: 9 / 17;
		display: flex;
		align-items: center;
		justify-content: center;
		overflow: hidden;
		aspect-ratio: 16 / 9;
		border-radius: var(--layout-column-gap);
		background:
			radial-gradient(
				ellipse at 70% 30%,
				color-mix(in srgb, var(--effect-mesh-accent-1) 24%, transparent),
				transparent 44%
			),
			radial-gradient(
				ellipse at 30% 70%,
				color-mix(in srgb, var(--effect-mesh-glass) 18%, transparent),
				transparent 38%
			),
			linear-gradient(
				145deg,
				var(--effect-wave-secondary),
				var(--effect-wave-primary) 54%,
				var(--effect-wave-tertiary)
			);
	}

	.portrait-logo {
		width: clamp(4.5rem, 8.5vw, 8rem);
		height: auto;
		color: var(--primary);
	}

	.about-description {
		grid-column: 9 / 15;
		display: flex;
		flex-direction: column;
		gap: 1.15rem;
		font-size: var(--text-lead);
		font-weight: var(--font-weight-medium);
		line-height: var(--leading-copy);
	}

	.about-description p {
		margin: 0;
	}

	.about-bridge {
		color: var(--muted-foreground);
		font-size: var(--text-body);
		font-weight: var(--font-weight-regular);
	}

	.text-link {
		width: max-content;
		margin-top: calc(var(--layout-column-gap) * 0.5);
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
