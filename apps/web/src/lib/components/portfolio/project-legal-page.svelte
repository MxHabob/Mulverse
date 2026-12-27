<script lang="ts">
import type { ProjectContent } from "@mulverse/content/projects";
import SeoHead from "#lib/components/seo-head.svelte";
import { PROJECT_PLATFORM_LABELS } from "#lib/content/project-copy.js";
import {
  getProjectLegalDocument,
  type ProjectLegalKind,
} from "#lib/content/project-legal.js";
import { m } from "#lib/paraglide/messages.js";
import { getLocale } from "#lib/paraglide/runtime.js";

type Props = {
  project: ProjectContent;
  kind: ProjectLegalKind;
};

let { project, kind }: Props = $props();

const isRtl = $derived(getLocale() === "ar");
const doc = $derived(getProjectLegalDocument(project, kind));
const platformsLabel = $derived(
  project.platforms
    .map((platform) => PROJECT_PLATFORM_LABELS[platform]())
    .join(" · "),
);
const isMonochromeLogo = $derived(
  project.id === "authen" ||
    project.id === "pharsy" ||
    project.id === "painfx" ||
    project.id === "mlivent",
);
const pagePath = $derived(`/p/${project.id}/${kind}`);
const backLabel = $derived(
  m.legal_back_to_product({ product: project.title }),
);
const counterpartKind = $derived(kind === "terms" ? "privacy" : "terms");
const counterpartLabel = $derived(
  kind === "terms" ? m.legal_switch_to_privacy() : m.legal_switch_to_terms(),
);
</script>

<SeoHead
	title={`${project.title} · ${doc.title} — Mulverse`}
	description={doc.lead}
	path={pagePath}
	image={project.image}
	imageAlt={project.title}
	themeColor={project.primary}
/>

<article class="legal-shell layout-block layout-block-inner">
	<div class="legal-document">
		<div class="legal-topbar">
			<a href={`/p/${project.id}`} class="legal-back-link">
				<span aria-hidden="true">{isRtl ? "→" : "←"}</span>
				<span>{backLabel}</span>
			</a>

			<nav class="legal-tabs" aria-label={project.title}>
				<a
					href={`/p/${project.id}/terms`}
					class="legal-tab"
					data-active={kind === "terms" ? "true" : undefined}
				>
					{m.product_terms()}
				</a>
				<a
					href={`/p/${project.id}/privacy`}
					class="legal-tab"
					data-active={kind === "privacy" ? "true" : undefined}
				>
					{m.product_privacy()}
				</a>
			</nav>
		</div>

		<header class="legal-header">
			<div class="legal-brand-row">
				<div class="legal-brand-mark">
					<img
						src={project.logo}
						alt={project.title}
						data-mono={isMonochromeLogo ? "true" : undefined}
					/>
				</div>
				<div class="legal-brand-meta">
					<span class="legal-brand-name">{doc.eyebrow}</span>
					<span class="legal-brand-platforms">{platformsLabel}</span>
				</div>
			</div>

			<h1 class="legal-title">{doc.title}</h1>
			<p class="legal-lead">{doc.lead}</p>

			<dl class="legal-meta-bar">
				<div class="legal-meta-item">
					<dt>{m.legal_meta_provider()}</dt>
					<dd>{doc.provider}</dd>
				</div>
				<div class="legal-meta-item">
					<dt>{m.legal_effective_date()}</dt>
					<dd>{doc.effectiveDate}</dd>
				</div>
				<div class="legal-meta-item">
					<dt>{m.legal_meta_version()}</dt>
					<dd>{doc.version}</dd>
				</div>
			</dl>

			{#if doc.sections.length > 1}
				<nav class="legal-toc" aria-label={m.legal_toc_title()}>
					<span class="legal-toc-title">{m.legal_toc_title()}</span>
					<ol class="legal-toc-list">
						{#each doc.sections as section (section.id)}
							<li>
								<a href={`#${section.id}`} class="legal-toc-link">
									{section.heading}
								</a>
							</li>
						{/each}
					</ol>
				</nav>
			{/if}
		</header>

		<div class="legal-body">
			{#each doc.sections as section (section.id)}
				<div class="legal-section" id={section.id}>
					{#if section.heading}
						<h2 class="legal-section-heading">{section.heading}</h2>
					{/if}
					{#each section.blocks as block}
						{#if block.type === "paragraph"}
							<p class="legal-paragraph">{@html block.html}</p>
						{:else}
							<ul class="legal-list">
								{#each block.items as item}
									<li>{@html item}</li>
								{/each}
							</ul>
						{/if}
					{/each}
				</div>
			{/each}

			<footer class="legal-footer-card">
				<div class="legal-footer-copy">
					<h2 class="legal-footer-heading">{m.legal_footer_heading()}</h2>
					<p class="legal-footer-body">
						{m.legal_footer_body({
							product: project.title,
							email: "hello@mulverse.com",
						})}
					</p>
				</div>
				<a
					href={`/p/${project.id}/${counterpartKind}`}
					class="legal-footer-cta"
				>
					<span>{counterpartLabel}</span>
					<span aria-hidden="true">{isRtl ? "←" : "→"}</span>
				</a>
			</footer>
		</div>
	</div>
</article>

<style>
	.legal-shell {
		padding-top: calc(var(--layout-column-gap) * 2.5 + 4rem);
		padding-bottom: calc(var(--layout-column-gap) * 3);
		color: var(--foreground);
	}

	.legal-document {
		max-width: 48rem;
		margin-inline: auto;
	}

	.legal-topbar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding-bottom: 1.25rem;
		border-bottom: 1px solid color-mix(in oklch, var(--border) 60%, transparent);
	}

	.legal-back-link {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		font-size: var(--text-caption);
		font-weight: var(--font-weight-medium);
		color: color-mix(in oklch, var(--foreground) 68%, transparent);
		transition: color var(--duration-fast) var(--ease-standard);
	}

	.legal-back-link:hover {
		color: var(--foreground);
	}

	.legal-tabs {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
	}

	.legal-tab {
		display: inline-flex;
		align-items: center;
		padding: 0.45rem 0.95rem;
		border-radius: 9999px;
		border: 1px solid color-mix(in oklch, var(--border) 75%, transparent);
		font-size: var(--text-caption);
		font-weight: var(--font-weight-medium);
		color: color-mix(in oklch, var(--foreground) 72%, transparent);
		transition:
			background-color var(--duration-fast) var(--ease-standard),
			border-color var(--duration-fast) var(--ease-standard),
			color var(--duration-fast) var(--ease-standard);
	}

	.legal-tab:hover {
		border-color: color-mix(in oklch, var(--foreground) 45%, transparent);
		color: var(--foreground);
	}

	.legal-tab[data-active="true"] {
		border-color: var(--project-color);
		background: var(--project-color);
		color: #ffffff;
	}

	.legal-header {
		padding-top: 2rem;
		padding-bottom: 1.75rem;
		border-bottom: 1px solid color-mix(in oklch, var(--border) 60%, transparent);
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	.legal-brand-row {
		display: flex;
		align-items: center;
		gap: 0.875rem;
	}

	.legal-brand-mark {
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		padding: 0.5rem;
		border-radius: var(--radius);
		border: 1px solid color-mix(in oklch, var(--border) 60%, transparent);
		background: color-mix(in oklch, var(--project-brand-surface) 38%, var(--card));
		flex-shrink: 0;
	}

	.legal-brand-mark img {
		width: 100%;
		height: 100%;
		object-fit: contain;
	}

	.legal-brand-mark img[data-mono="true"] {
		filter: none;
	}

	:global(.dark) .legal-brand-mark img[data-mono="true"] {
		filter: invert(1);
	}

	.legal-brand-meta {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		min-width: 0;
	}

	.legal-brand-name {
		font-family: var(--font-mono);
		font-size: 0.78rem;
		font-weight: var(--font-weight-medium);
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--foreground);
	}

	.legal-brand-platforms {
		font-size: var(--text-caption);
		color: color-mix(in oklch, var(--foreground) 60%, transparent);
	}

	.legal-title {
		margin: 0.25rem 0 0;
		font-size: var(--text-heading);
		font-weight: var(--font-weight-semibold);
		letter-spacing: var(--tracking-display);
		line-height: 1.15;
		color: var(--foreground);
	}

	:global(html[dir="rtl"]) .legal-title {
		letter-spacing: 0;
		line-height: 1.25;
	}

	.legal-lead {
		margin: 0;
		font-size: var(--text-lead);
		line-height: 1.6;
		color: color-mix(in oklch, var(--foreground) 75%, transparent);
	}

	.legal-meta-bar {
		margin: 0.25rem 0 0;
		padding: 0.85rem 1rem;
		border-radius: var(--radius);
		border: 1px solid color-mix(in oklch, var(--border) 55%, transparent);
		background: color-mix(in oklch, var(--card) 60%, transparent);
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 1rem;
	}

	.legal-meta-item {
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
	}

	.legal-meta-item dt {
		font-size: 0.72rem;
		color: color-mix(in oklch, var(--foreground) 55%, transparent);
	}

	.legal-meta-item dd {
		margin: 0;
		font-family: var(--font-mono);
		font-size: 0.8rem;
		font-weight: var(--font-weight-medium);
		color: var(--foreground);
	}

	.legal-toc {
		margin-top: 0.25rem;
		padding: 1rem 1.15rem;
		border-radius: var(--radius);
		border: 1px solid color-mix(in oklch, var(--border) 50%, transparent);
		display: flex;
		flex-direction: column;
		gap: 0.65rem;
	}

	.legal-toc-title {
		font-family: var(--font-mono);
		font-size: 0.72rem;
		font-weight: var(--font-weight-medium);
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: color-mix(in oklch, var(--foreground) 55%, transparent);
	}

	.legal-toc-list {
		margin: 0;
		padding: 0;
		list-style: none;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.45rem 1.25rem;
	}

	.legal-toc-link {
		display: inline-block;
		font-size: var(--text-caption);
		line-height: 1.45;
		color: color-mix(in oklch, var(--foreground) 72%, transparent);
		transition: color var(--duration-fast) var(--ease-standard);
	}

	.legal-toc-link:hover {
		color: var(--foreground);
	}

	.legal-body {
		padding-top: 2rem;
		display: flex;
		flex-direction: column;
		gap: 2rem;
	}

	.legal-section {
		content-visibility: auto;
		contain-intrinsic-size: auto 220px;
		scroll-margin-top: 6rem;
		display: flex;
		flex-direction: column;
		gap: 0.8rem;
		padding-bottom: 1.75rem;
		border-bottom: 1px solid color-mix(in oklch, var(--border) 45%, transparent);
	}

	.legal-section:last-of-type {
		border-bottom: 0;
		padding-bottom: 0.5rem;
	}

	.legal-section-heading {
		margin: 0;
		font-size: var(--text-lead);
		font-weight: var(--font-weight-semibold);
		line-height: 1.35;
		color: var(--foreground);
	}

	.legal-paragraph {
		margin: 0;
		font-size: var(--text-body);
		line-height: 1.8;
		color: color-mix(in oklch, var(--foreground) 84%, transparent);
	}

	.legal-paragraph :global(strong),
	.legal-list :global(strong) {
		font-weight: var(--font-weight-semibold);
		color: var(--foreground);
	}

	.legal-paragraph :global(.legal-inline-link),
	.legal-list :global(.legal-inline-link) {
		text-decoration: underline;
		text-underline-offset: 0.2em;
		color: var(--foreground);
	}

	.legal-list {
		margin: 0;
		padding-inline-start: 1.35rem;
		list-style: disc;
		display: flex;
		flex-direction: column;
		gap: 0.55rem;
		font-size: var(--text-body);
		line-height: 1.8;
		color: color-mix(in oklch, var(--foreground) 84%, transparent);
	}

	.legal-footer-card {
		margin-top: 0.5rem;
		padding: 1.25rem 1.4rem;
		border-radius: var(--radius);
		border: 1px solid color-mix(in oklch, var(--border) 65%, transparent);
		background: color-mix(in oklch, var(--project-brand-surface) 22%, var(--card));
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
	}

	.legal-footer-copy {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		max-width: 30rem;
	}

	.legal-footer-heading {
		margin: 0;
		font-size: var(--text-body);
		font-weight: var(--font-weight-semibold);
		color: var(--foreground);
	}

	.legal-footer-body {
		margin: 0;
		font-size: var(--text-caption);
		line-height: 1.6;
		color: color-mix(in oklch, var(--foreground) 72%, transparent);
	}

	.legal-footer-cta {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.55rem 1.05rem;
		border-radius: 9999px;
		border: 1px solid color-mix(in oklch, var(--border) 80%, transparent);
		background: var(--background);
		font-size: var(--text-caption);
		font-weight: var(--font-weight-medium);
		color: var(--foreground);
		transition:
			border-color var(--duration-fast) var(--ease-standard),
			background-color var(--duration-fast) var(--ease-standard);
	}

	.legal-footer-cta:hover {
		border-color: var(--project-color);
	}

	@media (max-width: 640px) {
		.legal-shell {
			padding-top: calc(var(--layout-column-gap) * 2 + 4.5rem);
			padding-bottom: calc(var(--layout-column-gap) * 2.5);
		}

		.legal-meta-bar {
			grid-template-columns: 1fr;
			gap: 0.65rem;
		}

		.legal-toc-list {
			grid-template-columns: 1fr;
		}
	}
</style>
