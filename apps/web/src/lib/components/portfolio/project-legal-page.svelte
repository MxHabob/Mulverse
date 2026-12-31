<script lang="ts">
import type { ProjectContent } from "@mulverse/content/projects";
import SeoHead from "#lib/components/seo-head.svelte";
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
const pagePath = $derived(`/p/${project.id}/${kind}`);
const backLabel = $derived(m.legal_back_to_product({ product: project.title }));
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
	breadcrumbs={[
		{ name: isRtl ? "الرئيسية" : "Home", path: "/" },
		{ name: m.nav_projects(), path: "/p" },
		{ name: project.title, path: `/p/${project.id}` },
		{ name: doc.title, path: pagePath },
	]}
/>

<article class="legal-shell layout-block layout-block-inner">
	<div class="legal-container">
		<nav class="legal-nav" aria-label={project.title}>
			<a href={`/p/${project.id}`} class="legal-nav-link">
				<span aria-hidden="true">{isRtl ? "→" : "←"}</span>
				<span>{backLabel}</span>
			</a>
			<a
				href={`/p/${project.id}/${counterpartKind}`}
				class="legal-nav-link"
			>
				{counterpartLabel}
			</a>
		</nav>

		<header class="legal-header">
			<h1 class="legal-title">{doc.title}</h1>
			<p class="legal-meta">
				{doc.eyebrow} · {m.legal_effective_date()}: {doc.effectiveDate} · {doc.version}
			</p>
			<p class="legal-lead">{doc.lead}</p>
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

			<div class="legal-section">
				<h2 class="legal-section-heading">{m.legal_footer_heading()}</h2>
				<p class="legal-paragraph">
					{m.legal_footer_body({
						product: project.title,
						email: "hello@mulverse.com",
					})}
				</p>
			</div>
		</div>
	</div>
</article>

<style>
	.legal-shell {
		color: var(--foreground);
		padding-top: calc(var(--layout-column-gap) * 2.2 + 4rem);
		padding-bottom: calc(var(--layout-column-gap) * 3);
	}

	.legal-container {
		max-width: 44rem;
		display: flex;
		flex-direction: column;
	}

	.legal-nav {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		margin-bottom: 2.25rem;
	}

	.legal-nav-link {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		font-size: 0.8125rem;
		color: color-mix(in oklch, var(--foreground) 55%, transparent);
		text-decoration: none;
		transition: color var(--duration-fast) var(--ease-standard);
	}

	.legal-nav-link:hover {
		color: var(--foreground);
	}

	.legal-header {
		display: flex;
		flex-direction: column;
		gap: 0.65rem;
		margin-bottom: 2.25rem;
	}

	.legal-title {
		margin: 0;
		font-size: clamp(1.5rem, 2.2vw, 1.85rem);
		font-weight: var(--font-weight-semibold);
		letter-spacing: var(--tracking-display);
		line-height: 1.25;
		color: var(--foreground);
	}

	:global(html[dir="rtl"]) .legal-title {
		letter-spacing: 0;
	}

	.legal-meta {
		margin: 0;
		font-size: 0.8125rem;
		line-height: 1.5;
		color: color-mix(in oklch, var(--foreground) 50%, transparent);
	}

	.legal-lead {
		margin: 0.65rem 0 0;
		font-size: 0.9375rem;
		line-height: 1.75;
		color: color-mix(in oklch, var(--foreground) 68%, transparent);
	}

	.legal-body {
		display: flex;
		flex-direction: column;
		gap: 2.25rem;
	}

	.legal-section {
		content-visibility: auto;
		contain-intrinsic-size: auto 180px;
		scroll-margin-top: 6rem;
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.legal-section-heading {
		margin: 0;
		font-size: 1rem;
		font-weight: var(--font-weight-semibold);
		line-height: 1.45;
		color: var(--foreground);
	}

	.legal-paragraph {
		margin: 0;
		font-size: 0.9375rem;
		line-height: 1.75;
		color: color-mix(in oklch, var(--foreground) 68%, transparent);
	}

	.legal-paragraph :global(strong),
	.legal-list :global(strong) {
		font-weight: var(--font-weight-medium);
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
		padding-inline-start: 1.25rem;
		list-style: disc;
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		font-size: 0.9375rem;
		line-height: 1.75;
		color: color-mix(in oklch, var(--foreground) 68%, transparent);
	}

	@media (max-width: 640px) {
		.legal-shell {
			padding-top: calc(var(--layout-column-gap) * 2 + 4.5rem);
			padding-bottom: calc(var(--layout-column-gap) * 2.5);
		}
	}
</style>
