<script lang="ts">
import { gsap } from "#lib/motion/gsap.js";
import { products } from "@mulverse/content/products";
import {
  PRODUCT_COPY,
  PRODUCT_PLATFORM_LABELS,
  type ProductDomainFilter,
} from "#lib/content/product-copy.js";
import { Link, prefersReducedMotion } from "@mulverse/ui";
import { m } from "#lib/paraglide/messages.js";
import CtaButton from "./cta-button.svelte";

type Props = {
  allProjects?: boolean;
};

let { allProjects = false }: Props = $props();
let activeDomain = $state<ProductDomainFilter>("all");

const filterTabs = $derived<{ id: ProductDomainFilter; label: string }[]>([
  { id: "all", label: m.products_filter_all() },
  { id: "ai", label: m.products_filter_ai() },
  { id: "operations", label: m.products_filter_operations() },
  { id: "vertical", label: m.products_filter_vertical() },
]);

const projects = $derived(
  allProjects
    ? products
    : activeDomain === "all"
      ? products
      : products.filter(
          (product) => PRODUCT_COPY[product.id].domain === activeDomain,
        ),
);

const titleText = $derived(
  allProjects ? m.projects_heading() : m.products_section_heading(),
);
const titleIsArabic = $derived(/[\u0600-\u06ff]/u.test(titleText));
const projectCount = $derived(
  new Intl.NumberFormat(titleIsArabic ? "ar" : "en", {
    minimumIntegerDigits: 2,
  }).format(projects.length),
);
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

function productTilt(node: HTMLElement) {
  if (prefersReducedMotion()) return;

  const image = node.matches(".featured-image")
    ? node
    : node.querySelector<HTMLElement>(".featured-image");
  if (!image) return;

  const rotateXTo = gsap.quickTo(image, "rotationX", {
    duration: 0.45,
    ease: "power3.out",
  });
  const rotateYTo = gsap.quickTo(image, "rotationY", {
    duration: 0.45,
    ease: "power3.out",
  });
  const onPointerMove = (event: PointerEvent): void => {
    if (event.pointerType !== "mouse") return;
    const bounds = image.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;

    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    gsap.set(image, { transformPerspective: 1100 });
    rotateYTo(x * 4);
    rotateXTo(y * -4);
  };
  const resetTilt = (): void => {
    rotateXTo(0);
    rotateYTo(0);
  };

  image.addEventListener("pointermove", onPointerMove);
  image.addEventListener("pointerleave", resetTilt);

  return {
    destroy() {
      image.removeEventListener("pointermove", onPointerMove);
      image.removeEventListener("pointerleave", resetTilt);
      gsap.killTweensOf(image);
      image.style.removeProperty("transform");
    },
  };
}
</script>

{#if allProjects}
<section
	class="titleContainer allProjectsTitleContainer layout-block-inner"
>
	<div class="all-projects-heading">
		<h1 class="title allProjectsTitle" aria-label={titleText}>
			{titleText}
		</h1>
		<div class="all-projects-index" role="img" aria-label={m.projects_count({ count: projects.length })}>
			<span class="all-projects-count" aria-hidden="true">{projectCount}</span>
			<svg class="all-projects-scroll-mark" viewBox="0 0 32 32" aria-hidden="true">
				<path d="M4 4 28 28M28 28V8M28 28H8" />
			</svg>
		</div>
	</div>
</section>

<section class="all-projects-section layout-block-inner">
	<div class="all-projects-grid">
		{#each projects as project, index (project.id)}
			<Link
				class="featured-card all-project-card"
				variant="secondary"
				href={`/p/${project.id}`}
				id={project.id}
				aria-label={m.view_product({ product: project.title })}
				data-sveltekit-reset={false}
			>
				<div class="featured-image" use:productTilt>
					<img src={project.image} alt={project.title} loading={index < 2 ? 'eager' : 'lazy'} />
				</div>
				<div class="featured-meta">
					<p class="featured-category">{PRODUCT_COPY[project.id].category()}</p>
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
				</div>
			</Link>
		{/each}
	</div>
</section>
{:else}
<section id="products" class="products-showcase">
	<div class="featured-heading layout-grid-inner">
		<div class="products-heading-left">
			<p class="products-eyebrow">{m.products_section_eyebrow()}</p>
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
		</div>
		<p class="featured-intro">
			{m.products_section_intro()}
		</p>
	</div>

	<div class="layout-block-inner">
		<div class="products-filter-bar" role="tablist" aria-label={m.products_section_heading()}>
			{#each filterTabs as tab (tab.id)}
				<button
					type="button"
					role="tab"
					class="products-filter-tab"
					class:active={activeDomain === tab.id}
					aria-selected={activeDomain === tab.id}
					onclick={() => (activeDomain = tab.id)}
				>
					{tab.label}
				</button>
			{/each}
		</div>
	</div>

	<div class="featured-work layout-block-inner">
		<div class="featured-grid">
			{#each projects as project (project.id)}
				{@const copy = PRODUCT_COPY[project.id]}
				<Link
					class="featured-card"
					variant="secondary"
					href={`/p/${project.id}`}
					aria-label={m.view_product({ product: project.title })}
					data-sveltekit-reset={false}
				>
					<div
						class="featured-image"
						class:is-architecture={copy.visualMode === 'architecture'}
						style={`--card-primary: ${project.primary}; --card-secondary: ${project.secondary};`}
						use:productTilt
					>
						<div class="card-badges" aria-hidden="true">
							<span class="card-status-pill">{m.product_status_ready()}</span>
							<span class="card-platform-group">
								{#each project.platforms as platform (platform)}
									<span class="card-platform-pill">{PRODUCT_PLATFORM_LABELS[platform]()}</span>
								{/each}
							</span>
						</div>

						{#if copy.visualMode === 'screenshot'}
							<img
								src={project.image}
								alt={copy.mediaAlt?.[0]?.() ?? project.title}
								loading="lazy"
							/>
						{:else}
							<div class="architecture-artwork" aria-hidden="true">
								<svg class="architecture-svg" viewBox="0 0 640 400" preserveAspectRatio="xMidYMid slice">
									<defs>
										<radialGradient id={`grad-${project.id}`} cx="72%" cy="28%" r="65%">
											<stop offset="0%" stop-color="var(--card-primary)" stop-opacity="0.45" />
											<stop offset="100%" stop-color="var(--card-secondary)" stop-opacity="0" />
										</radialGradient>
									</defs>
									<rect width="640" height="400" fill={`url(#grad-${project.id})`} />
									{#if project.id === 'orbis'}
										<circle cx="320" cy="200" r="145" class="svg-stroke-soft" />
										<circle cx="320" cy="200" r="90" class="svg-stroke-accent" />
										<circle cx="320" cy="200" r="36" class="svg-stroke-strong" />
										<line x1="175" y1="200" x2="465" y2="200" class="svg-stroke-soft" />
										<line x1="320" y1="55" x2="320" y2="345" class="svg-stroke-soft" />
										<circle cx="230" cy="145" r="7" class="svg-dot-accent" />
										<circle cx="410" cy="145" r="7" class="svg-dot-accent" />
										<circle cx="410" cy="255" r="7" class="svg-dot-strong" />
										<circle cx="230" cy="255" r="7" class="svg-dot-accent" />
									{:else if project.id === 'pharsy'}
										<g transform="translate(150, 82)">
											<rect x="40" y="30" width="260" height="175" rx="18" class="svg-stroke-soft" />
											<rect x="16" y="54" width="260" height="175" rx="18" class="svg-stroke-accent" />
											<rect x="64" y="8" width="260" height="175" rx="18" class="svg-stroke-strong" />
											<line x1="94" y1="62" x2="294" y2="62" class="svg-stroke-soft" />
											<line x1="94" y1="100" x2="250" y2="100" class="svg-stroke-accent" />
											<line x1="94" y1="138" x2="215" y2="138" class="svg-stroke-soft" />
										</g>
									{:else if project.id === 'safar'}
										<path d="M80 285 Q 245 75, 560 155" class="svg-stroke-accent" />
										<path d="M110 315 Q 315 170, 520 265" class="svg-stroke-soft" />
										<circle cx="155" cy="215" r="8" class="svg-dot-strong" />
										<circle cx="325" cy="145" r="9" class="svg-dot-accent" />
										<circle cx="495" cy="155" r="8" class="svg-dot-strong" />
									{:else}
										<circle cx="320" cy="200" r="130" class="svg-stroke-soft" />
										<path d="M90 205 L185 205 L220 140 L260 265 L305 155 L345 235 L385 180 L430 205 L550 205" class="svg-stroke-accent" />
										<circle cx="305" cy="155" r="7" class="svg-dot-accent" />
										<circle cx="385" cy="180" r="7" class="svg-dot-strong" />
									{/if}
								</svg>
								<span class="architecture-monogram">{project.title}</span>
							</div>
						{/if}
					</div>
					<div class="featured-meta">
						<p class="featured-category">{copy.category()}</p>
						<h3 class="featured-name" aria-label={project.title}>
							<svg class="featured-arrow" viewBox="0 0 32 32" aria-hidden="true">
								<path d="M4 16h23M17 5l11 11-11 11" />
							</svg>
							<span>{project.title}</span>
						</h3>
						<p class="featured-summary">{copy.summary()}</p>
						<span class="featured-explore">
							<span>{m.product_explore_cta()}</span>
							<svg viewBox="0 0 24 24" aria-hidden="true">
								<path d="M5 12h14m-6-6 6 6-6 6" />
							</svg>
						</span>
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
		row-gap: 1.25rem;
		padding-top: calc(var(--layout-column-gap) * 2.4);
		padding-bottom: calc(var(--layout-column-gap) * 1.1);
		background: var(--canvas);
	}

	.products-heading-left {
		grid-column: 1 / 10;
		display: flex;
		flex-direction: column;
		gap: 0.65rem;
	}

	.products-eyebrow {
		margin: 0;
		color: var(--brand-primary);
		font-size: var(--text-label);
		font-weight: var(--font-weight-semibold);
		letter-spacing: var(--tracking-label);
		text-transform: uppercase;
	}

	:global(html[dir='rtl']) .products-eyebrow,
	:global(html[dir='rtl']) .featured-intro,
	:global(html[dir='rtl']) .featured-category {
		letter-spacing: 0;
	}

	.featured-heading .title {
		grid-column: auto;
		padding: 0;
		font-size: var(--text-display);
		font-weight: var(--font-weight-medium);
		letter-spacing: var(--tracking-display);
		line-height: 1.02;
	}

	.featured-heading .title.arabicTitle {
		letter-spacing: normal;
	}

	.featured-intro {
		grid-column: 10 / -1;
		max-width: 28rem;
		margin: 0;
		margin-inline-start: auto;
		color: var(--muted-foreground);
		font-size: var(--text-body);
		font-weight: var(--font-weight-regular);
		line-height: var(--leading-copy);
	}

	.products-filter-bar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.55rem;
		padding-bottom: 0.5rem;
	}

	.products-filter-tab {
		padding: 0.55rem 1.05rem;
		border: 1px solid var(--border);
		border-radius: var(--radius-full);
		background: transparent;
		color: var(--muted-foreground);
		font-size: var(--text-label);
		font-weight: var(--font-weight-medium);
		cursor: pointer;
		transition:
			background-color var(--duration-normal) var(--ease-standard),
			border-color var(--duration-normal) var(--ease-standard),
			color var(--duration-normal) var(--ease-standard);
	}

	.products-filter-tab:hover {
		border-color: var(--foreground);
		color: var(--foreground);
	}

	.products-filter-tab.active {
		border-color: var(--foreground);
		background: var(--foreground);
		color: var(--background);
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
		flex-direction: column;
		align-items: center;
		gap: calc(var(--layout-column-gap) * 2);
	}

	.all-projects-count {
		font-size: clamp(2rem, 4vw, 4.5rem);
		font-weight: var(--font-weight-regular);
		line-height: 1;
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
		padding-top: calc(var(--layout-column-gap) * 0.9);
		padding-bottom: calc(var(--layout-column-gap) * 3);
		background: var(--canvas);
	}

	.featured-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		column-gap: calc(var(--layout-column-gap) * 1.1);
		row-gap: calc(var(--layout-column-gap) * 2.1);
		perspective: 1400px;
		perspective-origin: 50% 40%;
	}

	:global(.featured-card) {
		display: block;
		min-width: 0;
		color: var(--foreground);
		font: inherit;
		text-decoration: none;
		transform-style: preserve-3d;
	}

	:global(.featured-card:hover) {
		text-decoration: none;
	}

	.featured-image {
		position: relative;
		aspect-ratio: 1.54;
		overflow: hidden;
		border: 1px solid var(--border);
		border-radius: clamp(0.75rem, 1.4vw, 1.35rem);
		background: color-mix(in srgb, var(--foreground) 6%, var(--canvas));
		transform-style: preserve-3d;
		will-change: transform;
	}

	.featured-image.is-architecture {
		background: linear-gradient(
			145deg,
			color-mix(in srgb, var(--card-secondary) 82%, #07080d),
			#07080d 85%
		);
		color: var(--brand-foreground);
		border-color: color-mix(in srgb, var(--brand-foreground) 12%, transparent);
	}

	.featured-image img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		transition: transform 0.6s var(--ease-standard);
	}

	:global(.featured-card:hover) .featured-image img {
		transform: scale(1.025);
	}

	.card-badges {
		position: absolute;
		z-index: 2;
		inset-block-start: 0.85rem;
		inset-inline: 0.85rem;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
		pointer-events: none;
	}

	.card-status-pill,
	.card-platform-pill {
		padding: 0.22rem 0.6rem;
		border-radius: var(--radius-full);
		font-size: var(--text-meta);
		font-weight: var(--font-weight-medium);
		backdrop-filter: blur(8px);
	}

	.card-status-pill {
		background: color-mix(in srgb, var(--brand-background) 74%, transparent);
		border: 1px solid color-mix(in srgb, var(--brand-foreground) 18%, transparent);
		color: var(--brand-foreground);
	}

	.card-platform-group {
		display: inline-flex;
		flex-wrap: wrap;
		gap: 0.3rem;
	}

	.card-platform-pill {
		background: color-mix(in srgb, var(--brand-foreground) 85%, transparent);
		color: var(--brand-text);
	}

	.featured-image.is-architecture .card-platform-pill {
		background: color-mix(in srgb, var(--brand-foreground) 12%, transparent);
		color: var(--brand-foreground);
		border: 1px solid color-mix(in srgb, var(--brand-foreground) 16%, transparent);
	}

	.architecture-artwork {
		position: relative;
		width: 100%;
		height: 100%;
		display: grid;
		place-items: center;
	}

	.architecture-svg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}

	.svg-stroke-soft {
		fill: none;
		stroke: color-mix(in srgb, var(--brand-foreground) 16%, transparent);
		stroke-width: 1.5;
	}

	.svg-stroke-accent {
		fill: none;
		stroke: var(--card-primary, var(--brand-primary));
		stroke-width: 2.2;
	}

	.svg-stroke-strong {
		fill: none;
		stroke: color-mix(in srgb, var(--brand-foreground) 42%, transparent);
		stroke-width: 1.75;
	}

	.svg-dot-accent {
		fill: var(--card-primary, var(--brand-primary));
	}

	.svg-dot-strong {
		fill: var(--brand-foreground);
	}

	.architecture-monogram {
		position: relative;
		z-index: 1;
		font-size: clamp(1.35rem, 2.5vw, 2.2rem);
		font-weight: var(--font-weight-semibold);
		letter-spacing: var(--tracking-heading);
		color: color-mix(in srgb, var(--brand-foreground) 92%, transparent);
		padding: 0.45rem 1.1rem;
		border: 1px solid color-mix(in srgb, var(--brand-foreground) 18%, transparent);
		border-radius: var(--radius-full);
		background: color-mix(in srgb, var(--brand-background) 55%, transparent);
		backdrop-filter: blur(8px);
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
		padding-top: 1rem;
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
	}

	.featured-category {
		margin: 0;
		color: var(--muted-foreground);
		font-size: var(--text-meta);
		font-weight: var(--font-weight-semibold);
		letter-spacing: var(--tracking-label);
		line-height: var(--leading-copy);
		text-transform: uppercase;
	}

	.featured-name {
		display: flex;
		align-items: center;
		margin: 0;
		font-size: clamp(1.35rem, 2.35vw, 2.2rem);
		font-weight: var(--font-weight-semibold);
		letter-spacing: var(--tracking-heading);
		line-height: var(--leading-heading);
	}

	.featured-summary {
		margin: 0.15rem 0 0;
		color: var(--muted-foreground);
		font-size: var(--text-body);
		line-height: var(--leading-copy);
	}

	.featured-explore {
		display: inline-flex;
		align-items: center;
		gap: 0.45rem;
		margin-top: 0.35rem;
		color: var(--foreground);
		font-size: var(--text-label);
		font-weight: var(--font-weight-semibold);
		transition: color var(--duration-normal) var(--ease-standard);
	}

	:global(.featured-card:hover) .featured-explore {
		color: var(--brand-primary);
	}

	.featured-explore svg {
		width: 1rem;
		height: 1rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.75;
		stroke-linecap: round;
		stroke-linejoin: round;
		transform: scaleX(var(--inline-direction));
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
		column-gap: calc(var(--layout-column-gap) * 1.5);
		row-gap: calc(var(--layout-column-gap) * 4);
		perspective: 1400px;
		perspective-origin: 50% 40%;
	}

	:global(.all-project-card .featured-image) {
		border-radius: calc(var(--layout-column-gap) * 0.7);
		background: #101115;
	}

	.buttonContainer {
		display: flex;
		width: 100%;
		justify-content: center;
		padding: calc(var(--layout-column-gap) * 2) 0
			calc(var(--layout-column-gap) * 0.5);
		background-color: var(--canvas);
	}

	@media (max-width: 811px) {
		.title {
			grid-column: 1 / 7;
			font-size: var(--text-display);
			line-height: var(--leading-display);
		}

		.featured-heading {
			padding-top: calc(var(--layout-column-gap) * 2);
			padding-bottom: 1rem;
		}

		.products-heading-left,
		.featured-heading .title,
		.featured-intro {
			grid-column: 1 / -1;
			max-width: none;
			margin: 0;
		}

		.featured-heading .title {
			font-size: var(--text-display);
			line-height: var(--leading-display);
		}

		.featured-work {
			padding-top: 1rem;
			padding-bottom: calc(var(--layout-column-gap) * 2.5);
		}

		.featured-grid,
		.all-projects-grid {
			grid-template-columns: minmax(0, 1fr);
			row-gap: calc(var(--layout-column-gap) * 2);
		}

		.featured-image {
			aspect-ratio: 1.35;
			border-radius: calc(var(--layout-column-gap) * 0.5);
			transform: none !important;
		}

		.featured-arrow {
			width: 0.82em;
			margin-inline-end: 0.16em;
			opacity: 1;
			transform: scaleX(var(--inline-direction));
		}

		.featured-meta {
			padding-top: 0.85rem;
		}

		.all-projects-section {
			padding-top: var(--layout-column-gap);
			padding-bottom: calc(var(--layout-column-gap) * 3);
		}

		.title.allProjectsTitle {
			font-size: var(--text-display);
			line-height: var(--leading-display);
		}

		.all-projects-index {
			gap: calc(var(--layout-column-gap) * 0.6);
		}

		.all-projects-count {
			font-size: clamp(1.5rem, 7vw, 2.5rem);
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
