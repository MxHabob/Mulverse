<script lang="ts">
import { onMount } from "svelte";
import SeoHead from "#lib/components/seo-head.svelte";
import CtaButton from "#lib/components/portfolio/cta-button.svelte";
import ProductDownloads from "#lib/components/portfolio/product-downloads.svelte";
import { gsap, ScrollTrigger } from "#lib/motion/gsap.js";
import {
  type ProductContent,
  type ProductId,
  type ProductMedia,
  type ProductPlatform,
} from "@mulverse/content/products";
import { prefersReducedMotion } from "@mulverse/ui";
import { m } from "#lib/paraglide/messages.js";
import type { PageProps } from "./$types";

let { data }: PageProps = $props();
let { project } = $derived(data);

let productLegalLinks = $derived.by(() => {
  const links: { href: string; label: string }[] = [];
  if (project.legalLinks?.terms) {
    links.push({ href: project.legalLinks.terms, label: m.product_terms() });
  }
  if (project.legalLinks?.privacy) {
    links.push({
      href: project.legalLinks.privacy,
      label: m.product_privacy(),
    });
  }
  return links;
});

type ProductCopy = {
  category: () => string;
  summary: () => string;
  description: readonly [() => string, () => string];
  linkLabels: (() => string)[];
  mediaAlt?: (() => string)[];
};

const productCopy: Record<ProductId, ProductCopy> = {
  authen: {
    category: () => m.authen_category(),
    summary: () => m.authen_summary(),
    description: [
      () => m.authen_description_one(),
      () => m.authen_description_two(),
    ],
    linkLabels: [() => m.authen_website_link(), () => m.authen_app_link()],
    mediaAlt: [() => m.authen_website_alt(), () => m.authen_app_alt()],
  },
  "aqar-desk": {
    category: () => m.aqar_desk_category(),
    summary: () => m.aqar_desk_summary(),
    description: [
      () => m.aqar_desk_description_one(),
      () => m.aqar_desk_description_two(),
    ],
    linkLabels: [],
    mediaAlt: [() => m.aqar_desk_website_alt()],
  },
  orbis: {
    category: () => m.orbis_category(),
    summary: () => m.orbis_summary(),
    description: [
      () => m.orbis_description_one(),
      () => m.orbis_description_two(),
    ],
    linkLabels: [],
    mediaAlt: [() => m.orbis_ecosystem_alt()],
  },
  pharsy: {
    category: () => m.pharsy_category(),
    summary: () => m.pharsy_summary(),
    description: [
      () => m.pharsy_description_one(),
      () => m.pharsy_description_two(),
    ],
    linkLabels: [],
  },
  safar: {
    category: () => m.safar_category(),
    summary: () => m.safar_summary(),
    description: [
      () => m.safar_description_one(),
      () => m.safar_description_two(),
    ],
    linkLabels: [],
  },
  painfx: {
    category: () => m.painfx_category(),
    summary: () => m.painfx_summary(),
    description: [
      () => m.painfx_description_one(),
      () => m.painfx_description_two(),
    ],
    linkLabels: [],
  },
};

const platformLabels: Record<ProductPlatform, () => string> = {
  Web: () => m.platform_web(),
  Desktop: () => m.platform_desktop(),
  Mobile: () => m.platform_mobile(),
};

let localizedProject = $derived.by(() => {
  const copy = productCopy[project.id];
  const links =
    project.links?.map((link, index) => {
      const label = copy.linkLabels[index];
      if (!label)
        throw new Error(
          `Missing localized link label for product "${project.id}".`,
        );
      return { ...link, label: label() };
    }) ??
    (project.liveLink
      ? [{ href: project.liveLink, label: m.visit_product() }]
      : []);

  return {
    ...project,
    category: copy.category(),
    summary: copy.summary(),
    description: copy.description.map((translate) => translate()),
    links,
    media: project.media.map((item, index) => ({
      ...item,
      alt:
        item.alt ??
        copy.mediaAlt?.[index]?.() ??
        (item.type === "video"
          ? m.product_video_alt({ product: project.title, number: index + 1 })
          : m.product_image_alt({ product: project.title, number: index + 1 })),
    })),
  } satisfies ProductContent;
});

let projectLinks = $derived(localizedProject.links ?? []);
let heroMedia = $derived(localizedProject.media[0]);
let galleryMedia = $derived(localizedProject.media.slice(1));

function resolveGalleryVariant(item: ProductMedia, index: number): string {
  if (item.frame === "wide") return "is-full-bleed";
  if (item.frame === "compact") return "is-compact";
  if (item.frame === "standard") return "is-standard";
  if (item.size === "small") return "is-compact";
  if (item.size === "big") return "is-full-bleed";
  if (index === 1) return "is-full-bleed";
  return "is-standard";
}

let pageRoot: HTMLDivElement;
let spacerEl: HTMLDivElement;
let stageEl: HTMLDivElement;
let trackEl: HTMLDivElement;

onMount(() => {
  if (!pageRoot || !spacerEl || !stageEl || !trackEl) return;

  const scroller = document.getElementById("main-content");
  let maxTravel = 0;

  const syncLayout = () => {
    const isDesktop = window.innerWidth >= 812 && !prefersReducedMotion();
    if (!isDesktop) {
      spacerEl.style.height = "auto";
      stageEl.style.transform = "none";
      trackEl.style.transform = "none";
      maxTravel = 0;
      return;
    }

    const vw = Math.max(1, window.innerWidth);
    const vh = Math.max(1, window.innerHeight);
    maxTravel = Math.max(0, trackEl.scrollWidth - vw);
    spacerEl.style.height = `${vh + maxTravel}px`;
  };

  const updateHorizontal = () => {
    if (window.innerWidth < 812 || prefersReducedMotion()) return;

    const spacerRect = spacerEl.getBoundingClientRect();
    const vh = Math.max(1, window.innerHeight);
    const maxPin = Math.max(1, spacerEl.offsetHeight - vh);
    const pinnedOffset = Math.min(maxPin, Math.max(0, -spacerRect.top));
    const progress = maxTravel > 0 ? pinnedOffset / maxPin : 0;
    const isRtl = document.documentElement.dir === "rtl";
    const xOffset = progress * maxTravel * (isRtl ? 1 : -1);

    stageEl.style.transform = `translate3d(0, ${pinnedOffset}px, 0)`;
    trackEl.style.transform = `translate3d(${xOffset}px, 0, 0)`;
  };

  let rafPending = 0;
  const scheduleUpdate = () => {
    if (rafPending) return;
    rafPending = window.requestAnimationFrame(() => {
      rafPending = 0;
      updateHorizontal();
    });
  };

  const handleResize = () => {
    syncLayout();
    updateHorizontal();
  };

  syncLayout();
  updateHorizontal();

  const context = gsap.context(() => {
    ScrollTrigger.create({
      trigger: spacerEl,
      scroller: scroller ?? undefined,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      invalidateOnRefresh: true,
      onUpdate: updateHorizontal,
      onRefresh: handleResize,
    });
  }, pageRoot);

  const observer = new ResizeObserver(handleResize);
  observer.observe(trackEl);
  observer.observe(pageRoot);

  (scroller ?? window).addEventListener("scroll", scheduleUpdate, {
    passive: true,
  });
  window.addEventListener("resize", handleResize, { passive: true });

  return () => {
    if (rafPending) window.cancelAnimationFrame(rafPending);
    observer.disconnect();
    (scroller ?? window).removeEventListener("scroll", scheduleUpdate);
    window.removeEventListener("resize", handleResize);
    context.revert();
  };
});
</script>

<SeoHead
	title={`${localizedProject.title} — Mulverse`}
	description={localizedProject.summary}
	path={`/p/${project.id}`}
	image={localizedProject.image}
	imageAlt={localizedProject.title}
	themeColor={localizedProject.primary}
/>

<div
	id="top"
	class="project-page"
	bind:this={pageRoot}
	style={`--project-color: ${localizedProject.primary}; --project-brand-surface: ${localizedProject.secondary}`}
>
	<div class="horizontal-spacer" bind:this={spacerEl}>
		<div class="horizontal-stage" bind:this={stageEl}>
			<div class="horizontal-track" bind:this={trackEl}>
				<!-- Panel 1: Oryzo-style Intro Split -->
				<section class="intro-panel">
					<div class="intro-info">
						<h1 class="project-title">{localizedProject.title}</h1>

						<div class="intro-columns">
							<div class="intro-description">
								{#each localizedProject.description as paragraph}
									<p>{paragraph}</p>
								{/each}

								{#if projectLinks.length > 0}
									<div class="button-container">
										{#each projectLinks as link}
											<CtaButton href={link.href} label={link.label} target />
										{/each}
									</div>
								{/if}
							</div>

							<div class="intro-meta-column">
								<div class="meta-group">
									<p class="meta-label">{m.project_services_label()}</p>
									<ul class="meta-list" aria-label={m.available_platforms()}>
										<li>{localizedProject.category}</li>
										{#each localizedProject.platforms as platform}
											<li>{platformLabels[platform]()}</li>
										{/each}
									</ul>
								</div>

								{#if projectLinks.length > 0 || productLegalLinks.length > 0}
									<div class="meta-group">
										<p class="meta-label">{m.project_links_label()}</p>
										<ul class="meta-list meta-links">
											{#each projectLinks as link}
												<li>
													<a href={link.href} target="_blank" rel="noopener noreferrer">{link.label}</a>
												</li>
											{/each}
											{#each productLegalLinks as link (link.href)}
												<li>
													<a href={link.href} target="_blank" rel="noopener noreferrer">{link.label}</a>
												</li>
											{/each}
										</ul>
									</div>
								{/if}
							</div>
						</div>
					</div>

					<div class="intro-showcase">
						{#if heroMedia}
							<div class="hero-frame">
								{#if heroMedia.type === 'video'}
									<video autoplay loop muted playsinline aria-label={heroMedia.alt}>
										<source src={heroMedia.src} type="video/mp4" />
									</video>
								{:else}
									<img src={heroMedia.src} alt={heroMedia.alt ?? localizedProject.title} />
								{/if}
								<div class="scroll-hint" aria-hidden="true">
									<span>{m.project_scroll_continue()}</span>
								</div>
							</div>
						{/if}
					</div>
				</section>

				<!-- Panel 2+: Horizontal Media Strip (Normal -> Wide -> Normal, overridable per product) -->
				{#each galleryMedia as item, index (item.src)}
					{@const frameVariant = resolveGalleryVariant(item, index)}
					<div class={`gallery-panel ${frameVariant}`}>
						<div
							class="gallery-frame"
							style={frameVariant === 'is-full-bleed' || !item.aspectRatio
								? undefined
								: `aspect-ratio: ${item.aspectRatio}`}
						>
							{#if item.type === 'video'}
								<video
									autoplay
									loop
									muted
									playsinline
									aria-label={m.product_video_alt({ product: localizedProject.title, number: index + 2 })}
								>
									<source src={item.src} type="video/mp4" />
								</video>
							{:else}
								<img
									src={item.src}
									alt={item.alt ?? m.product_image_alt({ product: localizedProject.title, number: index + 2 })}
									loading="lazy"
								/>
							{/if}
						</div>
					</div>
				{/each}

				<!-- Optional Downloads Panel -->
				<div class="downloads-panel">
					<ProductDownloads applicationKey={project.id.toUpperCase()} />
				</div>
			</div>
		</div>
	</div>
</div>

<style>
	.project-page {
		--project-color: #171717;
		--project-brand-surface: #e8ecf8;
		--project-surface: color-mix(in srgb, var(--project-brand-surface) 45%, var(--canvas));
		--project-ink: var(--foreground);
		--project-ink-muted: color-mix(in srgb, var(--foreground) 72%, transparent);
		--project-accent: var(--project-color);
		position: relative;
		color: var(--project-ink);
		background-color: var(--project-surface);
	}

	:global(html.dark) .project-page {
		--project-surface: color-mix(in srgb, var(--project-brand-surface) 10%, #0e0e12);
		--project-ink: #f3efe9;
		--project-ink-muted: rgb(243 239 233 / 78%);
		--project-accent: color-mix(in srgb, var(--project-color) 45%, #ffffff);
	}

	.horizontal-spacer {
		position: relative;
		width: 100%;
		min-height: 100svh;
	}

	.horizontal-stage {
		position: relative;
		width: 100%;
		height: 100svh;
		overflow: hidden;
		will-change: transform;
	}

	.horizontal-track {
		display: flex;
		flex-direction: row;
		align-items: center;
		width: max-content;
		height: 100%;
		padding-inline: var(--layout-margin);
		gap: clamp(2.5rem, 5vw, 5.5rem);
		will-change: transform;
	}

	/* Panel 1: Oryzo Intro Split */
	.intro-panel {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.08fr);
		align-items: center;
		gap: clamp(2rem, 4.5vw, 5rem);
		width: calc(100vw - var(--layout-margin) * 2);
		padding-top: calc(var(--nav-height, 4.5rem) + 1rem);
		padding-bottom: clamp(1.5rem, 3vw, 2.5rem);
		flex: 0 0 auto;
	}

	.intro-info {
		display: flex;
		flex-direction: column;
		gap: clamp(1.5rem, 2.8vw, 2.75rem);
	}

	.project-title {
		margin: 0;
		font-size: clamp(2.6rem, 5.2vw, 5.25rem);
		font-weight: var(--font-weight-regular);
		letter-spacing: var(--tracking-display);
		line-height: 1.04;
		color: var(--project-ink);
	}

	:global(html[dir='rtl']) .project-title {
		letter-spacing: normal;
		line-height: 1.15;
	}

	.intro-columns {
		display: grid;
		grid-template-columns: minmax(0, 1.35fr) minmax(0, 0.85fr);
		gap: clamp(1.5rem, 3vw, 3rem);
		align-items: start;
	}

	.intro-description {
		display: flex;
		flex-direction: column;
		gap: 1.1rem;
		font-size: clamp(0.92rem, 1vw, 1.06rem);
		line-height: 1.58;
		color: var(--project-ink-muted);
	}

	.intro-description p {
		margin: 0;
	}

	.button-container {
		margin-top: 0.75rem;
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
	}

	.button-container :global(.btn-posnawr) {
		--fillColor: var(--project-accent);
		border-color: var(--project-accent);
		background-color: var(--project-accent);
		color: #ffffff;
	}

	.intro-meta-column {
		display: flex;
		flex-direction: column;
		gap: 1.75rem;
	}

	.meta-group {
		display: flex;
		flex-direction: column;
		gap: 0.55rem;
	}

	.meta-label {
		margin: 0;
		font-family: var(--font-mono);
		font-size: 0.72rem;
		font-weight: var(--font-weight-medium);
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--project-accent);
	}

	.meta-list {
		margin: 0;
		padding: 0;
		list-style: none;
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		font-size: clamp(0.88rem, 0.95vw, 1rem);
		line-height: 1.45;
		color: var(--project-ink);
	}

	.meta-links a {
		color: var(--project-ink);
		text-decoration: none;
		transition: color 0.2s ease;
	}

	.meta-links a:hover {
		color: var(--project-accent);
	}

	.intro-showcase {
		width: 100%;
	}

	.hero-frame {
		position: relative;
		width: 100%;
		aspect-ratio: 1.42;
		border-radius: 18px;
		overflow: hidden;
		background: #0a0908;
		box-shadow: 0 28px 64px rgb(0 0 0 / 22%);
	}

	.hero-frame img,
	.hero-frame video {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.scroll-hint {
		position: absolute;
		bottom: 1rem;
		left: 50%;
		transform: translateX(-50%);
		padding: 0.35rem 0.85rem;
		border-radius: 999px;
		background: rgb(10 9 8 / 65%);
		backdrop-filter: blur(8px);
		font-family: var(--font-mono);
		font-size: 0.65rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: rgb(243 239 233 / 86%);
		pointer-events: none;
	}

	/* Panel 2+: Horizontal Media Strip (Varied Lusion Frames) */
	.gallery-panel {
		flex: 0 0 auto;
		display: flex;
		align-items: center;
	}

	.gallery-panel.is-full-bleed {
		height: 100svh;
		width: clamp(54vw, 66vw, 76vw);
	}

	.gallery-panel.is-full-bleed .gallery-frame {
		width: 100%;
		height: 100%;
		border-radius: 0;
		box-shadow: none;
	}

	.gallery-panel.is-standard {
		height: min(76svh, 46rem);
	}

	.gallery-panel.is-compact {
		height: min(58svh, 34rem);
	}

	.gallery-frame {
		height: 100%;
		aspect-ratio: 1.48;
		border-radius: 18px;
		overflow: hidden;
		background: #0a0908;
		box-shadow: 0 24px 56px rgb(0 0 0 / 20%);
	}

	.gallery-frame img,
	.gallery-frame video {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.downloads-panel {
		flex: 0 0 auto;
		display: flex;
		align-items: center;
	}

	.downloads-panel:empty {
		display: none;
	}

	@media (max-width: 811px) {
		.project-page {
			overflow-x: clip;
		}

		.horizontal-spacer {
			height: auto !important;
		}

		.horizontal-stage {
			height: auto;
			overflow: visible;
			transform: none !important;
		}

		.horizontal-track {
			flex-direction: column;
			align-items: stretch;
			width: 100%;
			height: auto;
			padding-top: calc(var(--nav-height, 4.5rem) + 2rem);
			padding-bottom: 3rem;
			gap: 1.75rem;
			transform: none !important;
		}

		.intro-panel {
			grid-template-columns: minmax(0, 1fr);
			width: 100%;
			padding-top: 0;
			padding-bottom: 0;
		}

		.intro-columns {
			grid-template-columns: minmax(0, 1fr);
		}

		.scroll-hint {
			display: none;
		}

		.gallery-panel.is-full-bleed,
		.gallery-panel.is-standard,
		.gallery-panel.is-compact {
			width: 100%;
			height: auto;
		}

		.gallery-frame,
		.gallery-panel.is-full-bleed .gallery-frame {
			width: 100%;
			height: auto;
			aspect-ratio: 1.48;
			border-radius: 14px;
		}
	}
</style>
