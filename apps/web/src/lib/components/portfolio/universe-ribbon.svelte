<script lang="ts">
import { onMount } from "svelte";
import { products } from "@mulverse/content/products";
import { Link, prefersReducedMotion } from "@mulverse/ui";
import { gsap, ScrollTrigger } from "#lib/motion/gsap.js";
import { scrollToSection } from "#lib/motion/scroll-manager.js";
import { m } from "#lib/paraglide/messages.js";

let section: HTMLElement;
let band: HTMLDivElement;

const customCapabilities = $derived([
  m.custom_pillar_one_opt1_title(),
  m.custom_pillar_one_opt2_title(),
  m.custom_pillar_one_opt3_title(),
  m.custom_pillar_two_opt1_title(),
  m.custom_pillar_two_opt2_title(),
  m.custom_pillar_two_opt3_title(),
  m.custom_pillar_three_opt1_title(),
  m.custom_pillar_three_opt2_title(),
]);

const repeats = [0, 1, 2];

onMount(() => {
  if (prefersReducedMotion() || !section || !band) return;
  const scroller = document.getElementById("main-content") ?? undefined;
  const clampSkew = gsap.utils.clamp(-4.5, 4.5);
  const skewTo = gsap.quickTo(band, "skewX", {
    duration: 0.45,
    ease: "power3.out",
  });
  let settleTimer = 0;

  const trigger = ScrollTrigger.create({
    trigger: section,
    scroller,
    start: "top bottom",
    end: "bottom top",
    onUpdate: (self) => {
      const velocity = self.getVelocity();
      skewTo(clampSkew(velocity / 380));
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => skewTo(0), 140);
    },
    onLeave: () => skewTo(0),
    onLeaveBack: () => skewTo(0),
  });

  return () => {
    window.clearTimeout(settleTimer);
    trigger.kill();
  };
});
</script>

<section
	class="universe-ribbon"
	bind:this={section}
	aria-label={`${m.products_section_heading()} · ${m.custom_eyebrow()}`}
>
	<div class="ribbon-stage" bind:this={band}>
		<div class="ribbon-viewport">
			<div class="ribbon-belt belt-products">
				{#each repeats as rep (rep)}
					<div class="ribbon-group" aria-hidden={rep > 0}>
						{#each products as product (product.id)}
							<Link
								class="ribbon-product-link"
								variant="secondary"
								href={`/p/${product.id}`}
								tabindex={rep > 0 ? -1 : undefined}
							>
								<span dir="auto">{product.title}</span>
							</Link>
							<span class="ribbon-star" aria-hidden="true">✦</span>
						{/each}
					</div>
				{/each}
			</div>
		</div>

		<div class="ribbon-divider"></div>

		<div class="ribbon-viewport">
			<div class="ribbon-belt belt-custom">
				{#each repeats as rep (rep)}
					<div class="ribbon-group" aria-hidden={rep > 0}>
						{#each customCapabilities as label (label)}
							<a
								class="ribbon-capability-link"
								href="/#custom-software"
								tabindex={rep > 0 ? -1 : undefined}
								onclick={(event) => {
									event.preventDefault();
									scrollToSection("#custom-software");
								}}
							>
								<span dir="auto">{label}</span>
							</a>
							<span class="ribbon-dot" aria-hidden="true"></span>
						{/each}
					</div>
				{/each}
			</div>
		</div>
	</div>
</section>

<style>
	.universe-ribbon {
		position: relative;
		width: 100%;
		overflow: clip;
		border-top: 1px solid var(--border);
		border-bottom: 1px solid var(--border);
		background: var(--canvas);
		padding-block: calc(var(--layout-column-gap) * 1.15);
	}

	.ribbon-stage {
		display: flex;
		flex-direction: column;
		gap: calc(var(--layout-column-gap) * 0.9);
		transform-origin: center center;
	}

	.ribbon-viewport {
		width: 100%;
		overflow: hidden;
		direction: ltr;
	}

	.ribbon-belt {
		display: flex;
		width: max-content;
		align-items: center;
		will-change: transform;
	}

	.ribbon-group {
		display: flex;
		align-items: center;
		gap: clamp(1.25rem, 2.6vw, 3rem);
		padding-inline-end: clamp(1.25rem, 2.6vw, 3rem);
	}

	.belt-products {
		animation: ribbon-forward 38s linear infinite;
	}

	.belt-custom {
		animation: ribbon-reverse 46s linear infinite;
	}

	.ribbon-viewport:hover .ribbon-belt {
		animation-play-state: paused;
	}

	:global(.ribbon-product-link) {
		color: var(--foreground);
		font-size: clamp(1.35rem, 2.5vw, 2.75rem);
		font-weight: var(--font-weight-regular);
		letter-spacing: var(--tracking-heading);
		line-height: 1.05;
		text-decoration: none;
		white-space: nowrap;
		transition: color 0.3s ease;
	}

	:global(.ribbon-product-link:hover),
	:global(.ribbon-product-link:focus-visible) {
		color: var(--brand-primary);
		text-decoration: none;
	}

	.ribbon-star {
		color: var(--brand-primary);
		font-size: clamp(0.8rem, 1.1vw, 1.25rem);
		opacity: 0.72;
		user-select: none;
	}

	.ribbon-divider {
		width: 100%;
		height: 1px;
		background: var(--border);
		opacity: 0.6;
	}

	.ribbon-capability-link {
		color: var(--muted-foreground);
		font-size: clamp(0.78rem, 1.05vw, 1.02rem);
		font-weight: var(--font-weight-medium);
		letter-spacing: 0.08em;
		text-transform: uppercase;
		text-decoration: none;
		white-space: nowrap;
		transition: color 0.3s ease;
	}

	:global(html[dir='rtl']) .ribbon-capability-link {
		letter-spacing: 0;
	}

	.ribbon-capability-link:hover,
	.ribbon-capability-link:focus-visible {
		color: var(--foreground);
	}

	.ribbon-dot {
		width: 0.28rem;
		height: 0.28rem;
		border-radius: 50%;
		background: var(--border);
		flex: 0 0 auto;
	}

	@keyframes ribbon-forward {
		from {
			transform: translate3d(0, 0, 0);
		}
		to {
			transform: translate3d(-33.3333%, 0, 0);
		}
	}

	@keyframes ribbon-reverse {
		from {
			transform: translate3d(-33.3333%, 0, 0);
		}
		to {
			transform: translate3d(0, 0, 0);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.belt-products,
		.belt-custom {
			animation: none;
		}
	}
</style>
