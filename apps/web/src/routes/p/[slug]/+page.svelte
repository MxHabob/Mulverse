<script lang="ts">
import SeoHead from "#lib/components/seo-head.svelte";
import CtaButton from "#lib/components/portfolio/cta-button.svelte";
import ProductDownloads from "#lib/components/portfolio/product-downloads.svelte";
import {
  products,
  type ProductContent,
  type ProductId,
  type ProductPlatform,
} from "@mulverse/content/products";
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
let nextProduct = $derived(
  products[
    (products.findIndex((item) => item.id === project.id) + 1) % products.length
  ],
);
let nextProductCategory = $derived(productCopy[nextProduct.id].category());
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
	style={`--project-color: ${localizedProject.primary}; --project-brand-surface: ${localizedProject.secondary}`}
>
	<section class="project-layout layout-grid-inner">
		<div class="details-column">
			<div class="project-details">
				<h1 class="project-title">{localizedProject.title}</h1>
				<p class="project-date">{localizedProject.category}</p>
				<ul class="project-platforms" aria-label={m.available_platforms()}>
					{#each localizedProject.platforms as platform}
						<li>{platformLabels[platform]()}</li>
					{/each}
				</ul>
				<div class="project-description">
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
					<ProductDownloads applicationKey={project.id.toUpperCase()} />
					{#if productLegalLinks.length > 0}
						<nav class="product-legal-links" aria-label={m.product_legal_links()}>
							{#each productLegalLinks as link (link.href)}
								<a href={link.href} target="_blank" rel="noopener noreferrer">{link.label}</a>
							{/each}
						</nav>
					{/if}
				</div>
			</div>
		</div>

		<div class="gallery-column">
			<div
				class="project-images layout-grid-inner"
				aria-label={m.product_gallery_images({ product: localizedProject.title })}
			>
				{#each localizedProject.media as item, index (item.src)}
					{#if item.type === 'video'}
						<div class="media video-media">
							<video
								autoplay
								loop
								muted
								playsinline
								aria-label={m.product_video_alt({ product: localizedProject.title, number: index + 1 })}
							>
								<source src={item.src} type="video/mp4" />
							</video>
						</div>
					{:else}
						<div
							class={`media image-media ${item.size === 'small' ? `small-media ${item.side}-media` : 'big-media'}`}
							style={item.aspectRatio ? `aspect-ratio: ${item.aspectRatio}` : undefined}
						>
							<img
								src={item.src}
								alt={item.alt ?? m.product_image_alt({ product: localizedProject.title, number: index + 1 })}
								loading="lazy"
							/>
						</div>
					{/if}
				{/each}
			</div>
		</div>
	</section>

	<section class="next-title layout-block-inner">
		<h2>{m.next_product()}</h2>
	</section>
	<section class="next-project layout-block-inner">
		<a
			class="next-card"
			href={`/p/${nextProduct.id}`}
			aria-label={m.view_product({ product: nextProduct.title })}
		>
			<div class="next-details">
				<p>{nextProductCategory}</p>
				<h3>{nextProduct.title}</h3>
			</div>
			<img src={nextProduct.image} alt={nextProduct.title} loading="lazy" />
		</a>
	</section>
</div>

<style>
	.project-page {
		--project-color: var(--foreground);
		--project-brand-surface: var(--canvas);
		--project-platform-color: var(--project-color);
		--project-surface: var(--project-brand-surface);
		color: var(--foreground);
		background-color: transparent;
	}

	:global(html.dark) .project-page {
		--project-platform-color: color-mix(in srgb, var(--project-color) 45%, var(--foreground));
		--project-surface: color-mix(
			in srgb,
			var(--project-brand-surface) 9%,
			var(--canvas)
		);
	}

	.project-page section {
		background-color: var(--project-surface);
		box-shadow: none;
	}

	.project-page .project-layout {
		background:
			linear-gradient(
				var(--inline-gradient),
				var(--project-surface) 0,
				var(--project-surface) 38.85vw,
				transparent 38.85vw,
				transparent calc(100% - var(--layout-margin)),
				var(--project-surface) calc(100% - var(--layout-margin)),
				var(--project-surface) 100%
			);
	}

	.project-layout {
		position: relative;
		padding-top: 0;
		padding-bottom: 0;
	}

	.details-column {
		position: sticky;
		top: 0;
		grid-column: 1 / 7;
		align-self: start;
		height: 100svh;
		background: var(--project-surface);
		box-shadow:
			0 0 0 var(--layout-column-gap) var(--project-surface),
			0 calc(var(--layout-column-gap) * 10) 0 0 var(--project-surface);
	}

	.project-details {
		display: flex;
		height: 100svh;
		flex-direction: column;
		padding-top: calc(
			var(--layout-padding-block) + var(--nav-height) +
				var(--layout-column-gap)
		);
		background: var(--project-surface);
		box-shadow: 0 0 0 var(--layout-column-gap) var(--project-surface);
	}

	.project-title,
	.project-date,
	.project-description p,
	.next-details p,
	.next-details h3 {
		margin: 0;
		font-weight: var(--font-weight-medium);
	}

	.project-title {
		font-size: var(--text-heading);
		letter-spacing: var(--tracking-heading);
		line-height: var(--leading-heading);
	}

	.project-date {
		font-size: var(--text-body);
		font-style: italic;
		font-weight: var(--font-weight-regular);
		line-height: var(--leading-copy);
	}

	.project-platforms {
		display: flex;
		flex-wrap: wrap;
		gap: calc(var(--layout-column-gap) * 0.4);
		margin: calc(var(--layout-column-gap) * 0.7) 0 0;
		padding: 0;
		list-style: none;
	}

	.project-platforms li {
		padding: 0.35em 0.75em;
		border: 1px solid color-mix(in srgb, var(--project-platform-color) 24%, transparent);
		border-radius: 999px;
		color: var(--project-platform-color);
		font-size: var(--text-meta);
		font-weight: var(--font-weight-medium);
		letter-spacing: var(--tracking-label);
		text-transform: uppercase;
	}

	.project-description {
		display: flex;
		width: 100%;
		height: 100%;
		flex-direction: column;
		gap: var(--layout-column-gap);
		padding-top: calc(var(--layout-column-gap) * 0.5);
		padding-bottom: var(--layout-column-gap);
	}

	.project-description p {
		font-size: var(--text-body);
		line-height: var(--leading-copy);
	}

	.button-container {
		display: flex;
		width: max-content;
		flex-wrap: wrap;
		gap: var(--layout-column-gap);
	}

	.product-legal-links {
		display: flex;
		flex-wrap: wrap;
		gap: var(--layout-column-gap);
		font-size: var(--text-meta);
	}

	.product-legal-links a {
		color: var(--muted-foreground);
		text-underline-offset: 0.2em;
	}

	.product-legal-links a:hover {
		color: var(--foreground);
	}

	.gallery-column {
		grid-column: 7 / 17;
	}

	.project-images {
		position: relative;
		padding-top: calc(
			var(--layout-padding-block) + var(--nav-height) +
				var(--layout-column-gap)
		);
		border-radius: var(--layout-column-gap);
		background: transparent;
		box-shadow:
			inset 0 calc(var(--layout-column-gap) * 4.2) 0 0 var(--project-surface),
			0 0 0 calc(var(--layout-column-gap) * 1.2) var(--project-surface);
	}

	.media {
		position: relative;
		grid-column: 1 / 17;
		overflow: hidden;
	}

	.video-media video {
		display: block;
		width: 100%;
		height: auto;
		border-radius: calc(var(--layout-column-gap) * 0.5);
	}

	.image-media {
		border-radius: calc(var(--layout-column-gap) * 0.5);
	}

	.image-media img {
		display: block;
		width: 100%;
		height: 100%;
		border-radius: inherit;
		object-fit: fill;
	}

	.small-media {
		grid-column: 1 / 9;
		aspect-ratio: 243 / 491;
	}

	.small-media.right-media {
		grid-column: 9 / 17;
	}

	.big-media {
		aspect-ratio: 190 / 101;
	}

	.next-title {
		position: relative;
		width: 100%;
		padding-top: calc(var(--layout-column-gap) * 4);
		padding-bottom: var(--layout-column-gap);
		background: var(--project-surface);
	}

	.next-title h2 {
		width: max-content;
		margin: 0;
		font-size: var(--text-display);
		font-weight: var(--font-weight-medium);
		letter-spacing: var(--tracking-display);
		line-height: var(--leading-display);
	}

	.next-project {
		position: relative;
		padding-top: 0;
		padding-bottom: 0;
	}

	.next-card {
		position: relative;
		display: grid;
		min-height: 100svh;
		grid-template-columns: repeat(16, minmax(0, 1fr));
		align-items: center;
		overflow: hidden;
		border-radius: var(--layout-column-gap);
		background: var(--project-color);
		box-shadow: 0 0 0 var(--layout-column-gap) var(--project-surface);
	}

	.next-details {
		position: relative;
		z-index: 1;
		display: flex;
		grid-column: 2 / 9;
		flex-direction: column;
		gap: var(--layout-column-gap);
		color: var(--foreground-inverse);
	}

	.next-details p {
		font-size: var(--text-lead);
	}

	.next-details h3 {
		font-size: var(--text-heading);
		letter-spacing: var(--tracking-heading);
		line-height: var(--leading-heading);
	}

	.next-card > img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		opacity: 0.4;
		transition: opacity 0.6s cubic-bezier(0.4, 0, 0.1, 1);
	}

	.next-card:hover > img {
		opacity: 0.85;
	}

	@media (max-width: 811px) {
		.project-page .project-layout {
			row-gap: var(--layout-column-gap);
			background: transparent;
		}

		.project-layout::before {
			display: block;
			grid-row: 1;
			grid-column: 1 / -1;
			margin-inline: calc(var(--layout-margin) * -1);
			background: var(--project-surface);
			content: '';
			pointer-events: none;
			z-index: 0;
		}

		.details-column {
			position: static;
			z-index: 1;
			grid-row: 1;
			height: auto;
			grid-column: 1 / -1;
			box-shadow: 0 0 0 var(--layout-column-gap) var(--project-surface);
		}

		.project-details {
			height: auto;
		}

		.project-title {
			font-size: var(--text-heading);
		}

		.project-date {
			font-size: var(--text-body);
		}

		.project-platforms {
			margin-top: calc(var(--layout-column-gap) * 0.6);
		}

		.project-platforms li {
			font-size: var(--text-meta);
		}

		.project-description {
			gap: var(--layout-column-gap);
			padding-bottom: calc(var(--layout-column-gap) * 2);
		}

		.project-description p {
			font-size: var(--text-body);
		}

		.gallery-column {
			position: relative;
			z-index: 1;
			grid-row: 2;
			grid-column: 1 / -1;
		}

		.project-images {
			padding-top: calc(var(--layout-column-gap) * 1.5);
			padding-inline: 0;
			border-radius: calc(var(--layout-column-gap) * 0.5);
			box-shadow:
				0 calc(var(--layout-column-gap) * 3) 0 0 var(--project-surface),
				0 0 0 calc(var(--layout-column-gap) * 0.5) var(--project-surface);
		}

		.small-media {
			grid-column: 1 / 4;
		}

		.small-media.right-media {
			grid-column: 4 / 7;
		}

		.next-title h2 {
			font-size: var(--text-display);
		}

		.next-card {
			min-height: 50svh;
			border-radius: calc(var(--layout-column-gap) * 0.5);
		}

		.next-details {
			grid-column: 1 / -1;
			align-self: end;
			padding: var(--layout-column-gap);
		}

		.next-details p {
			font-size: var(--text-lead);
		}

		.next-details h3 {
			font-size: var(--text-heading);
		}
	}
</style>
