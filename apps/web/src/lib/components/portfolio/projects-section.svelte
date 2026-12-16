<script lang="ts">
import { onMount } from "svelte";
import { products } from "@mulverse/content/products";
import {
  PRODUCT_COPY,
  PRODUCT_PLATFORM_LABELS,
} from "#lib/content/product-copy.js";
import { gsap } from "#lib/motion/gsap.js";
import { Link, prefersReducedMotion } from "@mulverse/ui";
import { m } from "#lib/paraglide/messages.js";
import CtaButton from "./cta-button.svelte";

type Props = {
  allProjects?: boolean;
};

let { allProjects = false }: Props = $props();
const projects = products;
let showcaseRoot: HTMLElement | undefined = $state();

const titleText = $derived(
  allProjects ? m.projects_heading() : m.products_section_heading(),
);
const titleIsArabic = $derived(/[\u0600-\u06ff]/u.test(titleText));
const titleCharacters = $derived(
  [...titleText].map((character) => (character === " " ? "\u00a0" : character)),
);

function revealTitle(node: HTMLElement) {
  if (prefersReducedMotion()) {
    node.classList.add("reveal-ready", "visible");
    return;
  }

  node.classList.add("reveal-ready");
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
  if (prefersReducedMotion() || !showcaseRoot) return;
  const scroller = document.getElementById("main-content") ?? undefined;
  const context = gsap.context(() => {
    const frames =
      showcaseRoot?.querySelectorAll<HTMLElement>(".featured-image") ?? [];
    for (const frame of frames) {
      const inner = frame.querySelector<HTMLElement>(
        "img, .architecture-artwork",
      );
      if (!inner) continue;
      gsap.fromTo(
        inner,
        { yPercent: -6, scale: 1.09 },
        {
          yPercent: 6,
          scale: 1.09,
          ease: "none",
          scrollTrigger: {
            trigger: frame,
            scroller,
            start: "top bottom",
            end: "bottom top",
            scrub: true,
            invalidateOnRefresh: true,
          },
        },
      );
    }
  }, showcaseRoot);

  return () => context.revert();
});
</script>

{#snippet productVisual(project: (typeof projects)[number], eager = false)}
	{@const copy = PRODUCT_COPY[project.id]}
	<div
		class="featured-image"
		class:is-architecture={copy.visualMode === 'architecture'}
	>
		{#if copy.visualMode === 'screenshot'}
			<img
				src={project.image}
				alt={copy.mediaAlt?.[0]?.() ?? project.title}
				loading={eager ? 'eager' : 'lazy'}
			/>
		{:else}
			<div class="architecture-artwork" aria-hidden="true">
				<span class="architecture-watermark">{project.title}</span>
				<svg class="architecture-svg" viewBox="0 0 640 400" preserveAspectRatio="xMidYMid slice">
					{#if project.id === 'orbis'}
						<g class="plate-orbis-orbit">
							<circle cx="320" cy="200" r="168" class="svg-stroke-soft svg-dashed" />
							<circle cx="320" cy="200" r="134" class="svg-stroke-soft" />
							<circle cx="320" cy="200" r="88" class="svg-stroke-accent" />
							<circle cx="224" cy="144" r="5" class="svg-dot" />
							<circle cx="416" cy="256" r="5" class="svg-dot" />
						</g>
						<circle cx="320" cy="200" r="36" class="svg-stroke-soft" />
						<line x1="150" y1="200" x2="490" y2="200" class="svg-stroke-soft" />
						<line x1="320" y1="30" x2="320" y2="370" class="svg-stroke-soft" />
					{:else if project.id === 'pharsy'}
						<g transform="translate(155, 84)" class="plate-pharsy-planes">
							<rect x="44" y="34" width="248" height="168" rx="14" class="svg-stroke-soft plane-back" />
							<rect x="20" y="54" width="248" height="168" rx="14" class="svg-stroke-accent plane-mid" />
							<rect x="68" y="14" width="248" height="168" rx="14" class="svg-stroke-soft plane-front" />
							<line x1="96" y1="68" x2="288" y2="68" class="svg-stroke-soft" />
							<line x1="96" y1="104" x2="246" y2="104" class="svg-stroke-accent" />
							<line x1="96" y1="138" x2="210" y2="138" class="svg-stroke-soft" />
						</g>
					{:else if project.id === 'safar'}
						<path d="M70 290 Q 250 70, 570 150" class="svg-stroke-accent plate-safar-arc" />
						<path d="M110 320 Q 315 168, 525 268" class="svg-stroke-soft" />
						<circle cx="155" cy="214" r="5" class="svg-dot plate-node" />
						<circle cx="325" cy="142" r="6" class="svg-dot plate-node" />
						<circle cx="496" cy="154" r="5" class="svg-dot plate-node" />
						<circle r="4.5" class="svg-dot">
							<animateMotion dur="7.5s" repeatCount="indefinite" path="M70 290 Q 250 70, 570 150" />
						</circle>
					{:else}
						<circle cx="320" cy="200" r="142" class="svg-stroke-soft" />
						<circle cx="320" cy="200" r="96" class="svg-stroke-soft svg-dashed" />
						<path d="M84 205 L182 205 L218 142 L258 262 L304 152 L344 234 L386 180 L432 205 L556 205" class="svg-stroke-accent plate-painfx-wave" />
						<circle cx="304" cy="152" r="5" class="svg-dot plate-node" />
						<circle cx="386" cy="180" r="5" class="svg-dot plate-node" />
					{/if}
				</svg>
			</div>
		{/if}
	</div>
{/snippet}

{#if allProjects}
<div bind:this={showcaseRoot} class="all-projects-wrap">
<section
	class="titleContainer allProjectsTitleContainer layout-block-inner"
>
	<div class="all-projects-heading">
		<h1 class="title allProjectsTitle" aria-label={titleText}>
			{titleText}
		</h1>
		<div class="all-projects-index" aria-hidden="true">
			<svg class="all-projects-scroll-mark" viewBox="0 0 32 32">
				<path d="M4 4 28 28M28 28V8M28 28H8" />
			</svg>
		</div>
	</div>
</section>

<section class="all-projects-section layout-block-inner">
	<div class="all-projects-grid">
		{#each projects as project, index (project.id)}
			{@const copy = PRODUCT_COPY[project.id]}
			<Link
				class="featured-card all-project-card"
				variant="secondary"
				href={`/p/${project.id}`}
				id={project.id}
				aria-label={m.view_product({ product: project.title })}
				data-sveltekit-reset={false}
			>
				{@render productVisual(project, index < 2)}
				<div class="featured-meta">
					<p class="featured-category">
						{copy.category()} · {project.platforms.map((platform) => PRODUCT_PLATFORM_LABELS[platform]()).join(' · ')}
					</p>
					<h2 class="featured-name" aria-label={project.title}>
						<svg class="featured-arrow" viewBox="0 0 32 32" aria-hidden="true">
							<path d="M4 16h23M17 5l11 11-11 11" />
						</svg>
						{#if /[\u0600-\u06ff]/u.test(project.title)}
							<span class="titleReveal arabicTitleReveal" use:revealTitle aria-hidden="true">{project.title}</span>
						{:else}
							<span class="titleReveal" use:revealTitle aria-hidden="true">
								{#each [...project.title] as character, characterIndex (`all-${project.id}-${characterIndex}`)}
									<span class="char" style={`--i: ${characterIndex}`}>
										{character === ' ' ? '\u00a0' : character}
									</span>
								{/each}
							</span>
						{/if}
					</h2>
					<p class="featured-summary">{copy.summary()}</p>
				</div>
			</Link>
		{/each}
	</div>
</section>
</div>
{:else}
<section id="products" class="products-showcase" bind:this={showcaseRoot}>
	<div class="featured-heading layout-grid-inner">
		<h2 class="title" class:arabicTitle={titleIsArabic} aria-label={titleText}>
			{#if titleIsArabic}
				<span class="titleReveal arabicTitleReveal" use:revealTitle aria-hidden="true">{titleText}</span>
			{:else}
				<span class="titleReveal" use:revealTitle aria-hidden="true">
					{#each titleCharacters as character, index}
						<span class="char" style={`--i: ${index}`}>{character}</span>
					{/each}
				</span>
			{/if}
		</h2>
		<p class="featured-intro">
			{m.products_section_intro()}
		</p>
	</div>

	<div class="featured-work layout-block-inner">
		<div class="featured-grid">
			{#each projects as project, index (project.id)}
				{@const copy = PRODUCT_COPY[project.id]}
				<Link
					class="featured-card"
					variant="secondary"
					href={`/p/${project.id}`}
					aria-label={m.view_product({ product: project.title })}
					data-sveltekit-reset={false}
				>
					{@render productVisual(project, index < 2)}
					<div class="featured-meta">
						<p class="featured-category">
							{copy.category()} · {project.platforms.map((platform) => PRODUCT_PLATFORM_LABELS[platform]()).join(' · ')}
						</p>
						<h3 class="featured-name" aria-label={project.title}>
							<svg class="featured-arrow" viewBox="0 0 32 32" aria-hidden="true">
								<path d="M4 16h23M17 5l11 11-11 11" />
							</svg>
							{#if /[\u0600-\u06ff]/u.test(project.title)}
								<span class="titleReveal arabicTitleReveal" use:revealTitle aria-hidden="true">{project.title}</span>
							{:else}
								<span class="titleReveal" use:revealTitle aria-hidden="true">
									{#each [...project.title] as character, index (`${project.id}-${index}`)}
										<span class="char" style={`--i: ${index}`}>
											{character === ' ' ? '\u00a0' : character}
										</span>
									{/each}
								</span>
							{/if}
						</h3>
						<p class="featured-summary">{copy.summary()}</p>
					</div>
				</Link>
			{/each}
		</div>

		<div class="buttonContainer">
			<CtaButton href="/p" label={m.all_products()} />
		</div>
	</div>
</section>
{/if}

<style>
	.titleContainer {
		align-items: center;
		background-color: var(--canvas);
		padding-top: 0;
		padding-bottom: 0;
	}

	.titleContainer.allProjectsTitleContainer {
		position: relative;
		display: block;
		width: 100%;
		padding-top: calc(
			var(--layout-padding-block) + var(--nav-height) +
				var(--layout-column-gap)
		);
		padding-bottom: calc(var(--layout-column-gap) * 2);
	}

	.all-projects-heading {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: var(--layout-column-gap);
	}

	.title {
		grid-column: 1 / 10;
		margin: 0;
		padding-bottom: var(--layout-column-gap);
		font-size: var(--text-display);
		font-weight: var(--font-weight-medium);
		letter-spacing: var(--tracking-display);
		line-height: var(--leading-display);
	}

	.products-showcase {
		background: var(--canvas);
	}

	.featured-heading {
		align-items: end;
		padding-top: calc(var(--layout-column-gap) * 3);
		padding-bottom: calc(var(--layout-column-gap) * 1.5);
		background: var(--canvas);
	}

	.featured-heading .title {
		grid-column: 1 / 10;
		padding: 0;
		font-size: var(--text-display);
		font-weight: var(--font-weight-regular);
		letter-spacing: var(--tracking-display);
		line-height: 0.98;
	}

	.featured-heading .title.arabicTitle {
		letter-spacing: normal;
	}

	.featured-intro {
		grid-column: 11 / -1;
		max-width: 24rem;
		margin: 0;
		margin-inline-start: auto;
		margin-block-end: 0.45vw;
		font-size: var(--text-label);
		font-weight: var(--font-weight-medium);
		letter-spacing: var(--tracking-label);
		line-height: var(--leading-copy);
		text-transform: uppercase;
	}

	:global(html[dir='rtl']) .featured-intro,
	:global(html[dir='rtl']) .featured-category {
		letter-spacing: 0;
	}

	.title.allProjectsTitle {
		position: relative;
		grid-column: auto;
		width: auto;
		font-size: clamp(7.5rem, 17vw, var(--text-decorative));
		font-weight: var(--font-weight-regular);
		line-height: 0.82;
		white-space: nowrap;
		padding-bottom: 0;
	}

	.all-projects-index {
		display: flex;
		flex: 0 0 auto;
		align-items: center;
	}

	.all-projects-scroll-mark {
		width: clamp(2.75rem, 4vw, 4.5rem);
		aspect-ratio: 1;
		fill: none;
		stroke: currentColor;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-width: 1.2;
		transform: scaleX(var(--inline-direction));
	}

	.titleReveal {
		display: inline-block;
	}

	.arabicTitleReveal {
		opacity: 0;
		transform: translateY(110%);
		transition:
			opacity 0.65s cubic-bezier(0.22, 1, 0.36, 1),
			transform 0.65s cubic-bezier(0.22, 1, 0.36, 1);
	}

	.arabicTitleReveal:global(.visible) {
		opacity: 1;
		transform: translateY(0);
	}

	.featured-name .titleReveal {
		overflow: hidden;
		vertical-align: top;
		direction: ltr;
		unicode-bidi: isolate;
	}

	.titleReveal:not(.reveal-ready) .char,
	/* svelte-ignore css_unused_selector */
	.titleReveal:global(.reveal-ready:not(.visible)) > .char {
		opacity: 0;
		transform: translateY(110%);
	}

	.char {
		display: inline-block;
		transition:
			opacity 0.65s cubic-bezier(0.22, 1, 0.36, 1),
			transform 0.65s cubic-bezier(0.22, 1, 0.36, 1);
		transition-delay: calc(28ms * var(--i));
	}

	/* svelte-ignore css_unused_selector */
	.titleReveal:global(.visible) > .char {
		opacity: 1;
		transform: translateY(0);
	}

	.featured-work {
		padding-top: calc(var(--layout-column-gap) * 1.5);
		padding-bottom: calc(var(--layout-column-gap) * 4);
		background: var(--canvas);
	}

	.featured-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		align-items: start;
		column-gap: calc(var(--layout-column-gap) * 1.5);
		row-gap: calc(var(--layout-column-gap) * 3.5);
	}

	@media (min-width: 812px) {
		:global(.featured-grid > .featured-card:nth-child(even)) {
			margin-top: calc(var(--layout-column-gap) * 2.5);
		}
	}

	:global(.featured-card) {
		display: block;
		min-width: 0;
		color: var(--foreground);
		font: inherit;
		text-decoration: none;
	}

	:global(.featured-card:hover) {
		text-decoration: none;
	}

	.featured-image {
		position: relative;
		aspect-ratio: 1.54;
		overflow: hidden;
		border-radius: calc(var(--layout-column-gap) * 0.28);
		background: color-mix(in srgb, var(--foreground) 8%, var(--canvas));
	}

	.featured-image.is-architecture {
		background:
			radial-gradient(
				ellipse at 70% 25%,
				color-mix(in srgb, var(--effect-mesh-accent-1) 18%, transparent),
				transparent 48%
			),
			linear-gradient(
				145deg,
				var(--effect-wave-secondary),
				var(--effect-wave-primary) 54%,
				var(--effect-wave-tertiary)
			);
		color: var(--brand-foreground);
	}

	.featured-image img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.architecture-artwork {
		position: relative;
		width: 100%;
		height: 100%;
		display: grid;
		place-items: center;
		overflow: hidden;
	}

	.architecture-watermark {
		position: relative;
		z-index: 1;
		font-size: clamp(3.5rem, 8vw, 7.5rem);
		font-weight: var(--font-weight-bold);
		letter-spacing: var(--tracking-display);
		line-height: 0.9;
		color: color-mix(in srgb, var(--brand-foreground) 16%, transparent);
		text-transform: uppercase;
		user-select: none;
	}

	.architecture-svg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}

	.svg-stroke-soft {
		fill: none;
		stroke: color-mix(in srgb, var(--brand-foreground) 22%, transparent);
		stroke-width: 1.25;
	}

	.svg-stroke-accent {
		fill: none;
		stroke: color-mix(in srgb, var(--brand-foreground) 65%, transparent);
		stroke-width: 1.65;
	}

	.svg-dot {
		fill: var(--brand-foreground);
	}

	.svg-dashed {
		stroke-dasharray: 5 8;
	}

	.plate-orbis-orbit {
		transform-origin: 320px 200px;
		animation: orbis-rotate 34s linear infinite;
	}

	.plane-front {
		animation: pharsy-float 7s ease-in-out infinite;
	}

	.plane-mid {
		animation: pharsy-float 7s ease-in-out -3.5s infinite;
	}

	.plate-safar-arc {
		stroke-dasharray: 10 8;
		animation: safar-route 22s linear infinite;
	}

	.plate-painfx-wave {
		stroke-dasharray: 760;
		animation: painfx-pulse 6s ease-in-out infinite;
	}

	.plate-node {
		animation: node-breathe 3.8s ease-in-out infinite;
	}

	@keyframes orbis-rotate {
		from {
			transform: rotate(0deg);
		}
		to {
			transform: rotate(360deg);
		}
	}

	@keyframes pharsy-float {
		0%,
		100% {
			transform: translateY(0);
		}
		50% {
			transform: translateY(-6px);
		}
	}

	@keyframes safar-route {
		from {
			stroke-dashoffset: 180;
		}
		to {
			stroke-dashoffset: 0;
		}
	}

	@keyframes painfx-pulse {
		0%,
		100% {
			opacity: 0.65;
		}
		50% {
			opacity: 1;
		}
	}

	@keyframes node-breathe {
		0%,
		100% {
			opacity: 0.65;
		}
		50% {
			opacity: 1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.plate-orbis-orbit,
		.plane-front,
		.plane-mid,
		.plate-safar-arc,
		.plate-painfx-wave,
		.plate-node {
			animation: none;
		}
	}

	.featured-arrow {
		width: 0;
		min-width: 0;
		height: 0.82em;
		flex: 0 0 auto;
		overflow: visible;
		fill: none;
		stroke: currentColor;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-width: 1.5;
		opacity: 0;
		transform: translateX(calc(var(--inline-direction) * -0.2em)) scaleX(var(--inline-direction));
		transition:
			width 0.4s cubic-bezier(0.2, 1, 0.3, 1),
			margin-inline-end 0.4s cubic-bezier(0.2, 1, 0.3, 1),
			opacity 0.35s ease,
			transform 0.45s cubic-bezier(0.2, 1, 0.3, 1);
	}

	:global(.featured-card:hover) .featured-arrow,
	:global(.featured-card:focus-visible) .featured-arrow {
		width: 0.82em;
		margin-inline-end: 0.16em;
		opacity: 1;
		transform: translateX(0) scaleX(var(--inline-direction));
	}

	.featured-meta {
		padding-top: calc(var(--layout-column-gap) * 0.55);
	}

	.featured-category {
		margin: 0 0 calc(var(--layout-column-gap) * 0.3);
		color: var(--muted-foreground);
		font-size: var(--text-meta);
		font-weight: var(--font-weight-medium);
		letter-spacing: var(--tracking-label);
		line-height: var(--leading-copy);
		text-transform: uppercase;
	}

	.featured-name {
		display: flex;
		align-items: center;
		margin: 0;
		font-size: var(--text-card);
		font-weight: var(--font-weight-regular);
		letter-spacing: var(--tracking-heading);
		line-height: var(--leading-display);
	}

	.featured-summary {
		margin: 0.45rem 0 0;
		color: var(--muted-foreground);
		font-size: var(--text-body);
		line-height: var(--leading-copy);
		max-width: 34rem;
	}

	.featured-name .char {
		transition-duration: 0.75s;
		transition-delay: calc(34ms * var(--i));
	}

	.all-projects-section {
		padding-top: calc(var(--layout-column-gap) * 2.5);
		padding-bottom: calc(var(--layout-column-gap) * 4);
		background: var(--canvas);
	}

	.all-projects-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		align-items: start;
		column-gap: calc(var(--layout-column-gap) * 1.5);
		row-gap: calc(var(--layout-column-gap) * 4);
	}

	@media (min-width: 812px) {
		:global(.all-projects-grid > .featured-card:nth-child(even)) {
			margin-top: calc(var(--layout-column-gap) * 2.5);
		}
	}

	.featured-image::after {
		position: absolute;
		inset: 0;
		content: "";
		pointer-events: none;
		background: linear-gradient(
			115deg,
			transparent 22%,
			rgb(255 255 255 / 12%) 50%,
			transparent 78%
		);
		transform: translateX(-125%);
		transition: transform 0.85s cubic-bezier(0.22, 1, 0.36, 1);
	}

	:global(.featured-card:hover) .featured-image::after,
	:global(.featured-card:focus-visible) .featured-image::after {
		transform: translateX(125%);
	}

	:global(.all-project-card .featured-image) {
		border-radius: calc(var(--layout-column-gap) * 0.28);
	}

	.buttonContainer {
		display: flex;
		width: 100%;
		justify-content: center;
		padding: calc(var(--layout-column-gap) * 3.5) 0
			var(--layout-column-gap);
		background-color: var(--canvas);
	}

	@media (max-width: 811px) {
		.title {
			grid-column: 1 / 7;
			font-size: var(--text-display);
			line-height: var(--leading-display);
		}

		.featured-heading {
			padding-top: calc(var(--layout-column-gap) * 2.5);
			padding-bottom: var(--layout-column-gap);
		}

		.featured-heading .title {
			grid-column: 1 / -1;
			font-size: var(--text-display);
			line-height: var(--leading-display);
		}

		.featured-intro {
			grid-column: 1 / -1;
			max-width: 85%;
			margin: 0;
			font-size: var(--text-label);
		}

		.featured-work {
			padding-top: var(--layout-column-gap);
			padding-bottom: calc(var(--layout-column-gap) * 3);
		}

		.featured-grid,
		.all-projects-grid {
			grid-template-columns: minmax(0, 1fr);
			row-gap: calc(var(--layout-column-gap) * 2.2);
		}

		.featured-image {
			aspect-ratio: 1.35;
			border-radius: calc(var(--layout-column-gap) * 0.5);
		}

		.featured-arrow {
			width: 0.82em;
			margin-inline-end: 0.16em;
			opacity: 1;
			transform: scaleX(var(--inline-direction));
		}

		.featured-meta {
			padding-top: calc(var(--layout-column-gap) * 0.6);
		}

		.featured-category {
			margin-bottom: calc(var(--layout-column-gap) * 0.25);
			font-size: var(--text-meta);
		}

		.featured-name {
			font-size: var(--text-card);
		}

		.all-projects-section {
			padding-top: var(--layout-column-gap);
			padding-bottom: calc(var(--layout-column-gap) * 3);
		}

		.title.allProjectsTitle {
			font-size: var(--text-display);
			line-height: var(--leading-display);
		}

		.all-projects-scroll-mark {
			width: clamp(2rem, 9vw, 3rem);
		}

		:global(.all-project-card .featured-image) {
			aspect-ratio: 1.35;
			border-radius: calc(var(--layout-column-gap) * 0.5);
		}
	}
</style>
