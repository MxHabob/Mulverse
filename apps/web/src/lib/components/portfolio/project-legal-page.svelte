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

<article class="legal-shell">
	<div class="legal-container layout-block layout-block-inner">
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

			<dl class="legal-meta-strip">
				<div class="legal-meta-item">
					<dt>{m.legal_meta_provider()}:</dt>
					<dd>{doc.provider}</dd>
				</div>
				<span class="legal-meta-sep" aria-hidden="true">·</span>
				<div class="legal-meta-item">
					<dt>{m.legal_effective_date()}:</dt>
					<dd>{doc.effectiveDate}</dd>
				</div>
				<span class="legal-meta-sep" aria-hidden="true">·</span>
				<div class="legal-meta-item">
					<dt>{m.legal_meta_version()}:</dt>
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
		position: relative;
		z-index: 1;
		background: var(--background);
		color: var(--foreground);
		padding-top: calc(var(--layout-column-gap) * 2.2 + 4rem);
		padding-bottom: calc(var(--layout-column-gap) * 3);
	}

	.legal-container {
		display: flex;
		flex-direction: column;
	}

	.legal-topbar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding-bottom: 1.25rem;
		border-bottom: 1px solid color-mix(in oklch, var(--border) 65%, transparent);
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
		padding: 0.42rem 0.95rem;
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
		padding-top: 2.25rem;
		padding-bottom: 2rem;
		border-bottom: 2px solid color-mix(in oklch, var(--foreground) 14%, transparent);
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.9rem;
	}

	.legal-brand-row {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}

	.legal-brand-mark {
		display: grid;
		place-items: center;
		width: 2.5rem;
		height: 2.5rem;
		padding: 0.45rem;
		border-radius: var(--radius);
		border: 1px solid color-mix(in oklch, var(--border) 65%, transparent);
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
		gap: 0.1rem;
		min-width: 0;
	}

	.legal-brand-name {
		font-family: var(--font-mono);
		font-size: 0.76rem;
		font-weight: var(--font-weight-semibold);
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--foreground);
	}

	.legal-brand-platforms {
		font-size: var(--text-caption);
		color: color-mix(in oklch, var(--foreground) 60%, transparent);
	}

	.legal-title {
		margin: 0.2rem 0 0;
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
		max-width: 66ch;
		font-size: var(--text-lead);
		line-height: 1.65;
		color: color-mix(in oklch, var(--foreground) 78%, transparent);
	}

	.legal-meta-strip {
		margin: 0.35rem 0 0;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 0.85rem;
		font-size: var(--text-caption);
		color: color-mix(in oklch, var(--foreground) 65%, transparent);
	}

	.legal-meta-item {
		display: inline-flex;
		align-items: baseline;
		gap: 0.35rem;
	}

	.legal-meta-item dt {
		font-weight: var(--font-weight-normal);
	}

	.legal-meta-item dd {
		margin: 0;
		font-family: var(--font-mono);
		font-weight: var(--font-weight-medium);
		color: var(--foreground);
	}

	.legal-meta-sep {
		color: color-mix(in oklch, var(--foreground) 35%, transparent);
	}

	.legal-toc {
		margin-top: 0.75rem;
		padding-inline-start: 1rem;
		border-inline-start: 2px solid var(--project-color);
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.legal-toc-title {
		font-family: var(--font-mono);
		font-size: 0.72rem;
		font-weight: var(--font-weight-semibold);
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: color-mix(in oklch, var(--foreground) 58%, transparent);
	}

	.legal-toc-list {
		margin: 0;
		padding: 0;
		list-style: none;
		display: flex;
		flex-wrap: wrap;
		gap: 0.45rem 1.5rem;
	}

	.legal-toc-link {
		display: inline-block;
		font-size: var(--text-caption);
		font-weight: var(--font-weight-medium);
		line-height: 1.5;
		color: color-mix(in oklch, var(--foreground) 76%, transparent);
		transition: color var(--duration-fast) var(--ease-standard);
	}

	.legal-toc-link:hover {
		color: var(--foreground);
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	.legal-body {
		padding-top: 2.25rem;
		max-width: 68ch;
		display: flex;
		flex-direction: column;
		gap: 2.25rem;
	}

	.legal-section {
		content-visibility: auto;
		contain-intrinsic-size: auto 220px;
		scroll-margin-top: 6rem;
		display: flex;
		flex-direction: column;
		gap: 0.85rem;
		padding-bottom: 2rem;
		border-bottom: 1px solid color-mix(in oklch, var(--border) 50%, transparent);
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
		line-height: 1.85;
		color: color-mix(in oklch, var(--foreground) 86%, transparent);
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
		gap: 0.6rem;
		font-size: var(--text-body);
		line-height: 1.85;
		color: color-mix(in oklch, var(--foreground) 86%, transparent);
	}

	.legal-footer-card {
		margin-top: 0.5rem;
		padding: 1.25rem 1.4rem;
		border-radius: var(--radius);
		border: 1px solid color-mix(in oklch, var(--border) 65%, transparent);
		background: color-mix(in oklch, var(--project-brand-surface) 18%, var(--card));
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

		.legal-meta-sep {
			display: none;
		}

		.legal-meta-strip {
			flex-direction: column;
			align-items: flex-start;
			gap: 0.35rem;
		}

		.legal-toc-list {
			flex-direction: column;
			gap: 0.4rem;
		}
	}
</style>
