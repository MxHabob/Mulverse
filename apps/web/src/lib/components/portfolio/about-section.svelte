<script lang="ts">
import { onMount } from "svelte";
import { prefersReducedMotion } from "@mulverse/ui";
import { Logo } from "@mulverse/ui/components/ui/logo";
import { products, type ProductId } from "@mulverse/content/products";
import {
  PRODUCT_COPY,
  PRODUCT_PLATFORM_LABELS,
} from "#lib/content/product-copy.js";
import { m } from "#lib/paraglide/messages.js";
import { gsap } from "#lib/motion/gsap.js";
import { scrollToSection } from "#lib/motion/scroll-manager.js";
import CtaButton from "./cta-button.svelte";

type OrbitNodeId = ProductId | "custom-new" | "custom-modernize";

type OrbitNode = {
  id: OrbitNodeId;
  ring: "product" | "custom";
  title: string;
  tag: string;
  summary: string;
  href: string;
  platforms?: readonly (keyof typeof PRODUCT_PLATFORM_LABELS)[];
};

let section: HTMLElement;
let quote: HTMLParagraphElement;
let selectedNodeId = $state<OrbitNodeId>("authen");

const productNodes = $derived<OrbitNode[]>(
  products.map((product) => {
    const copy = PRODUCT_COPY[product.id];
    return {
      id: product.id,
      ring: "product",
      title: product.title,
      tag: copy.category(),
      summary: copy.summary(),
      href: `/p/${product.id}`,
      platforms: product.platforms,
    };
  }),
);

const customNodes = $derived<OrbitNode[]>([
  {
    id: "custom-new",
    ring: "custom",
    title: m.orbit_custom_new_title(),
    tag: m.orbit_custom_ring(),
    summary: m.orbit_custom_new_summary(),
    href: "#custom-software",
  },
  {
    id: "custom-modernize",
    ring: "custom",
    title: m.orbit_custom_modernize_title(),
    tag: m.orbit_custom_ring(),
    summary: m.orbit_custom_modernize_summary(),
    href: "#custom-software",
  },
]);

const activeNode = $derived(
  [...productNodes, ...customNodes].find(
    (node) => node.id === selectedNodeId,
  ) ?? productNodes[0],
);

const engagementPaths = $derived([
  {
    index: m.path_one_index(),
    title: m.path_one_title(),
    desc: m.path_one_desc(),
    cta: m.path_one_cta(),
    target: "#products",
  },
  {
    index: m.path_two_index(),
    title: m.path_two_title(),
    desc: m.path_two_desc(),
    cta: m.path_two_cta(),
    target: "#custom-software",
  },
  {
    index: m.path_three_index(),
    title: m.path_three_title(),
    desc: m.path_three_desc(),
    cta: m.path_three_cta(),
    target: "#custom-software",
  },
]);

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
    context = gsap.context(() => {
      gsap.fromTo(
        quote,
        { y: "-2.5rem" },
        {
          y: "2.5rem",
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

		<div class="portrait ecosystem-stage" role="region" aria-label={m.orbit_label()}>
			<svg class="ecosystem-rings" viewBox="0 0 800 480" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
				<circle cx="400" cy="230" r="95" class="ring-inner" />
				<circle cx="400" cy="230" r="180" class="ring-outer" />
				<circle cx="400" cy="230" r="275" class="ring-ambient" />
				<line x1="120" y1="230" x2="680" y2="230" class="ring-axis" />
			</svg>

			<div class="stage-topbar">
				<span class="stage-label">{m.orbit_label()}</span>
				<div class="stage-legend">
					<span class="legend-chip legend-products">{m.orbit_products_ring()} (06)</span>
					<span class="legend-chip legend-custom">{m.orbit_custom_ring()} (02)</span>
				</div>
			</div>

			<div class="stage-matrix">
				<div class="orbit-group" role="group" aria-label={m.orbit_products_ring()}>
					<p class="orbit-group-title">{m.orbit_products_ring()}</p>
					<div class="orbit-nodes">
						{#each productNodes as node (node.id)}
							<button
								type="button"
								class="orbit-node"
								class:active={selectedNodeId === node.id}
								aria-pressed={selectedNodeId === node.id}
								onclick={() => (selectedNodeId = node.id)}
							>
								<span class="node-dot node-dot-product" aria-hidden="true"></span>
								<span>{node.title}</span>
							</button>
						{/each}
					</div>
				</div>

				<div class="orbit-core" aria-hidden="true">
					<div class="orbit-core-badge">
						<Logo size="sm" class="orbit-core-logo" />
					</div>
				</div>

				<div class="orbit-group" role="group" aria-label={m.orbit_custom_ring()}>
					<p class="orbit-group-title">{m.orbit_custom_ring()}</p>
					<div class="orbit-nodes orbit-nodes-custom">
						{#each customNodes as node (node.id)}
							<button
								type="button"
								class="orbit-node orbit-node-custom"
								class:active={selectedNodeId === node.id}
								aria-pressed={selectedNodeId === node.id}
								onclick={() => (selectedNodeId = node.id)}
							>
								<span class="node-dot node-dot-custom" aria-hidden="true"></span>
								<span>{node.title}</span>
							</button>
						{/each}
					</div>
				</div>
			</div>

			<div class="stage-inspector">
				<div class="inspector-meta">
					<span class="inspector-tag">
						{activeNode.ring === 'product' ? m.product_status_ready() : m.orbit_custom_ring()} · {activeNode.tag}
					</span>
					<h3 class="inspector-title">{activeNode.title}</h3>
					<p class="inspector-summary">{activeNode.summary}</p>
					{#if activeNode.platforms?.length}
						<div class="inspector-platforms">
							{#each activeNode.platforms as platform (platform)}
								<span>{PRODUCT_PLATFORM_LABELS[platform]()}</span>
							{/each}
						</div>
					{/if}
				</div>
				<div class="inspector-action">
					{#if activeNode.href.startsWith('#')}
						<button
							type="button"
							class="inspector-link"
							onclick={() => scrollToSection(activeNode.href)}
						>
							<span>{m.nav_custom_software()}</span>
							<svg viewBox="0 0 24 24" aria-hidden="true">
								<path d="M5 12h14m-6-6 6 6-6 6" />
							</svg>
						</button>
					{:else}
						<a class="inspector-link" href={activeNode.href}>
							<span>{m.product_explore_cta()}</span>
							<svg viewBox="0 0 24 24" aria-hidden="true">
								<path d="M5 12h14m-6-6 6 6-6 6" />
							</svg>
						</a>
					{/if}
				</div>
			</div>
		</div>

		<div class="about-description">
			<p>{m.about_description()}</p>
			<p class="about-bridge">{m.about_custom_bridge()}</p>
			<div class="text-link">
				<CtaButton href="/about" label={m.about_button()} />
			</div>
		</div>
	</div>

	<div class="engagement-paths" aria-label={m.paths_heading()}>
		<p class="paths-heading">{m.paths_heading()}</p>
		<div class="paths-grid">
			{#each engagementPaths as item (item.index)}
				<button
					type="button"
					class="path-card"
					onclick={() => scrollToSection(item.target)}
				>
					<span class="path-index">{item.index}</span>
					<h3 class="path-title">{item.title}</h3>
					<p class="path-desc">{item.desc}</p>
					<span class="path-cta">
						<span>{item.cta}</span>
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<path d="M5 12h14m-6-6 6 6-6 6" />
						</svg>
					</span>
				</button>
			{/each}
		</div>
	</div>
</section>

<style>
	.about-section {
		position: relative;
		padding: calc(var(--layout-column-gap) * 3.5) var(--layout-margin)
			calc(var(--layout-column-gap) * 2.2);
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

	@media (prefers-reduced-motion: reduce) {
		.title-animation > .title-mask > span {
			transform: none;
		}
	}

	.about-content {
		margin-top: calc(var(--layout-column-gap) * 1.4);
		align-items: start;
		row-gap: calc(var(--layout-column-gap) * 1.25);
	}

	.about-quote {
		position: relative;
		grid-column: 1 / 6;
		font-size: var(--text-lead);
		font-weight: var(--font-weight-medium);
		font-style: italic;
		line-height: var(--leading-copy);
		color: var(--muted-foreground);
	}

	:global(html[dir='rtl']) .about-quote {
		font-style: normal;
	}

	.portrait.ecosystem-stage {
		position: relative;
		grid-column: 7 / 17;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		gap: clamp(1rem, 1.8vw, 1.5rem);
		min-height: clamp(23rem, 32vw, 31rem);
		padding: clamp(1.25rem, 2.2vw, 2rem);
		overflow: hidden;
		border: 1px solid color-mix(in srgb, var(--brand-foreground) 12%, transparent);
		border-radius: calc(var(--layout-column-gap) * 0.65);
		background:
			radial-gradient(
				circle at 75% 24%,
				color-mix(in srgb, var(--brand-primary) 26%, transparent),
				transparent 45%
			),
			radial-gradient(
				circle at 22% 82%,
				color-mix(in srgb, var(--brand-primary) 16%, transparent),
				transparent 42%
			),
			linear-gradient(155deg, #0b0d14 0%, #07080d 55%, #030305 100%);
		color: var(--brand-foreground);
	}

	.ecosystem-rings {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
		opacity: 0.4;
	}

	.ring-inner,
	.ring-outer,
	.ring-ambient,
	.ring-axis {
		fill: none;
		stroke: color-mix(in srgb, var(--brand-foreground) 14%, transparent);
		stroke-width: 1;
	}

	.ring-inner {
		stroke: color-mix(in srgb, var(--brand-primary) 42%, transparent);
		stroke-dasharray: 4 5;
	}

	.ring-ambient {
		stroke-dasharray: 2 8;
	}

	.stage-topbar {
		position: relative;
		z-index: 1;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
	}

	.stage-label {
		font-size: var(--text-meta);
		font-weight: var(--font-weight-semibold);
		letter-spacing: var(--tracking-label);
		text-transform: uppercase;
		color: color-mix(in srgb, var(--brand-foreground) 72%, transparent);
	}

	:global(html[dir='rtl']) .stage-label,
	:global(html[dir='rtl']) .orbit-group-title,
	:global(html[dir='rtl']) .paths-heading,
	:global(html[dir='rtl']) .inspector-tag {
		letter-spacing: 0;
	}

	.stage-legend {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.legend-chip {
		padding: 0.25rem 0.65rem;
		border-radius: var(--radius-full);
		font-size: var(--text-meta);
		background: color-mix(in srgb, var(--brand-foreground) 8%, transparent);
		border: 1px solid color-mix(in srgb, var(--brand-foreground) 14%, transparent);
	}

	.legend-custom {
		border-color: color-mix(in srgb, var(--brand-primary) 55%, transparent);
		background: color-mix(in srgb, var(--brand-primary) 18%, transparent);
	}

	.stage-matrix {
		position: relative;
		z-index: 1;
		display: grid;
		grid-template-columns: 1.4fr auto 1fr;
		align-items: center;
		gap: clamp(0.85rem, 1.5vw, 1.5rem);
	}

	.orbit-group {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.orbit-group-title {
		margin: 0;
		font-size: var(--text-meta);
		font-weight: var(--font-weight-medium);
		letter-spacing: var(--tracking-label);
		text-transform: uppercase;
		color: color-mix(in srgb, var(--brand-foreground) 58%, transparent);
	}

	.orbit-nodes {
		display: flex;
		flex-wrap: wrap;
		gap: 0.45rem;
	}

	.orbit-nodes-custom {
		flex-direction: column;
	}

	.orbit-node {
		display: inline-flex;
		align-items: center;
		gap: 0.45rem;
		padding: 0.45rem 0.8rem;
		border: 1px solid color-mix(in srgb, var(--brand-foreground) 18%, transparent);
		border-radius: var(--radius-full);
		background: color-mix(in srgb, var(--brand-foreground) 6%, transparent);
		color: var(--brand-foreground);
		font-size: var(--text-label);
		font-weight: var(--font-weight-medium);
		text-align: start;
		cursor: pointer;
		transition:
			background-color var(--duration-normal) var(--ease-standard),
			border-color var(--duration-normal) var(--ease-standard),
			transform var(--duration-fast) var(--ease-standard);
	}

	.orbit-node:hover {
		border-color: color-mix(in srgb, var(--brand-foreground) 48%, transparent);
		transform: translateY(-1px);
	}

	.orbit-node.active {
		border-color: var(--brand-primary);
		background: var(--brand-primary);
		color: var(--brand-foreground);
	}

	.orbit-node-custom {
		border-radius: 0.65rem;
	}

	.node-dot {
		width: 0.42rem;
		height: 0.42rem;
		border-radius: 50%;
		flex: 0 0 auto;
	}

	.node-dot-product {
		background: var(--brand-foreground);
	}

	.node-dot-custom {
		background: var(--brand-primary);
	}

	.orbit-node.active .node-dot {
		background: var(--brand-foreground);
	}

	.orbit-core {
		display: grid;
		place-items: center;
	}

	.orbit-core-badge {
		display: grid;
		place-items: center;
		width: clamp(3.4rem, 4.5vw, 4.5rem);
		height: clamp(3.4rem, 4.5vw, 4.5rem);
		border-radius: 50%;
		border: 1px solid color-mix(in srgb, var(--brand-primary) 65%, transparent);
		background: radial-gradient(
			circle,
			color-mix(in srgb, var(--brand-primary) 34%, #0d101b),
			#06070b
		);
		box-shadow: 0 0 36px -8px color-mix(in srgb, var(--brand-primary) 70%, transparent);
	}

	:global(.orbit-core-logo) {
		height: 1.05rem;
		width: auto;
		color: var(--brand-foreground);
	}

	.stage-inspector {
		position: relative;
		z-index: 1;
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		justify-content: space-between;
		gap: 1rem;
		padding: clamp(0.9rem, 1.5vw, 1.35rem);
		border: 1px solid color-mix(in srgb, var(--brand-foreground) 14%, transparent);
		border-radius: 0.85rem;
		background: color-mix(in srgb, var(--brand-background) 78%, transparent);
		backdrop-filter: blur(12px);
	}

	.inspector-meta {
		flex: 1 1 18rem;
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
	}

	.inspector-tag {
		font-size: var(--text-meta);
		letter-spacing: var(--tracking-label);
		text-transform: uppercase;
		color: color-mix(in srgb, var(--brand-primary) 72%, var(--brand-foreground));
	}

	.inspector-title {
		margin: 0;
		font-size: clamp(1.1rem, 1.65vw, 1.45rem);
		font-weight: var(--font-weight-semibold);
		line-height: var(--leading-heading);
	}

	.inspector-summary {
		margin: 0;
		font-size: var(--text-body);
		line-height: var(--leading-copy);
		color: color-mix(in srgb, var(--brand-foreground) 84%, transparent);
	}

	.inspector-platforms {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		padding-top: 0.2rem;
	}

	.inspector-platforms span {
		padding: 0.18rem 0.55rem;
		border-radius: var(--radius-full);
		background: color-mix(in srgb, var(--brand-foreground) 10%, transparent);
		font-size: var(--text-meta);
	}

	.inspector-link {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.6rem 1.05rem;
		border: 1px solid color-mix(in srgb, var(--brand-foreground) 25%, transparent);
		border-radius: var(--radius-full);
		background: transparent;
		color: var(--brand-foreground);
		font-size: var(--text-label);
		font-weight: var(--font-weight-medium);
		text-decoration: none;
		cursor: pointer;
		transition:
			background-color var(--duration-normal) var(--ease-standard),
			border-color var(--duration-normal) var(--ease-standard);
	}

	.inspector-link:hover {
		border-color: var(--brand-primary);
		background: var(--brand-primary);
	}

	.inspector-link svg,
	.path-cta svg {
		width: 1rem;
		height: 1rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.75;
		stroke-linecap: round;
		stroke-linejoin: round;
		transform: scaleX(var(--inline-direction));
	}

	.about-description {
		grid-column: 7 / 16;
		display: flex;
		flex-direction: column;
		gap: 0.9rem;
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
		margin-top: 0.35rem;
	}

	.engagement-paths {
		margin-top: calc(var(--layout-column-gap) * 1.8);
		padding-top: calc(var(--layout-column-gap) * 1.1);
		border-top: 1px solid var(--border);
	}

	.paths-heading {
		margin: 0 0 1.25rem;
		color: var(--muted-foreground);
		font-size: var(--text-label);
		font-weight: var(--font-weight-semibold);
		letter-spacing: var(--tracking-label);
		text-transform: uppercase;
	}

	.paths-grid {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: clamp(0.85rem, 1.5vw, 1.5rem);
	}

	.path-card {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.65rem;
		padding: clamp(1.15rem, 1.8vw, 1.65rem);
		border: 1px solid var(--border);
		border-radius: 0.85rem;
		background: color-mix(in srgb, var(--canvas) 94%, var(--foreground));
		color: var(--foreground);
		text-align: start;
		cursor: pointer;
		transition:
			border-color var(--duration-normal) var(--ease-standard),
			transform var(--duration-normal) var(--ease-standard),
			box-shadow var(--duration-normal) var(--ease-standard);
	}

	.path-card:hover {
		border-color: var(--brand-primary);
		transform: translateY(-2px);
		box-shadow: var(--shadow-sm);
	}

	.path-index {
		font-size: var(--text-meta);
		font-weight: var(--font-weight-bold);
		color: var(--brand-primary);
	}

	.path-title {
		margin: 0;
		font-size: clamp(1.15rem, 1.5vw, 1.4rem);
		font-weight: var(--font-weight-semibold);
		line-height: var(--leading-heading);
	}

	.path-desc {
		margin: 0;
		flex: 1;
		color: var(--muted-foreground);
		font-size: var(--text-body);
		line-height: var(--leading-copy);
	}

	.path-cta {
		display: inline-flex;
		align-items: center;
		gap: 0.45rem;
		padding-top: 0.25rem;
		font-size: var(--text-label);
		font-weight: var(--font-weight-semibold);
		color: var(--foreground);
	}

	.path-card:hover .path-cta {
		color: var(--brand-primary);
	}

	@media (max-width: 1024px) {
		.about-quote {
			grid-column: 1 / -1;
		}

		.portrait.ecosystem-stage,
		.about-description {
			grid-column: 1 / -1;
		}

		.stage-matrix {
			grid-template-columns: 1fr;
		}

		.orbit-core {
			display: none;
		}

		.paths-grid {
			grid-template-columns: 1fr;
		}
	}

	@media (max-width: 811px) {
		.about-section {
			padding-top: calc(var(--layout-column-gap) * 2.5);
		}

		.about-title {
			font-size: var(--text-display);
			line-height: var(--leading-display);
		}

		.about-content {
			row-gap: 1.5rem;
		}

		.portrait.ecosystem-stage {
			grid-row: 1;
			border-radius: calc(var(--layout-column-gap) * 0.5);
		}

		.about-quote {
			grid-row: 2;
		}

		.about-description {
			grid-row: 3;
		}
	}
</style>
