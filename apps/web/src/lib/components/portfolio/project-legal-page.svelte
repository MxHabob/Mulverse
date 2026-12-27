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

<article
	class="legal-shell layout-block layout-block-inner"
	style={`--project-color: ${project.primary}; --project-brand-surface: ${project.secondary};`}
>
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

	<div class="legal-grid page-grid">
		<header class="legal-aside">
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

			<dl class="legal-meta-grid">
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

			<nav class="legal-toc" aria-label={m.legal_toc_title()}>
				<span class="legal-toc-title">{m.legal_toc_title()}</span>
				<ol class="legal-toc-list">
					{#each doc.sections as section, index (section.heading)}
						<li>
							<a href={`#section-${index + 1}`} class="legal-toc-link">
								{section.heading}
							</a>
						</li>
					{/each}
				</ol>
			</nav>
		</header>

		<div class="legal-body">
			{#each doc.sections as section, index (section.heading)}
				<div class="legal-section" id={`section-${index + 1}`}>
					<h2 class="legal-section-heading">{section.heading}</h2>
					{#if section.paragraphs}
						{#each section.paragraphs as paragraph}
							<p class="legal-paragraph">{paragraph}</p>
						{/each}
					{/if}
					{#if section.bullets}
						<ul class="legal-list">
							{#each section.bullets as bullet}
								<li>{bullet}</li>
							{/each}
						</ul>
					{/if}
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

	.legal-topbar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding-bottom: calc(var(--layout-column-gap) * 0.9);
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

	.legal-grid {
		padding-top: calc(var(--layout-column-gap) * 1.4);
		align-items: start;
	}

	.legal-aside {
		grid-column: 1 / 6;
		position: sticky;
		top: 6rem;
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
		width: 3rem;
		height: 3rem;
		padding: 0.55rem;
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
		margin: 0.5rem 0 0;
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
		font-size: var(--text-body);
		line-height: var(--leading-copy);
		color: color-mix(in oklch, var(--foreground) 72%, transparent);
	}

	.legal-meta-grid {
		margin: 0.35rem 0 0;
		padding: 0.85rem 0;
		border-top: 1px solid color-mix(in oklch, var(--border) 55%, transparent);
		border-bottom: 1px solid color-mix(in oklch, var(--border) 55%, transparent);
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 0.75rem;
	}

	.legal-meta-item {
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
	}

	.legal-meta-item dt {
		font-size: 0.72rem;
		color: color-mix(in oklch, var(--foreground) 52%, transparent);
	}

	.legal-meta-item dd {
		margin: 0;
		font-family: var(--font-mono);
		font-size: 0.78rem;
		font-weight: var(--font-weight-medium);
		color: var(--foreground);
	}

	.legal-toc {
		margin-top: 0.35rem;
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.legal-toc-title {
		font-family: var(--font-mono);
		font-size: 0.72rem;
		font-weight: var(--font-weight-medium);
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: color-mix(in oklch, var(--foreground) 52%, transparent);
	}

	.legal-toc-list {
		margin: 0;
		padding: 0;
		list-style: none;
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
	}

	.legal-toc-link {
		display: inline-block;
		font-size: var(--text-caption);
		line-height: 1.45;
		color: color-mix(in oklch, var(--foreground) 68%, transparent);
		transition: color var(--duration-fast) var(--ease-standard);
	}

	.legal-toc-link:hover {
		color: var(--foreground);
	}

	.legal-body {
		grid-column: 7 / 17;
		display: flex;
		flex-direction: column;
		gap: calc(var(--layout-column-gap) * 1.35);
	}

	.legal-section {
		scroll-margin-top: 6rem;
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		padding-bottom: calc(var(--layout-column-gap) * 1.1);
		border-bottom: 1px solid color-mix(in oklch, var(--border) 45%, transparent);
	}

	.legal-footer-card {
		margin-top: calc(var(--layout-column-gap) * 0.5);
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
		max-width: 34rem;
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

	.legal-section:last-child {
		border-bottom: 0;
		padding-bottom: 0;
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
		line-height: 1.75;
		color: color-mix(in oklch, var(--foreground) 80%, transparent);
	}

	.legal-list {
		margin: 0;
		padding-inline-start: 1.25rem;
		list-style: disc;
		display: flex;
		flex-direction: column;
		gap: 0.55rem;
		font-size: var(--text-body);
		line-height: 1.75;
		color: color-mix(in oklch, var(--foreground) 80%, transparent);
	}

	@media (max-width: 811px) {
		.legal-shell {
			padding-top: calc(var(--layout-column-gap) * 2 + 4.5rem);
			padding-bottom: calc(var(--layout-column-gap) * 2.5);
		}

		.legal-aside {
			grid-column: 1 / -1;
			position: static;
		}

		.legal-body {
			grid-column: 1 / -1;
			padding-top: var(--layout-column-gap);
		}
	}
</style>
