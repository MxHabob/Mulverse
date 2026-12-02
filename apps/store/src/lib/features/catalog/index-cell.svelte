<script lang="ts">
import type { App } from "@mulverse/catalog";
import { getText } from "@mulverse/catalog";
import { ArrowRight, BadgeCheck } from "@mulverse/ui/icons";
import {
  formatOriginBadge,
  formatStoreCreditAmount,
  formatStoreDuration,
  formatStorePrice,
  formatStoreWarranty,
  resolveAppDataOrigin,
} from "#lib/catalog-format.js";
import { getAppMetrics } from "#lib/catalog-helpers.js";
import AppLogo from "#lib/components/app-logo.svelte";
import AtlasGlyph from "#lib/features/catalog/atlas-glyph.svelte";
import type { StoreLocale } from "#lib/i18n.js";
import { m } from "#lib/paraglide/messages.js";

type Props = {
  app: App;
  categoryName: string;
  categoryAccent: string;
  locale: StoreLocale;
  featured?: boolean;
  mode?: "grid" | "list";
  onOpen: (app: App, originEl?: HTMLElement | null) => void;
};

let {
  app,
  categoryName,
  categoryAccent,
  locale,
  featured = false,
  mode = "grid",
  onOpen,
}: Props = $props();

const appName = $derived(getText(app.name, locale));
const appDescription = $derived(getText(app.description, locale));
const metrics = $derived(getAppMetrics(app));
const startingPrice = $derived(
  formatStorePrice(metrics.startingOffer?.price, locale),
);
const startingDuration = $derived(
  formatStoreDuration(metrics.startingOffer?.duration, locale),
);
const creditRangeLabel = $derived.by(() => {
  if (!metrics.creditMin || !metrics.creditMax) return undefined;
  const minText = formatStoreCreditAmount(metrics.creditMin, locale);
  const maxText = formatStoreCreditAmount(metrics.creditMax, locale);
  if (!minText || !maxText) return undefined;
  return minText === maxText ? minText : `${minText} – ${maxText}`;
});
const warrantyLabel = $derived(
  formatStoreWarranty(metrics.bestWarranty, locale),
);
const isNonActive = $derived(app.status !== "active");
const dataOrigin = $derived(resolveAppDataOrigin(app));
const originBadgeText = $derived(formatOriginBadge(dataOrigin, locale));

// Grouped sub-tiers or durations preview (proves consolidated product architecture without counts)
const variantPreview = $derived.by(() => {
  if (metrics.isApiCategory) return [] as string[];
  if (app.offerGroups && app.offerGroups.length > 0) {
    return app.offerGroups
      .slice(0, 3)
      .map((group) => getText(group.label, locale));
  }
  const seen = new Set<string>();
  const labels: string[] = [];
  for (const sub of app.subscriptions) {
    if (sub.status !== "active") continue;
    const dur = formatStoreDuration(sub.duration, locale);
    if (dur && !seen.has(dur)) {
      seen.add(dur);
      labels.push(dur);
    }
    if (labels.length >= 3) break;
  }
  return labels;
});

const effectiveAccent = $derived(
  metrics.isApiCategory ? "var(--store-api)" : metrics.accentColor,
);
</script>

{#if mode === "list"}
	<!-- Architectural Atlas Comparison Ledger Row -->
	<button
		type="button"
		data-api={metrics.isApiCategory ? "true" : "false"}
		data-realm={app.categoryId}
		style={`--cell-accent:${effectiveAccent};--cat-accent:${categoryAccent};`}
		onclick={(event) => onOpen(app, event.currentTarget)}
		aria-label={`${m.store_open_details({}, { locale })} ${appName}`}
		class="atlas-specimen atlas-list-row group/cell relative flex w-full cursor-pointer items-center justify-between gap-4 border-b border-[var(--store-hairline)] px-3 py-4.5 text-start outline-none focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring sm:grid sm:grid-cols-12 sm:items-center sm:gap-5 sm:px-5 sm:py-5"
	>
		<!-- Vertical Brand Drafting Beam -->
		<span
			class="atlas-beam-vertical pointer-events-none absolute inset-y-0 start-0 z-[2] w-[2.5px]"
			aria-hidden="true"
		></span>

		<!-- Identity: Brand Emblem Stage + Name + Description -->
		<div class="flex min-w-0 flex-1 items-center gap-3.5 sm:col-span-5 sm:gap-4">
			<div
				class="atlas-emblem-stage grid size-11.5 shrink-0 place-items-center rounded-xl sm:size-12"
			>
				<AppLogo {app} {locale} size={34} framed={false} decorative />
			</div>
			<div class="min-w-0 flex-1">
				<div class="flex items-center gap-2">
					<h2
						dir="auto"
						class="atlas-title truncate text-[16px] font-semibold tracking-[-0.015em] text-foreground rtl:tracking-normal"
					>
						{appName}
					</h2>
					{#if metrics.isApiCategory}
						<span
							class="shrink-0 rounded-md bg-[var(--store-api-soft)] px-1.5 py-0.5 font-mono text-[10.5px] font-semibold tracking-[0.04em] text-[var(--store-api)] uppercase"
						>
							{m.store_api_badge({}, { locale })}
						</span>
					{/if}
					{#if isNonActive}
						<span
							class="shrink-0 text-[12px] font-medium text-foreground/60"
						>
							{app.status === "coming-soon"
								? m.store_coming_soon({}, { locale })
								: m.store_unavailable({}, { locale })}
						</span>
					{/if}
				</div>
				<p class="mt-1 line-clamp-1 text-[13.5px] text-foreground/68">
					{appDescription}
				</p>
			</div>
		</div>

		<!-- Realm + Structured Plan Tokens / API Credit Spectrum -->
		<div class="hidden min-w-0 flex-col gap-2 sm:col-span-4 sm:flex">
			<div class="flex items-center gap-2 text-[12.5px] font-medium text-foreground/72">
				<span class="atlas-cat-ink inline-flex shrink-0">
					<AtlasGlyph categoryId={app.categoryId} size={14} />
				</span>
				<span class="truncate">{categoryName}</span>
				{#if warrantyLabel}
					<span class="text-foreground/25" aria-hidden="true">·</span>
					<span
						class="inline-flex shrink-0 items-center gap-1 text-[12px] font-medium text-[var(--store-verified)]"
					>
						<BadgeCheck class="size-3.5" aria-hidden="true" />
						<span>{warrantyLabel}</span>
					</span>
				{/if}
			</div>

			{#if creditRangeLabel}
				<div class="flex items-center gap-2 font-mono text-[12px] font-medium text-foreground/85">
					<span class="rounded-md bg-[var(--store-api-soft)] px-2 py-0.5 text-[var(--store-api)]">
						{m.catalog_api_credits_tag({}, { locale })}
					</span>
					<span dir="ltr" class="store-nums">{creditRangeLabel}</span>
				</div>
			{:else if variantPreview.length > 0}
				<div class="flex flex-wrap items-center gap-1.5">
					{#each variantPreview as tier (tier)}
						<span
							dir="auto"
							class="atlas-tier-token rounded-md px-2 py-0.5 text-[12px] font-medium text-foreground/75"
						>
							{tier}
						</span>
					{/each}
				</div>
			{/if}
		</div>

		<!-- Pricing + Kinetic Brand Launch Cue -->
		<div
			class="flex shrink-0 items-center justify-end gap-3.5 sm:col-span-3 sm:gap-4"
		>
			<div class="flex flex-col items-end">
				{#if startingPrice}
					<div
						class="store-nums flex items-baseline gap-1 whitespace-nowrap"
					>
						<span
							dir="ltr"
							class="text-[16px] font-semibold tracking-[-0.015em] text-foreground"
						>
							<bdi>{startingPrice}</bdi>
						</span>
						{#if startingDuration}
							<span class="text-[12.5px] text-foreground/62">
								/ {startingDuration}
							</span>
						{/if}
					</div>
					{#if dataOrigin === "reference"}
						<span
							class="mt-0.5 hidden font-mono text-[11px] text-foreground/55 sm:inline"
						>
							{originBadgeText}
						</span>
					{/if}
				{:else}
					<span class="text-[13px] font-medium text-foreground/62">
						{app.status === "coming-soon"
							? m.store_coming_soon({}, { locale })
							: m.store_unavailable({}, { locale })}
					</span>
				{/if}
			</div>

			<span
				class="atlas-launch-cue grid size-8.5 shrink-0 place-items-center rounded-full"
				aria-hidden="true"
			>
				<ArrowRight
					class="atlas-launch-arrow size-4 rtl:rotate-180"
				/>
			</span>
		</div>
	</button>
{:else}
	<!-- Mulverse Living Digital Atlas Specimen Cell -->
	<button
		type="button"
		data-api={metrics.isApiCategory ? "true" : "false"}
		data-realm={app.categoryId}
		data-featured={featured ? "true" : "false"}
		style={`--cell-accent:${effectiveAccent};--cat-accent:${categoryAccent};`}
		onclick={(event) => onOpen(app, event.currentTarget)}
		aria-label={`${m.store_open_details({}, { locale })} ${appName}`}
		class={`atlas-specimen group/cell relative flex h-full w-full cursor-pointer flex-row items-center justify-between gap-4 border-b border-[var(--store-hairline)] px-2 py-4.5 text-start outline-none focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring sm:flex-col sm:items-stretch sm:justify-between sm:gap-0 sm:border-e ${
			featured
				? "sm:min-h-[16.25rem] sm:px-7 sm:py-6.5"
				: "sm:min-h-[15.75rem] sm:px-6 sm:py-6"
		}`}
	>
		<!-- Precision Architectural Top Drafting Beam -->
		<span
			class="atlas-beam-top pointer-events-none absolute inset-x-0 top-0 z-[2] h-[2px]"
			aria-hidden="true"
		></span>

		<!-- Architectural Corner Registration Bracket -->
		<span
			class="atlas-corner-mark pointer-events-none absolute end-3.5 top-3.5 hidden size-2.5 sm:block"
			aria-hidden="true"
		></span>

		{#if featured}
			<!-- LEAD SPECIMEN COMPOSITION: Balanced horizontal header (eliminates wasted side whitespace) -->
			<div class="relative z-[1] flex min-w-0 flex-1 items-center gap-3.5 sm:flex-col sm:items-stretch sm:gap-4">
				<!-- Identity Header Row -->
				<div class="flex min-w-0 flex-1 items-center gap-3.5 sm:w-full sm:flex-none sm:items-start sm:justify-between sm:gap-4">
					<div class="flex min-w-0 items-center gap-3.5 sm:gap-4.5">
						<div
							class="atlas-emblem-stage grid size-12 shrink-0 place-items-center rounded-2xl sm:size-15.5"
						>
							<AppLogo
								{app}
								{locale}
								size={44}
								framed={false}
								decorative
							/>
						</div>

						<div class="min-w-0 flex-1">
							<!-- Desktop Realm Coordinate above/beside title -->
							<div class="mb-1 hidden items-center gap-2 sm:flex">
								{#if metrics.isApiCategory}
									<span
										class="inline-flex items-center gap-1.5 rounded-md bg-[var(--store-api-soft)] px-2 py-0.5 font-mono text-[11.5px] font-semibold tracking-[0.03em] text-[var(--store-api)]"
									>
										<AtlasGlyph categoryId={app.categoryId} size={13} />
										<span>{m.catalog_api_credits_tag({}, { locale })}</span>
									</span>
								{:else}
									<span class="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-foreground/70 transition-colors duration-200 group-hover/cell:text-foreground">
										<span class="atlas-cat-ink inline-flex shrink-0">
											<AtlasGlyph categoryId={app.categoryId} size={14} />
										</span>
										<span class="truncate">{categoryName}</span>
									</span>
								{/if}
								{#if isNonActive}
									<span class="text-foreground/25" aria-hidden="true">·</span>
									<span class="text-[12px] font-medium text-foreground/65">
										{app.status === "coming-soon"
											? m.store_coming_soon({}, { locale })
											: m.store_unavailable({}, { locale })}
									</span>
								{/if}
							</div>

							<div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
								<h2
									dir="auto"
									class="atlas-title truncate text-[16.5px] font-semibold tracking-[-0.02em] text-foreground rtl:tracking-normal sm:text-[1.45rem] sm:leading-tight"
								>
									{appName}
								</h2>
								{#if creditRangeLabel}
									<span
										dir="ltr"
										class="store-nums hidden rounded-md bg-[var(--store-api-soft)] px-2 py-0.5 font-mono text-[12px] font-semibold text-[var(--store-api)] sm:inline-flex"
									>
										{creditRangeLabel}
									</span>
								{/if}
							</div>

							<!-- Mobile compact description & meta -->
							<p class="mt-0.5 line-clamp-1 text-[13px] text-foreground/70 sm:hidden">
								{appDescription}
							</p>
							<div class="mt-1 flex items-center gap-1.5 text-[12px] text-foreground/65 sm:hidden">
								{#if metrics.isApiCategory}
									<span class="inline-flex items-center gap-1 font-mono text-[11.5px] font-semibold text-[var(--store-api)]">
										<AtlasGlyph categoryId={app.categoryId} size={12} />
										<span>{creditRangeLabel ?? m.catalog_api_credits_tag({}, { locale })}</span>
									</span>
								{:else}
									<span class="atlas-cat-ink inline-flex shrink-0">
										<AtlasGlyph categoryId={app.categoryId} size={12} />
									</span>
									<span class="truncate">{categoryName}</span>
								{/if}
								{#if warrantyLabel}
									<span class="text-foreground/25" aria-hidden="true">·</span>
									<span class="truncate font-medium text-[var(--store-verified)]">
										{warrantyLabel}
									</span>
								{/if}
							</div>
						</div>
					</div>
				</div>

				<!-- Desktop Editorial Description & Plan Architecture Tokens -->
				<div class="hidden flex-col gap-3 sm:flex">
					<p class="line-clamp-2 max-w-[52ch] text-[14.5px] leading-[1.65] text-foreground/74">
						{appDescription}
					</p>

					{#if variantPreview.length > 0}
						<div class="flex flex-wrap items-center gap-1.5">
							{#each variantPreview as tier (tier)}
								<span
									dir="auto"
									class="atlas-tier-token rounded-md px-2.5 py-1 text-[12px] font-medium text-foreground/78"
								>
									{tier}
								</span>
							{/each}
						</div>
					{/if}
				</div>
			</div>
		{:else}
			<!-- STANDARD ATLAS SPECIMEN COMPOSITION -->
			<div class="relative z-[1] flex min-w-0 flex-1 items-center gap-3.5 sm:flex-col sm:items-stretch sm:gap-4">
				<!-- Top Band: Emblem Stage + Realm / API Coordinate -->
				<div class="flex shrink-0 items-center justify-between gap-3 sm:w-full">
					<div
						class="atlas-emblem-stage grid size-12 shrink-0 place-items-center rounded-[14px] sm:size-13"
					>
						<AppLogo
							{app}
							{locale}
							size={36}
							framed={false}
							decorative
						/>
					</div>

					<div class="hidden min-w-0 items-center gap-1.5 sm:flex">
						{#if isNonActive}
							<span class="text-[12px] font-medium text-foreground/65">
								{app.status === "coming-soon"
									? m.store_coming_soon({}, { locale })
									: m.store_unavailable({}, { locale })}
							</span>
							<span class="text-foreground/25" aria-hidden="true">·</span>
						{/if}
						{#if metrics.isApiCategory}
							<span
								class="inline-flex items-center gap-1.5 rounded-md bg-[var(--store-api-soft)] px-2 py-0.5 font-mono text-[11.5px] font-semibold tracking-[0.03em] text-[var(--store-api)]"
							>
								<AtlasGlyph categoryId={app.categoryId} size={13} />
								<span>{m.catalog_api_credits_tag({}, { locale })}</span>
							</span>
						{:else}
							<span class="inline-flex max-w-[12rem] items-center gap-1.5 text-[12.5px] font-medium text-foreground/68 transition-colors duration-200 group-hover/cell:text-foreground">
								<span class="atlas-cat-ink inline-flex shrink-0">
									<AtlasGlyph categoryId={app.categoryId} size={14} />
								</span>
								<span class="truncate">{categoryName}</span>
							</span>
						{/if}
					</div>
				</div>

				<!-- Editorial Body: Title + Description + Consolidated Tiers -->
				<div class="min-w-0 flex-1">
					<div class="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
						<h2
							dir="auto"
							class="atlas-title truncate text-[16px] font-semibold tracking-[-0.02em] text-foreground rtl:tracking-normal sm:text-[1.2rem] sm:leading-snug"
						>
							{appName}
						</h2>
						{#if creditRangeLabel}
							<span
								dir="ltr"
								class="store-nums hidden rounded-md bg-[var(--store-api-soft)] px-1.5 py-0.5 font-mono text-[11.5px] font-semibold text-[var(--store-api)] sm:inline-flex"
							>
								{creditRangeLabel}
							</span>
						{/if}
					</div>

					<p class="mt-1 line-clamp-1 text-[13px] leading-[1.6] text-foreground/72 sm:mt-1.5 sm:line-clamp-2 sm:text-[13.75px]">
						{appDescription}
					</p>

					<!-- Desktop Structured Plan / Duration Tokens -->
					{#if variantPreview.length > 0}
						<div class="mt-3 hidden flex-wrap items-center gap-1.5 sm:flex">
							{#each variantPreview as tier (tier)}
								<span
									dir="auto"
									class="atlas-tier-token rounded-md px-2 py-0.5 text-[12px] font-medium text-foreground/76"
								>
									{tier}
								</span>
							{/each}
						</div>
					{/if}

					<!-- Mobile Compact Meta -->
					<div class="mt-1 flex items-center gap-1.5 text-[12px] text-foreground/65 sm:hidden">
						{#if metrics.isApiCategory}
							<span class="inline-flex items-center gap-1 font-mono text-[11.5px] font-semibold text-[var(--store-api)]">
								<AtlasGlyph categoryId={app.categoryId} size={12} />
								<span>{creditRangeLabel ?? m.catalog_api_credits_tag({}, { locale })}</span>
							</span>
						{:else}
							<span class="atlas-cat-ink inline-flex shrink-0">
								<AtlasGlyph categoryId={app.categoryId} size={12} />
							</span>
							<span class="truncate">{categoryName}</span>
						{/if}
						{#if warrantyLabel}
							<span class="text-foreground/25" aria-hidden="true">·</span>
							<span class="truncate font-medium text-[var(--store-verified)]">
								{warrantyLabel}
							</span>
						{/if}
					</div>
				</div>
			</div>
		{/if}

		<!-- Commercial Footer Baseline (Aligned structural ledger across every specimen) -->
		<div
			class="relative z-[1] flex shrink-0 flex-col items-end justify-center gap-1 sm:mt-5 sm:w-full sm:flex-row sm:items-end sm:justify-between sm:border-t sm:border-[var(--store-hairline)] sm:pt-4"
		>
			<div class="flex flex-col items-end sm:items-start">
				{#if startingPrice}
					<div class="flex items-center gap-2">
						<span class="text-[11.5px] font-medium text-foreground/58">
							{m.store_starts_from({}, { locale })}
						</span>
						{#if dataOrigin === "reference"}
							<span class="hidden font-mono text-[11px] font-medium text-foreground/55 sm:inline">
								· {originBadgeText}
							</span>
						{/if}
					</div>
					<div class="store-nums mt-0.5 flex items-baseline gap-1.5 whitespace-nowrap">
						<span
							dir="ltr"
							class={`font-semibold tracking-[-0.02em] text-foreground ${
								featured
									? "text-[15.5px] sm:text-[1.3rem]"
									: "text-[15px] sm:text-[1.15rem]"
							}`}
						>
							<bdi>{startingPrice}</bdi>
						</span>
						{#if startingDuration}
							<span class="hidden text-[12.5px] text-foreground/64 sm:inline">
								/ {startingDuration}
							</span>
						{/if}
					</div>
				{:else}
					<span class="text-[13px] font-medium text-foreground/62">
						{app.status === "coming-soon"
							? m.store_coming_soon({}, { locale })
							: m.store_unavailable({}, { locale })}
					</span>
				{/if}
			</div>

			<div class="flex items-center gap-2.5">
				{#if warrantyLabel}
					<span
						class="hidden items-center gap-1.5 text-[12.5px] font-medium text-[var(--store-verified)] sm:inline-flex"
					>
						<BadgeCheck class="size-3.75 shrink-0" aria-hidden="true" />
						<span>{warrantyLabel}</span>
					</span>
				{/if}
				<span
					class="atlas-launch-cue grid size-8 shrink-0 place-items-center rounded-full"
					aria-hidden="true"
				>
					<ArrowRight class="atlas-launch-arrow size-4 rtl:rotate-180" />
				</span>
			</div>
		</div>
	</button>
{/if}

<style>
	.atlas-specimen {
		--cell-ink: color-mix(in oklch, var(--cell-accent, var(--primary)) 62%, var(--foreground));
		--cell-plate: color-mix(in oklch, var(--cell-accent, var(--primary)) 10%, var(--store-surface-elevated));
		--cell-plate-hover: color-mix(in oklch, var(--cell-accent, var(--primary)) 18%, var(--store-surface-elevated));
		--cell-plate-ring: color-mix(in oklch, var(--cell-accent, var(--primary)) 22%, transparent);
		--cell-wash: color-mix(in oklch, var(--cell-accent, var(--primary)) 4.5%, var(--canvas));
		--cat-ink: color-mix(in oklch, var(--cat-accent, var(--primary)) 64%, var(--foreground));
		background-color: var(--canvas);
		transition:
			background-color 240ms cubic-bezier(0.22, 1, 0.36, 1),
			opacity 240ms ease;
		contain: layout style;
	}

	:global(.dark) .atlas-specimen {
		--cell-ink: color-mix(in oklch, var(--cell-accent, var(--primary)) 78%, white);
		--cell-plate: color-mix(in oklch, var(--cell-accent, var(--primary)) 14%, var(--store-surface-elevated));
		--cell-plate-hover: color-mix(in oklch, var(--cell-accent, var(--primary)) 24%, var(--store-surface-elevated));
		--cell-plate-ring: color-mix(in oklch, var(--cell-accent, var(--primary)) 28%, transparent);
		--cell-wash: color-mix(in oklch, var(--cell-accent, var(--primary)) 8%, var(--canvas));
		--cat-ink: color-mix(in oklch, var(--cat-accent, var(--primary)) 76%, white);
	}

	.atlas-specimen[data-api="true"] {
		--cell-ink: var(--store-api);
		--cell-plate: color-mix(in oklch, var(--store-api) 11%, var(--store-surface-elevated));
		--cell-plate-hover: color-mix(in oklch, var(--store-api) 19%, var(--store-surface-elevated));
		--cell-plate-ring: color-mix(in oklch, var(--store-api) 26%, transparent);
		--cell-wash: color-mix(in oklch, var(--store-api) 4.5%, var(--canvas));
	}

	:global(.dark) .atlas-specimen[data-api="true"] {
		--cell-wash: color-mix(in oklch, var(--store-api) 8%, var(--canvas));
	}

	.atlas-specimen:hover,
	.atlas-specimen:focus-visible {
		background-color: var(--cell-wash);
	}

	.atlas-cat-ink {
		color: var(--cat-ink);
	}

	/* Chromatic Brand Emblem Stage */
	.atlas-emblem-stage {
		position: relative;
		background-color: var(--cell-plate);
		box-shadow: inset 0 0 0 1px var(--cell-plate-ring);
		transition:
			transform 320ms cubic-bezier(0.22, 1, 0.36, 1),
			background-color 240ms ease,
			box-shadow 240ms ease;
	}

	/* Subtle technical dot grid inside API emblem stages */
	.atlas-specimen[data-api="true"] .atlas-emblem-stage {
		background-image: radial-gradient(
			circle,
			color-mix(in oklch, var(--store-api) 24%, transparent) 1px,
			transparent 1px
		);
		background-size: 8px 8px;
	}

	.atlas-specimen:hover .atlas-emblem-stage,
	.atlas-specimen:focus-visible .atlas-emblem-stage {
		background-color: var(--cell-plate-hover);
		box-shadow: inset 0 0 0 1px color-mix(in oklch, var(--cell-ink) 36%, transparent);
		transform: translateY(-2px) scale(1.05);
	}

	/* Realm-tuned Emblem Micro-Physics */
	.atlas-specimen[data-realm="music"]:hover .atlas-emblem-stage,
	.atlas-specimen[data-realm="music"]:focus-visible .atlas-emblem-stage {
		transform: translateY(-2.5px) rotate(-3.5deg) scale(1.06);
	}

	.atlas-specimen[data-realm="design"]:hover .atlas-emblem-stage,
	.atlas-specimen[data-realm="design"]:focus-visible .atlas-emblem-stage {
		transform: translateY(-2px) rotate(3.5deg) scale(1.06);
	}

	.atlas-specimen[data-realm="api"]:hover .atlas-emblem-stage,
	.atlas-specimen[data-realm="api"]:focus-visible .atlas-emblem-stage {
		transform: translateX(2px) scale(1.045);
	}

	:global([dir="rtl"]) .atlas-specimen[data-realm="api"]:hover .atlas-emblem-stage,
	:global([dir="rtl"]) .atlas-specimen[data-realm="api"]:focus-visible .atlas-emblem-stage {
		transform: translateX(-2px) scale(1.045);
	}

	.atlas-specimen[data-realm="security"]:hover .atlas-emblem-stage,
	.atlas-specimen[data-realm="security"]:focus-visible .atlas-emblem-stage {
		transform: scale(1.065);
	}

	/* Tier / Plan Architectural Tokens */
	.atlas-tier-token {
		background-color: var(--store-surface-subtle);
		transition: background-color 200ms ease, color 200ms ease;
	}

	.atlas-specimen:hover .atlas-tier-token,
	.atlas-specimen:focus-visible .atlas-tier-token {
		background-color: color-mix(in oklch, var(--cell-accent, var(--primary)) 11%, var(--store-surface-elevated));
		color: var(--foreground);
	}

	/* Architectural Top Drafting Beam */
	.atlas-beam-top {
		background-color: var(--cell-ink);
		transform-origin: left center;
		transform: scaleX(0);
		transition: transform 340ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	:global([dir="rtl"]) .atlas-beam-top {
		transform-origin: right center;
	}

	.atlas-specimen:hover .atlas-beam-top,
	.atlas-specimen:focus-visible .atlas-beam-top {
		transform: scaleX(1);
	}

	/* Vertical Drafting Beam for List Mode */
	.atlas-beam-vertical {
		background-color: var(--cell-ink);
		transform-origin: top center;
		transform: scaleY(0);
		transition: transform 300ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.atlas-list-row:hover .atlas-beam-vertical,
	.atlas-list-row:focus-visible .atlas-beam-vertical {
		transform: scaleY(1);
	}

	/* Corner Registration Bracket */
	.atlas-corner-mark {
		border-top: 1.5px solid var(--cell-ink);
		border-inline-end: 1.5px solid var(--cell-ink);
		opacity: 0;
		transform: scale(0.55);
		transition:
			opacity 220ms ease,
			transform 280ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.atlas-specimen:hover .atlas-corner-mark,
	.atlas-specimen:focus-visible .atlas-corner-mark {
		opacity: 0.78;
		transform: scale(1);
	}

	/* Title Subtle Kinetic Nudge */
	.atlas-title {
		transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.atlas-specimen:hover .atlas-title,
	.atlas-specimen:focus-visible .atlas-title {
		transform: translateX(3px);
	}

	:global([dir="rtl"]) .atlas-specimen:hover .atlas-title,
	:global([dir="rtl"]) .atlas-specimen:focus-visible .atlas-title {
		transform: translateX(-3px);
	}

	/* Kinetic Brand Launch Cue */
	.atlas-launch-cue {
		color: color-mix(in oklch, var(--foreground) 55%, transparent);
		background-color: transparent;
		transition:
			background-color 240ms ease,
			color 240ms ease,
			transform 260ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.atlas-specimen:hover .atlas-launch-cue,
	.atlas-specimen:focus-visible .atlas-launch-cue {
		background-color: var(--cell-plate-hover);
		color: var(--cell-ink);
	}

	.atlas-launch-arrow {
		transition: transform 260ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.atlas-specimen:hover .atlas-launch-arrow,
	.atlas-specimen:focus-visible .atlas-launch-arrow {
		transform: translateX(2px);
	}

	:global([dir="rtl"]) .atlas-specimen:hover .atlas-launch-arrow,
	:global([dir="rtl"]) .atlas-specimen:focus-visible .atlas-launch-arrow {
		transform: rotate(180deg) translateX(2px);
	}

	@media (prefers-reduced-motion: reduce) {
		.atlas-specimen,
		.atlas-emblem-stage,
		.atlas-tier-token,
		.atlas-beam-top,
		.atlas-beam-vertical,
		.atlas-corner-mark,
		.atlas-title,
		.atlas-launch-cue,
		.atlas-launch-arrow {
			transition: none !important;
			transform: none !important;
		}
	}
</style>
