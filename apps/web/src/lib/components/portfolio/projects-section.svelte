<script lang="ts">
import { onMount } from "svelte";
import { projects } from "@mulverse/content/projects";
import {
  PROJECT_COPY,
  PROJECT_PLATFORM_LABELS,
} from "#lib/content/project-copy.js";
import { Link, prefersReducedMotion } from "@mulverse/ui";
import { m } from "#lib/paraglide/messages.js";
import CtaButton from "./cta-button.svelte";
import {
  createPrismaticLensScene,
  type PrismaticCardItem,
} from "./prismatic-lens.js";
import TextEncoder from "./text-encoder.svelte";

type Props = {
  allProjects?: boolean;
};

let { allProjects = false }: Props = $props();
let showcaseRoot: HTMLElement | undefined = $state();
let prismaticCanvas: HTMLCanvasElement | undefined = $state();
let visibleCards = $state<Record<string, boolean>>({});

const titleText = $derived(
  allProjects ? m.projects_heading() : m.products_section_heading(),
);
const titleIsArabic = $derived(/[\u0600-\u06ff]/u.test(titleText));
const projectCountLabel = $derived(String(projects.length).padStart(2, "0"));

function formatCardMeta(category: string, platforms: string[]): string {
  const cleanCategory = category.replace(/\s*\/\s*/g, " • ");
  return [cleanCategory, ...platforms].join(" • ");
}

function observeCard(node: HTMLElement, id: string) {
  if (prefersReducedMotion()) {
    visibleCards[id] = true;
    return;
  }

  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry) return;
      visibleCards[id] = entry.isIntersecting;
    },
    { threshold: 0.12 },
  );
  observer.observe(node);

  return {
    destroy() {
      observer.disconnect();
    },
  };
}

function revealTitle(node: HTMLElement) {
  if (prefersReducedMotion()) {
    node.classList.add("reveal-ready", "visible");
    return;
  }

  node.classList.add("reveal-ready");
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry) return;
      node.classList.toggle("visible", entry.isIntersecting);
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
  if (prefersReducedMotion() || !showcaseRoot || !prismaticCanvas) return;
  const scroller = document.getElementById("main-content");
  const frames =
    showcaseRoot.querySelectorAll<HTMLElement>(
      ".featured-image[data-prismatic-src]",
    ) ?? [];

  const items: PrismaticCardItem[] = [];
  for (const frame of frames) {
    const src = frame.dataset.prismaticSrc;
    if (!src) continue;
    items.push({
      element: frame,
      src,
      onTextureReady: () => {
        frame.dataset.webglReady = "true";
      },
      onTextureLost: () => {
        delete frame.dataset.webglReady;
      },
    });
  }

  if (!items.length) return;
  let cleanupScene: (() => void) | null = null;
  const initObserver = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting || !prismaticCanvas || !showcaseRoot) return;
      cleanupScene = createPrismaticLensScene(
        prismaticCanvas,
        showcaseRoot,
        items,
        scroller,
      );
      initObserver.disconnect();
    },
    { root: scroller, rootMargin: "900px 0px" },
  );
  initObserver.observe(showcaseRoot);

  return () => {
    initObserver.disconnect();
    cleanupScene?.();
  };
});
</script>

{#snippet productVisual(project: (typeof projects)[number], eager = false)}
	{@const copy = PROJECT_COPY[project.id]}
	<div
		class="featured-image"
		data-prismatic-src={project.image}
	>
		<img
			src={project.image}
			alt={copy.mediaAlt?.[0]?.() ?? project.title}
			loading={eager ? 'eager' : 'lazy'}
		/>
	</div>
{/snippet}

{#if allProjects}
<div bind:this={showcaseRoot} class="all-projects-wrap">
<canvas bind:this={prismaticCanvas} class="prismatic-canvas" aria-hidden="true"></canvas>
<section
	class="titleContainer allProjectsTitleContainer layout-block-inner"
>
	<div class="all-projects-heading">
		<h1 class="title allProjectsTitle" class:arabicTitle={titleIsArabic}>
			{titleText}
		</h1>
		<div class="all-projects-index" aria-hidden="true">
			<span class="all-projects-count">{projectCountLabel}</span>
			<svg class="all-projects-scroll-mark" viewBox="3 3 26 26">
				<path d="M4 4 28 28M28 28V8M28 28H8" />
			</svg>
		</div>
	</div>
</section>

<section class="all-projects-section layout-block-inner">
	<div class="all-projects-grid">
		{#each projects as project, index (project.id)}
			{@const copy = PROJECT_COPY[project.id]}
			<Link
				class="featured-card all-project-card"
				variant="secondary"
				href={`/p/${project.id}`}
				id={project.id}
				aria-label={m.view_product({ product: project.title })}
				data-sveltekit-reset={false}
			>
				{@render productVisual(project, index < 2)}
				<div class="featured-meta" use:observeCard={project.id}>
					<p class="featured-category">
						<TextEncoder
							text={formatCardMeta(copy.category(), project.platforms.map((platform) => PROJECT_PLATFORM_LABELS[platform]()))}
							active={visibleCards[project.id] ?? false}
							duration={640}
						/>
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
				</div>
			</Link>
		{/each}
	</div>
</section>
</div>
{:else}
<section id="products" class="products-showcase" bind:this={showcaseRoot}>
	<canvas bind:this={prismaticCanvas} class="prismatic-canvas" aria-hidden="true"></canvas>
	<div class="featured-heading layout-grid-inner">
		<h2 class="title" class:arabicTitle={titleIsArabic}>
			{titleText}
		</h2>
	</div>

	<div class="featured-work layout-block-inner">
		<div class="featured-grid">
			{#each projects as project, index (project.id)}
				{@const copy = PROJECT_COPY[project.id]}
				<Link
					class="featured-card"
					variant="secondary"
					href={`/p/${project.id}`}
					aria-label={m.view_product({ product: project.title })}
					data-sveltekit-reset={false}
				>
					{@render productVisual(project, index < 2)}
					<div class="featured-meta" use:observeCard={project.id}>
						<p class="featured-category">
							<TextEncoder
								text={formatCardMeta(copy.category(), project.platforms.map((platform) => PROJECT_PLATFORM_LABELS[platform]()))}
								active={visibleCards[project.id] ?? false}
								duration={640}
							/>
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
		align-items: stretch;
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
		position: relative;
		background: transparent;
	}

	.featured-heading {
		position: relative;
		z-index: 2;
		align-items: end;
		padding-top: calc(var(--layout-column-gap) * 3);
		padding-bottom: calc(var(--layout-column-gap) * 1.5);
		background: transparent;
	}

	.featured-work {
		position: relative;
		z-index: 2;
	}

	.featured-heading .title {
		grid-column: 1 / -1;
		padding: 0;
		font-family: var(--font-sans);
		font-size: clamp(2.4rem, 6.8vw, 6.5rem);
		font-weight: var(--font-weight-regular);
		letter-spacing: var(--tracking-display);
		line-height: 1.04;
		color: var(--foreground);
	}

	.featured-heading .title.arabicTitle {
		letter-spacing: normal;
		line-height: 1.18;
	}

	:global(html[dir='rtl']) .featured-category {
		letter-spacing: 0;
	}

	.title.allProjectsTitle {
		position: relative;
		grid-column: auto;
		width: auto;
		font-size: clamp(2.6rem, 11vw, var(--text-decorative));
		font-weight: var(--font-weight-regular);
		line-height: 0.9;
		white-space: nowrap;
		padding-bottom: 0;
	}

	.all-projects-index {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		justify-content: space-between;
		align-self: stretch;
		padding-top: 0.15rem;
		padding-bottom: 0.15rem;
		flex: 0 0 auto;
	}

	:global(html[dir='rtl']) .all-projects-index {
		padding-top: 1.25rem;
		padding-bottom: 1.15rem;
	}

	.all-projects-count {
		font-family: var(--font-sans);
		font-size: clamp(2.1rem, 4vw, 4.25rem);
		font-weight: var(--font-weight-regular);
		line-height: 0.9;
		color: var(--foreground);
	}

	.all-projects-scroll-mark {
		width: clamp(3.25rem, 5.2vw, 5.75rem);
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
		padding-top: 0.04em;
		margin-top: -0.04em;
		padding-bottom: 0.14em;
		margin-bottom: -0.14em;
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
		background: transparent;
	}

	.prismatic-canvas {
		position: fixed;
		inset: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
		z-index: 3;
	}

	.featured-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		align-items: start;
		column-gap: clamp(1.25rem, 2.2vw, 2.5rem);
		row-gap: clamp(2.5rem, 4.5vw, 4.5rem);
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
		aspect-ratio: 1.5;
		overflow: hidden;
		border-radius: clamp(0.75rem, 1.05vw, 1.05rem);
		background: transparent;
	}

	.featured-image img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		transition:
			opacity 0.25s ease,
			transform 0.65s cubic-bezier(0.22, 1, 0.36, 1);
	}

	:global(.featured-card:hover) .featured-image img {
		transform: scale(1.045);
	}

	.featured-image:global([data-webgl-ready='true']) img {
		opacity: 0;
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

	.featured-meta {
		padding-top: clamp(0.75rem, 1.1vw, 1.05rem);
	}

	.featured-category {
		margin: 0 0 0.4rem;
		color: var(--muted-foreground);
		font-family: var(--font-mono);
		font-size: clamp(0.62rem, 0.72vw, 0.74rem);
		font-weight: var(--font-weight-medium);
		letter-spacing: 0.06em;
		line-height: var(--leading-copy);
		text-transform: uppercase;
	}

	.featured-name {
		display: flex;
		align-items: center;
		margin: 0;
		font-family: var(--font-sans);
		font-size: clamp(1.75rem, 2.75vw, 2.95rem);
		font-weight: var(--font-weight-medium);
		letter-spacing: var(--tracking-heading);
		line-height: 1.12;
	}

	.featured-name .char {
		transition-duration: 0.75s;
		transition-delay: calc(34ms * var(--i));
	}

	.all-projects-section {
		padding-top: calc(var(--layout-column-gap) * 2);
		padding-bottom: calc(var(--layout-column-gap) * 4);
		background: var(--canvas);
	}

	.all-projects-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		align-items: start;
		column-gap: clamp(1.25rem, 2.2vw, 2.5rem);
		row-gap: clamp(2.5rem, 4.5vw, 4.5rem);
	}

	:global(.all-project-card .featured-image) {
		border-radius: clamp(0.75rem, 1.05vw, 1.05rem);
	}

	.buttonContainer {
		display: flex;
		width: 100%;
		justify-content: center;
		padding: calc(var(--layout-column-gap) * 3.5) 0
			var(--layout-column-gap);
		background: transparent;
	}

	.buttonContainer :global(.btn-posnawr) {
		height: clamp(2.85rem, 3.2vw, 3.5rem);
		min-height: 2.85rem;
		padding: 0 clamp(1.75rem, 2.2vw, 2.5rem);
		box-shadow: 0 10px 28px rgb(0 0 0 / 12%);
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
			font-size: clamp(2.2rem, 8.5vw, var(--text-display));
			line-height: 1.15;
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
