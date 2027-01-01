<script lang="ts">
import { onMount } from "svelte";
import SeoHead from "#lib/components/seo-head.svelte";
import BlurMedia from "#lib/components/portfolio/blur-media.svelte";
import CtaButton from "#lib/components/portfolio/cta-button.svelte";
import ProductDownloads from "#lib/components/portfolio/product-downloads.svelte";
import { gsap, ScrollTrigger } from "#lib/motion/gsap.js";
import {
  type ProjectContent,
  type ProjectMedia,
} from "@mulverse/content/projects";
import {
  PROJECT_COPY,
  PROJECT_PLATFORM_LABELS,
} from "#lib/content/project-copy.js";
import { prefersReducedMotion } from "@mulverse/ui";
import { m } from "#lib/paraglide/messages.js";
import { getLocale } from "#lib/paraglide/runtime.js";
import { buildSoftwareApplicationSchema } from "#lib/seo/schema.js";
import type { PageProps } from "./$types";

let { data }: PageProps = $props();
let { project } = $derived(data);

let productLegalLinks = $derived.by(() => [
  {
    href: project.legalLinks?.terms ?? `/p/${project.id}/terms`,
    label: m.product_terms(),
  },
  {
    href: project.legalLinks?.privacy ?? `/p/${project.id}/privacy`,
    label: m.product_privacy(),
  },
]);

let localizedProject = $derived.by(() => {
  const copy = PROJECT_COPY[project.id];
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
    tagline: copy.tagline(),
    summary: copy.summary(),
    story: copy.story(),
    vision: copy.vision(),
    description: copy.description.map((translate) => translate()),
    features: copy.features.map((feature) => ({
      title: feature.title(),
      description: feature.description(),
    })),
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
  } satisfies ProjectContent;
});

let projectLinks = $derived(localizedProject.links ?? []);
let heroMedia = $derived(localizedProject.media[0]);
let galleryMedia = $derived(localizedProject.media.slice(1));

function resolveGalleryVariant(item: ProjectMedia, index: number): string {
  if (item.frame === "wide") return "is-full-bleed";
  if (item.frame === "compact") return "is-compact";
  if (item.frame === "standard") return "is-standard";
  if (item.size === "small") return "is-compact";
  if (item.size === "big") return "is-full-bleed";
  if (index === 1) return "is-full-bleed";
  return "is-standard";
}

function revealBlock(node: HTMLElement) {
  if (prefersReducedMotion()) {
    node.classList.add("is-revealed");
    return;
  }

  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry) return;
      if (entry.isIntersecting) {
        node.classList.add("is-revealed");
        observer.disconnect();
      }
    },
    { threshold: 0.15 },
  );
  observer.observe(node);

  return {
    destroy() {
      observer.disconnect();
    },
  };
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
	breadcrumbs={[
		{ name: getLocale() === "ar" ? "الرئيسية" : "Home", path: "/" },
		{ name: m.nav_projects(), path: "/p" },
		{ name: localizedProject.title, path: `/p/${project.id}` },
	]}
	extraSchemas={[
		buildSoftwareApplicationSchema(
			project,
			localizedProject,
			getLocale() === "ar" ? "ar" : "en",
		),
	]}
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
						<div class="project-brand-header">
							<div class="project-title-row">
								<img
									class="project-logo"
									data-mono={project.id === "authen" || project.id === "pharsy" || project.id === "painfx" || project.id === "mlivent"}
									src={localizedProject.logo}
									alt={localizedProject.title}
									width="72"
									height="72"
								/>
								<h1 class="project-title">{localizedProject.title}</h1>
							</div>
							<p class="project-tagline">{localizedProject.tagline}</p>
						</div>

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
											<li>{PROJECT_PLATFORM_LABELS[platform]()}</li>
										{/each}
									</ul>
								</div>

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
										<li>
											<a href="https://cal.com/mulverse/30min" target="_blank" rel="noopener noreferrer">
												{m.contact_founder_cta()}
											</a>
										</li>
									</ul>
								</div>
							</div>
						</div>

						<ProductDownloads downloads={data.downloads} />
					</div>

					<div class="intro-showcase">
						{#if heroMedia}
							<div
								class="hero-frame"
								style={heroMedia.aspectRatio ? `aspect-ratio: ${heroMedia.aspectRatio}` : undefined}
							>
								<BlurMedia
									type={heroMedia.type === 'video' ? 'video' : 'image'}
									src={heroMedia.src}
									alt={heroMedia.alt ?? localizedProject.title}
									loading="eager"
									fetchpriority="high"
								/>
								<div class="scroll-hint" aria-hidden="true">
									<span>{m.project_scroll_continue()}</span>
								</div>
							</div>
						{/if}
					</div>
				</section>

				<!-- Panel 1.5: Cinematic Story & Vision Chapter -->
				<section class="narrative-panel">
					<div class="narrative-story cinematic-reveal" use:revealBlock style="--reveal-delay: 0ms">
						<p class="chapter-eyebrow">{m.project_story_label()}</p>
						<p class="narrative-lead">{localizedProject.story}</p>
					</div>

					<div class="narrative-vision cinematic-reveal" use:revealBlock style="--reveal-delay: 140ms">
						<p class="chapter-eyebrow">{m.project_vision_label()}</p>
						<blockquote class="vision-quote">{localizedProject.vision}</blockquote>
					</div>
				</section>

				<!-- Panel 1.8: Editorial Capabilities Spread -->
				<section class="capabilities-panel">
					<p class="chapter-eyebrow cinematic-reveal" use:revealBlock style="--reveal-delay: 0ms">
						{m.project_features_label()}
					</p>
					<ol class="capabilities-grid">
						{#each localizedProject.features as feature, idx}
							<li
								class="capability-column cinematic-reveal"
								use:revealBlock
								style={`--reveal-delay: ${idx * 110}ms`}
							>
								<span class="capability-index">0{idx + 1}</span>
								<h2 class="capability-title">{feature.title}</h2>
								<p class="capability-desc">{feature.description}</p>
							</li>
						{/each}
					</ol>
				</section>

				<!-- Panel 2+: Horizontal Media Strip (Normal -> Wide -> Normal, overridable per product) -->
				{#each galleryMedia as item, index (`${item.src}-${index}`)}
					{@const frameVariant = resolveGalleryVariant(item, index)}
					<div class={`gallery-panel ${frameVariant}`}>
						<div
							class="gallery-frame"
							style={item.aspectRatio
								? `aspect-ratio: ${item.aspectRatio}`
								: undefined}
						>
							<BlurMedia
								type={item.type === 'video' ? 'video' : 'image'}
								src={item.src}
								alt={item.type === 'video'
									? (item.alt ?? m.product_video_alt({ product: localizedProject.title, number: index + 2 }))
									: (item.alt ?? m.product_image_alt({ product: localizedProject.title, number: index + 2 }))}
								loading="lazy"
							/>
						</div>
					</div>
				{/each}

				<!-- Closing Chapter: Direct Founder Call CTA -->
				<section class="closing-panel cinematic-reveal" use:revealBlock style="--reveal-delay: 0ms">
					<h2 class="closing-title">
						{m.project_closing_title()}
					</h2>
					<p class="closing-desc">
						{m.project_closing_desc({ project: localizedProject.title })}
					</p>
					<div class="closing-cta">
						<CtaButton
							href="https://cal.com/mulverse/30min"
							label={m.contact_founder_cta()}
							target
						/>
					</div>
				</section>
			</div>
		</div>
	</div>
</div>

<style>
	.project-page {
		--project-color: #171717;
		--project-brand-surface: #e8ecf8;
		--project-surface: color-mix(in srgb, var(--project-brand-surface) 62%, var(--canvas));
		--project-ink: var(--foreground);
		--project-ink-muted: color-mix(in srgb, var(--foreground) 72%, transparent);
		--project-accent: var(--project-color);
		position: relative;
		color: var(--project-ink);
		background-color: var(--project-surface);
		background-image:
			radial-gradient(
				circle at 16% 18%,
				color-mix(in srgb, var(--project-accent) 12%, transparent),
				transparent 48%
			),
			radial-gradient(
				circle at 84% 82%,
				color-mix(in srgb, var(--project-brand-surface) 45%, transparent),
				transparent 54%
			);
	}

	:global(html.dark) .project-page {
		--project-surface: color-mix(in srgb, var(--project-brand-surface) 16%, #0c0c10);
		--project-ink: #f3efe9;
		--project-ink-muted: rgb(243 239 233 / 78%);
		--project-accent: color-mix(in srgb, var(--project-color) 52%, #ffffff);
		background-image:
			radial-gradient(
				circle at 16% 18%,
				color-mix(in srgb, var(--project-accent) 16%, transparent),
				transparent 46%
			),
			radial-gradient(
				circle at 84% 82%,
				color-mix(in srgb, var(--project-brand-surface) 14%, transparent),
				transparent 52%
			);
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
		align-self: stretch;
		align-items: center;
		align-content: safe center;
		gap: clamp(1.75rem, 4vw, 4.5rem);
		width: calc(100vw - var(--layout-margin) * 2);
		padding-top: max(5.75rem, calc(var(--nav-height, 5.25rem) + 1.25rem));
		padding-bottom: clamp(1.25rem, 2.5vw, 2.25rem);
		flex: 0 0 auto;
	}

	.intro-info {
		display: flex;
		flex-direction: column;
		gap: clamp(1.1rem, 2.1vw, 2.25rem);
		min-width: 0;
	}

	.project-brand-header {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.75rem;
	}

	.project-title-row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: clamp(0.85rem, 1.6vw, 1.4rem);
		max-width: 100%;
	}

	.project-logo {
		width: clamp(2.85rem, 4.4vw, 4.5rem);
		height: clamp(2.85rem, 4.4vw, 4.5rem);
		flex-shrink: 0;
		object-fit: contain;
	}

	:global(html.dark) .project-logo[data-mono='true'] {
		filter: invert(1);
	}

	.project-brand-titles {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
	}

	.project-title {
		margin: 0;
		font-size: clamp(2.15rem, 4.4vw, 4.75rem);
		font-weight: var(--font-weight-regular);
		letter-spacing: var(--tracking-display);
		line-height: 1.04;
		color: var(--project-ink);
	}

	.project-tagline {
		margin: 0;
		font-size: clamp(0.95rem, 1.15vw, 1.15rem);
		line-height: 1.4;
		color: var(--project-ink-muted);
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
		max-height: min(74svh, 44rem);
		aspect-ratio: 16 / 10;
		border-radius: 18px;
		overflow: hidden;
		background: transparent;
		box-shadow: 0 24px 56px rgb(0 0 0 / 16%);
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
		height: min(82svh, 52rem);
		width: auto;
	}

	.gallery-panel.is-full-bleed .gallery-frame {
		height: 100%;
		width: auto;
		max-width: 82vw;
		border-radius: 18px;
		box-shadow: 0 24px 56px rgb(0 0 0 / 16%);
	}

	.gallery-panel.is-standard {
		height: min(76svh, 46rem);
	}

	.gallery-panel.is-compact {
		height: min(74svh, 42rem);
	}

	.gallery-frame {
		height: 100%;
		max-width: 82vw;
		aspect-ratio: 1.48;
		border-radius: 18px;
		overflow: hidden;
		background: transparent;
		box-shadow: 0 24px 56px rgb(0 0 0 / 16%);
	}

	.cinematic-reveal {
		opacity: 0;
		transform: translateY(24px);
		transition:
			opacity 0.75s cubic-bezier(0.22, 1, 0.36, 1) var(--reveal-delay, 0ms),
			transform 0.85s cubic-bezier(0.22, 1, 0.36, 1) var(--reveal-delay, 0ms);
	}

	.cinematic-reveal:global(.is-revealed) {
		opacity: 1;
		transform: translateY(0);
	}

	.chapter-eyebrow {
		margin: 0 0 1rem;
		display: inline-flex;
		align-items: center;
		gap: 0.65rem;
		font-family: var(--font-mono);
		font-size: 0.74rem;
		font-weight: var(--font-weight-medium);
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--project-accent);
	}

	.chapter-eyebrow::before {
		content: "";
		width: 1.5rem;
		height: 1px;
		background: var(--project-accent);
	}

	.narrative-panel {
		flex: 0 0 auto;
		width: min(56rem, 84vw);
		display: grid;
		grid-template-columns: minmax(0, 1.25fr) minmax(0, 0.95fr);
		gap: clamp(2.25rem, 5vw, 5rem);
		align-items: end;
		padding-block: clamp(1rem, 3vw, 2.5rem);
	}

	.narrative-lead {
		margin: 0;
		font-size: clamp(1.25rem, 2.1vw, 2rem);
		font-weight: var(--font-weight-regular);
		line-height: 1.48;
		letter-spacing: -0.01em;
		color: var(--project-ink);
	}

	:global(html[dir='rtl']) .narrative-lead {
		letter-spacing: normal;
		line-height: 1.62;
	}

	.vision-quote {
		margin: 0;
		padding-inline-start: clamp(1rem, 1.8vw, 1.5rem);
		border-inline-start: 2px solid color-mix(in srgb, var(--project-accent) 55%, transparent);
		font-size: clamp(1rem, 1.35vw, 1.32rem);
		line-height: 1.62;
		color: var(--project-ink-muted);
	}

	.capabilities-panel {
		flex: 0 0 auto;
		width: min(68rem, 88vw);
		display: flex;
		flex-direction: column;
		gap: clamp(1.25rem, 2.5vw, 2rem);
	}

	.capabilities-grid {
		margin: 0;
		padding: 0;
		list-style: none;
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
		gap: clamp(1.5rem, 3vw, 2.75rem);
	}

	.capability-column {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		padding-top: 1.25rem;
		border-top: 1px solid color-mix(in srgb, var(--project-ink) 16%, transparent);
	}

	.capability-index {
		font-family: var(--font-mono);
		font-size: 0.78rem;
		letter-spacing: 0.1em;
		color: var(--project-accent);
	}

	.capability-title {
		margin: 0;
		font-size: clamp(1.1rem, 1.45vw, 1.35rem);
		font-weight: var(--font-weight-medium);
		line-height: 1.3;
		color: var(--project-ink);
	}

	.capability-desc {
		margin: 0;
		font-size: clamp(0.9rem, 1vw, 1rem);
		line-height: 1.6;
		color: var(--project-ink-muted);
	}

	.closing-panel {
		flex: 0 0 auto;
		width: min(38rem, 84vw);
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 1.1rem;
		padding-inline-end: clamp(1rem, 3vw, 3rem);
	}

	.closing-title {
		margin: 0;
		font-size: clamp(2rem, 3.6vw, 3.4rem);
		font-weight: var(--font-weight-regular);
		line-height: 1.15;
		letter-spacing: var(--tracking-display);
		color: var(--project-ink);
	}

	:global(html[dir='rtl']) .closing-title {
		letter-spacing: normal;
		line-height: 1.25;
	}

	.closing-desc {
		margin: 0;
		max-width: 34ch;
		font-size: clamp(1rem, 1.2vw, 1.18rem);
		line-height: 1.6;
		color: var(--project-ink-muted);
	}

	.closing-cta {
		margin-top: 0.5rem;
	}

	.closing-cta :global(.btn-posnawr) {
		--fillColor: var(--project-accent);
		border-color: var(--project-accent);
		background-color: var(--project-accent);
		color: #ffffff;
	}

	@media (max-width: 1120px) and (min-width: 812px) {
		.intro-panel {
			grid-template-columns: minmax(0, 1fr) minmax(0, 0.95fr);
			gap: clamp(1.5rem, 3vw, 2.5rem);
		}

		.intro-columns {
			grid-template-columns: minmax(0, 1fr);
			gap: 1.25rem;
		}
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

		.narrative-panel {
			width: 100%;
			grid-template-columns: minmax(0, 1fr);
			gap: 2rem;
		}

		.capabilities-panel {
			width: 100%;
		}

		.capabilities-grid {
			grid-template-columns: minmax(0, 1fr);
			gap: 1.5rem;
		}

		.closing-panel {
			width: 100%;
			padding-top: 1.25rem;
			padding-inline-end: 0;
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
			max-width: 100%;
			height: auto;
			aspect-ratio: auto;
			border-radius: 14px;
		}

		.gallery-frame :global(.blur-media),
		.gallery-frame :global(.blur-media-el) {
			height: auto;
		}
	}
</style>
