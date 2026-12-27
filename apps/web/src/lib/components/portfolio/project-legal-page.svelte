<script lang="ts">
import type { ProjectContent } from "@mulverse/content/projects";
import SeoHead from "#lib/components/seo-head.svelte";
import {
  PROJECT_COPY,
  PROJECT_PLATFORM_LABELS,
} from "#lib/content/project-copy.js";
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
const copy = $derived(PROJECT_COPY[project.id]);
const category = $derived(copy.category());
const platformsLabel = $derived(
  project.platforms.map((platform) => PROJECT_PLATFORM_LABELS[platform]()).join(" · "),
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
const effectiveLabel = $derived(m.legal_effective_date());
</script>

<SeoHead
	title={`${doc.title} — Mulverse`}
	description={doc.lead}
	path={pagePath}
	image={project.image}
	imageAlt={project.title}
	themeColor={project.primary}
/>

<article
	class="project-legal-page mx-auto w-full max-w-4xl px-6 pb-24 pt-[calc(var(--header-height,5rem)+3rem)] text-foreground sm:px-10"
	style={`--project-color: ${project.primary}; --project-brand-surface: ${project.secondary};`}
>
	<header class="border-b border-border/50 pb-8">
		<div class="flex flex-wrap items-center justify-between gap-4">
			<a
				href={`/p/${project.id}`}
				class="inline-flex items-center gap-2 text-xs font-medium tracking-wide text-foreground/65 transition-colors hover:text-foreground"
			>
				<span aria-hidden="true">{isRtl ? "→" : "←"}</span>
				<span>{backLabel}</span>
			</a>

			<nav class="flex items-center gap-2 text-xs font-medium" aria-label={project.title}>
				<a
					href={`/p/${project.id}/terms`}
					class={`rounded-full border px-3.5 py-1.5 transition-colors ${
						kind === "terms"
							? "legal-tab-active"
							: "border-border/60 text-foreground/70 hover:border-foreground/50 hover:text-foreground"
					}`}
				>
					{m.product_terms()}
				</a>
				<a
					href={`/p/${project.id}/privacy`}
					class={`rounded-full border px-3.5 py-1.5 transition-colors ${
						kind === "privacy"
							? "legal-tab-active"
							: "border-border/60 text-foreground/70 hover:border-foreground/50 hover:text-foreground"
					}`}
				>
					{m.product_privacy()}
				</a>
			</nav>
		</div>

		<div class="mt-8 flex items-center gap-4">
			<div class="legal-brand-mark grid size-14 shrink-0 place-items-center rounded-2xl border border-border/50 p-2.5">
				<img
					src={project.logo}
					alt={project.title}
					data-mono={isMonochromeLogo ? "true" : undefined}
					class="size-full object-contain"
				/>
			</div>
			<div class="min-w-0">
				<p class="font-mono text-xs tracking-widest text-foreground/55 uppercase">
					{doc.eyebrow}
				</p>
				<p class="mt-1 text-xs text-foreground/65">
					{category} · {platformsLabel}
				</p>
			</div>
		</div>

		<h1 class="mt-5 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
			{doc.title}
		</h1>
		<p class="mt-4 text-base leading-relaxed text-foreground/75">
			{doc.lead}
		</p>
		<p class="mt-4 font-mono text-xs text-foreground/50">
			{effectiveLabel}: {doc.effectiveDate}
		</p>
	</header>

	<div class="mt-10 space-y-10">
		{#each doc.sections as section (section.heading)}
			<section class="legal-section space-y-4">
				<h2 class="text-lg font-semibold tracking-tight text-foreground sm:text-xl">
					{section.heading}
				</h2>
				{#if section.paragraphs}
					{#each section.paragraphs as paragraph}
						<p class="text-[15px] leading-7 text-foreground/80">
							{paragraph}
						</p>
					{/each}
				{/if}
				{#if section.bullets}
					<ul class="list-disc space-y-2.5 ps-5 text-[15px] leading-7 text-foreground/80">
						{#each section.bullets as bullet}
							<li>{bullet}</li>
						{/each}
					</ul>
				{/if}
			</section>
		{/each}
	</div>
</article>

<style>
	.legal-brand-mark {
		background: color-mix(in oklch, var(--project-brand-surface) 38%, var(--card));
	}

	.legal-brand-mark img[data-mono="true"] {
		filter: none;
	}

	:global(.dark) .legal-brand-mark img[data-mono="true"] {
		filter: invert(1);
	}

	.legal-tab-active {
		border-color: var(--project-color);
		background: var(--project-color);
		color: #ffffff;
	}
</style>
