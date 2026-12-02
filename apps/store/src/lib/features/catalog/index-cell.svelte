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
import CategoryIcon from "#lib/components/category-icon.svelte";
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

// Grouped sub-tiers preview (shows consolidated variants under one product without repeating cards)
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
	<!-- OpenRouter / Raycast-grade Architectural Comparison Row -->
	<button
		type="button"
		data-api={metrics.isApiCategory ? "true" : "false"}
		style={`--cell-accent:${effectiveAccent};--cat-accent:${categoryAccent};`}
		onclick={(event) => onOpen(app, event.currentTarget)}
		aria-label={`${m.store_open_details({}, { locale })} ${appName}`}
		class="index-cell index-list-row group/cell relative flex w-full cursor-pointer items-center justify-between gap-4 border-b border-[var(--store-hairline)] bg-transparent px-3 py-4 text-start outline-none focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring sm:grid sm:grid-cols-12 sm:items-center sm:gap-5 sm:px-5 sm:py-4.5"
	>
		<span
			class="index-cell-beam-vertical pointer-events-none absolute inset-y-0 start-0 z-[2] w-[2px]"
			aria-hidden="true"
		></span>

		<!-- Identity: Logo + Name + Short Description -->
		<div class="flex min-w-0 flex-1 items-center gap-3.5 sm:col-span-5">
			<div class="index-cell-logo shrink-0 transition-transform duration-250 ease-out group-hover/cell:scale-[1.08]">
				<AppLogo {app} {locale} size={36} framed={false} decorative />
			</div>
			<div class="min-w-0 flex-1">
				<div class="flex items-center gap-2">
					<h2
						dir="auto"
						class="index-cell-title truncate text-[15px] font-semibold tracking-[-0.015em] text-foreground transition-transform duration-250 ease-out rtl:tracking-normal"
					>
						{appName}
					</h2>
					{#if metrics.isApiCategory}
						<span class="shrink-0 font-mono text-[10px] font-semibold tracking-[0.06em] text-[var(--store-api)] uppercase">
							{m.store_api_badge({}, { locale })}
						</span>
					{/if}
					{#if isNonActive}
						<span class="shrink-0 text-[10.5px] text-muted-foreground">
							{app.status === "coming-soon"
								? m.store_coming_soon({}, { locale })
								: m.store_unavailable({}, { locale })}
						</span>
					{/if}
				</div>
				<p class="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
					{appDescription}
				</p>
			</div>
		</div>

		<!-- Structure: Realm + Grouped Plan Variants / API Credit Spectrum -->
		<div class="hidden min-w-0 flex-col gap-1 sm:col-span-4 sm:flex">
			<div class="flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
				<span class="index-cat-ink inline-flex shrink-0">
					<CategoryIcon categoryId={app.categoryId} size={12} />
				</span>
				<span class="truncate">{categoryName}</span>
				{#if warrantyLabel}
					<span class="text-foreground/20" aria-hidden="true">·</span>
					<span class="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-[var(--store-verified)]">
						<BadgeCheck class="size-3" aria-hidden="true" />
						<span>{warrantyLabel}</span>
					</span>
				{/if}
			</div>

			{#if creditRangeLabel}
				<div class="flex items-center gap-1.5 font-mono text-[11px] text-foreground/80">
					<span class="text-[var(--store-api)]">{m.catalog_api_credits_tag({}, { locale })}</span>
					<span class="text-foreground/20" aria-hidden="true">·</span>
					<span dir="ltr" class="store-nums">{creditRangeLabel}</span>
				</div>
			{:else if variantPreview.length > 0}
				<div class="truncate text-[11.5px] text-foreground/65">
					{#each variantPreview as tier, idx (tier)}
						{#if idx > 0}
							<span class="px-1 text-foreground/25" aria-hidden="true">·</span>
						{/if}
						<span dir="auto">{tier}</span>
					{/each}
				</div>
			{/if}
		</div>

		<!-- Pricing + Action Cue -->
		<div class="flex shrink-0 items-center justify-end gap-3 sm:col-span-3 sm:gap-4">
			<div class="flex flex-col items-end">
				{#if startingPrice}
					<div class="store-nums flex items-baseline gap-1 whitespace-nowrap">
						<span dir="ltr" class="text-sm font-semibold text-foreground sm:text-[15px]">
							<bdi>{startingPrice}</bdi>
						</span>
						{#if startingDuration}
							<span class="text-[11px] text-muted-foreground">
								/ {startingDuration}
							</span>
						{/if}
					</div>
					{#if dataOrigin === "reference"}
						<span class="hidden font-mono text-[9.5px] text-foreground/45 sm:inline">
							{originBadgeText}
						</span>
					{/if}
				{:else}
					<span class="text-xs font-medium text-muted-foreground">
						{app.status === "coming-soon"
							? m.store_coming_soon({}, { locale })
							: m.store_unavailable({}, { locale })}
					</span>
				{/if}
			</div>

			<span
				class="index-cell-arrow grid size-7 place-items-center text-foreground/40 transition-[color,transform] duration-250 ease-out group-hover/cell:text-foreground"
				aria-hidden="true"
			>
				<ArrowRight
					class="size-4 transition-transform duration-250 ease-out group-hover/cell:translate-x-1 rtl:rotate-180 rtl:group-hover/cell:-translate-x-1"
				/>
			</span>
		</div>
	</button>
{:else}
	<!-- Mulverse Digital Index Cell: Open Drafting Sheet Architecture (Zero gray boxes) -->
	<button
		type="button"
		data-api={metrics.isApiCategory ? "true" : "false"}
		style={`--cell-accent:${effectiveAccent};--cat-accent:${categoryAccent};`}
		onclick={(event) => onOpen(app, event.currentTarget)}
		aria-label={`${m.store_open_details({}, { locale })} ${appName}`}
		class={`index-cell group/cell relative flex w-full cursor-pointer flex-row items-center justify-between gap-4 border-b border-[var(--store-hairline)] bg-transparent px-1 py-4.5 text-start outline-none focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring sm:flex-col sm:items-stretch sm:justify-between sm:gap-5 sm:border-e sm:px-6 sm:py-6.5 ${
			featured
				? "sm:col-span-2 lg:col-span-3 sm:min-h-[16.75rem] sm:px-7 sm:py-7"
				: "sm:col-span-1 lg:col-span-2 sm:min-h-[15.5rem]"
		}`}
	>
		<!-- Precision Architectural Top Drafting Beam (draws on hover/focus) -->
		<span
			class="index-cell-beam pointer-events-none absolute inset-x-0 top-0 z-[2] h-[2px]"
			aria-hidden="true"
		></span>

		<!-- Architectural Corner Registration Tick -->
		<span
			class="index-cell-tick pointer-events-none absolute end-3 top-3 hidden size-2 sm:block"
			aria-hidden="true"
		></span>

		<!-- Start / Top Content -->
		<div class="relative z-[1] flex min-w-0 flex-1 items-center gap-3.5 sm:flex-col sm:items-stretch sm:gap-4.5">
			<!-- Logo + Clear Product Format / Realm Grammar -->
			<div class="flex shrink-0 items-center justify-between gap-3 sm:w-full">
				<div class="index-cell-logo transition-transform duration-250 ease-out group-hover/cell:-translate-y-0.5 group-hover/cell:scale-[1.07]">
					<AppLogo
						{app}
						{locale}
						size={featured ? 50 : 42}
						framed={false}
						decorative
					/>
				</div>

				<div class="hidden items-center gap-2 text-[11px] text-muted-foreground sm:flex">
					{#if isNonActive}
						<span class="font-medium text-foreground/65">
							{app.status === "coming-soon"
								? m.store_coming_soon({}, { locale })
								: m.store_unavailable({}, { locale })}
						</span>
						<span class="text-foreground/20" aria-hidden="true">·</span>
					{/if}
					{#if metrics.isApiCategory}
						<span class="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-semibold tracking-[0.04em] text-[var(--store-api)]">
							<CategoryIcon categoryId={app.categoryId} size={12} />
							<span>{m.catalog_api_credits_tag({}, { locale })}</span>
						</span>
					{:else}
						<span class="inline-flex max-w-[11rem] items-center gap-1.5 transition-colors duration-200 group-hover/cell:text-foreground">
							<span class="index-cat-ink inline-flex shrink-0">
								<CategoryIcon categoryId={app.categoryId} size={12} />
							</span>
							<span class="truncate">{categoryName}</span>
						</span>
					{/if}
				</div>
			</div>

			<!-- Editorial Typography + Consolidated Variants / API Credit Spectrum -->
			<div class="min-w-0 flex-1 space-y-1.5">
				<div class="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
					<h2
						dir="auto"
						class={`index-cell-title truncate font-semibold tracking-[-0.02em] text-foreground transition-transform duration-250 ease-out rtl:tracking-normal ${
							featured
								? "text-[16px] sm:text-[1.35rem]"
								: "text-[15.5px] sm:text-[1.08rem]"
						}`}
					>
						{appName}
					</h2>
					{#if creditRangeLabel}
						<span
							dir="ltr"
							class="store-nums hidden font-mono text-[11px] font-medium text-[var(--store-api)] sm:inline"
						>
							{creditRangeLabel}
						</span>
					{/if}
				</div>

				<p
					class={`text-xs leading-[1.6] text-muted-foreground ${
						featured
							? "line-clamp-1 sm:line-clamp-2 sm:max-w-[38ch] sm:text-[13.5px]"
							: "line-clamp-1 sm:line-clamp-2 sm:text-[13px]"
					}`}
				>
					{appDescription}
				</p>

				<!-- Consolidated Sub-Tiers Line (Desktop) — proves grouped architecture at a glance -->
				{#if variantPreview.length > 0}
					<div class="hidden items-center gap-1.5 pt-1 text-[11px] text-foreground/55 sm:flex">
						{#each variantPreview as tier, idx (tier)}
							{#if idx > 0}
								<span class="text-foreground/20" aria-hidden="true">·</span>
							{/if}
							<span dir="auto" class="truncate">{tier}</span>
						{/each}
					</div>
				{/if}

				<!-- Mobile Compact Meta -->
				<div class="flex items-center gap-1.5 pt-0.5 text-[11px] text-muted-foreground sm:hidden">
					{#if metrics.isApiCategory}
						<span class="inline-flex items-center gap-1 font-mono text-[10.5px] font-medium text-[var(--store-api)]">
							<CategoryIcon categoryId={app.categoryId} size={11} />
							<span>{creditRangeLabel ?? m.catalog_api_credits_tag({}, { locale })}</span>
						</span>
					{:else}
						<span class="index-cat-ink inline-flex shrink-0">
							<CategoryIcon categoryId={app.categoryId} size={11} />
						</span>
						<span class="truncate">{categoryName}</span>
					{/if}
					{#if warrantyLabel}
						<span class="text-foreground/20" aria-hidden="true">·</span>
						<span class="truncate text-[10.5px] text-[var(--store-verified)]">
							{warrantyLabel}
						</span>
					{/if}
				</div>
			</div>
		</div>

		<!-- Commercial Footer Baseline (Price + Real Warranty + Arrow — Zero app/plan count spam) -->
		<div class="relative z-[1] flex shrink-0 flex-col items-end justify-center gap-1 sm:w-full sm:flex-row sm:items-end sm:justify-between sm:pt-3">
			<div class="flex flex-col items-end sm:items-start">
				{#if startingPrice}
					<div class="flex items-center gap-2">
						<span class="text-[10px] font-medium text-muted-foreground sm:text-[11px]">
							{m.store_starts_from({}, { locale })}
						</span>
						{#if dataOrigin === "reference"}
							<span class="hidden font-mono text-[9.5px] text-foreground/45 sm:inline">
								{originBadgeText}
							</span>
						{/if}
					</div>
					<div class="store-nums flex items-baseline gap-1 whitespace-nowrap">
						<span
							dir="ltr"
							class={`font-semibold text-foreground ${
								featured ? "text-sm sm:text-[17px]" : "text-sm sm:text-[15.5px]"
							}`}
						>
							<bdi>{startingPrice}</bdi>
						</span>
						{#if startingDuration}
							<span class="hidden text-[11px] text-muted-foreground sm:inline">
								/ {startingDuration}
							</span>
						{/if}
					</div>
				{:else}
					<span class="text-xs font-medium text-muted-foreground">
						{app.status === "coming-soon"
							? m.store_coming_soon({}, { locale })
							: m.store_unavailable({}, { locale })}
					</span>
				{/if}
			</div>

			<div class="flex items-center gap-2.5">
				{#if warrantyLabel}
					<span class="hidden items-center gap-1 text-[11px] font-medium text-[var(--store-verified)] sm:inline-flex">
						<BadgeCheck class="size-3.5 shrink-0" aria-hidden="true" />
						<span>{warrantyLabel}</span>
					</span>
				{/if}
				<span
					class="index-cell-arrow grid size-7 place-items-center text-foreground/45 transition-[color,transform] duration-250 ease-out group-hover/cell:text-foreground"
					aria-hidden="true"
				>
					<ArrowRight
						class="size-4 transition-transform duration-250 ease-out group-hover/cell:translate-x-1 rtl:rotate-180 rtl:group-hover/cell:-translate-x-1"
					/>
				</span>
			</div>
		</div>
	</button>
{/if}

<style>
	.index-cell {
		--cell-soft-ink: color-mix(in oklch, var(--cell-accent, var(--primary)) 72%, var(--foreground));
		--cat-soft-ink: color-mix(in oklch, var(--cat-accent, var(--primary)) 70%, var(--foreground));
		background-color: var(--canvas);
		transition: background-color 220ms ease;
		contain: layout style;
	}

	:global(.dark) .index-cell {
		--cell-soft-ink: color-mix(in oklch, var(--cell-accent, var(--primary)) 68%, white);
		--cat-soft-ink: color-mix(in oklch, var(--cat-accent, var(--primary)) 66%, white);
	}

	.index-cell[data-api="true"] {
		--cell-soft-ink: var(--store-api);
	}

	.index-cell:hover,
	.index-cell:focus-visible {
		background-color: color-mix(in srgb, var(--foreground) 2.6%, var(--canvas));
	}

	:global(.dark) .index-cell:hover,
	:global(.dark) .index-cell:focus-visible {
		background-color: color-mix(in srgb, var(--foreground) 4.2%, var(--canvas));
	}

	.index-cat-ink {
		color: var(--cat-soft-ink);
	}

	.index-cell-beam {
		background-color: var(--cell-soft-ink);
		transform-origin: left center;
		transform: scaleX(0);
		transition: transform 320ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	:global([dir="rtl"]) .index-cell-beam {
		transform-origin: right center;
	}

	.index-cell:hover .index-cell-beam,
	.index-cell:focus-visible .index-cell-beam {
		transform: scaleX(1);
	}

	.index-cell-beam-vertical {
		background-color: var(--cell-soft-ink);
		transform: scaleY(0);
		transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.index-list-row:hover .index-cell-beam-vertical,
	.index-list-row:focus-visible .index-cell-beam-vertical {
		transform: scaleY(1);
	}

	.index-cell-tick {
		border-top: 1px solid var(--cell-soft-ink);
		border-inline-end: 1px solid var(--cell-soft-ink);
		opacity: 0;
		transform: scale(0.6);
		transition:
			opacity 220ms ease,
			transform 260ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.index-cell:hover .index-cell-tick,
	.index-cell:focus-visible .index-cell-tick {
		opacity: 0.7;
		transform: scale(1);
	}

	.index-cell:hover .index-cell-title,
	.index-cell:focus-visible .index-cell-title {
		transform: translateX(3px);
	}

	:global([dir="rtl"]) .index-cell:hover .index-cell-title,
	:global([dir="rtl"]) .index-cell:focus-visible .index-cell-title {
		transform: translateX(-3px);
	}

	@media (prefers-reduced-motion: reduce) {
		.index-cell,
		.index-cell-beam,
		.index-cell-beam-vertical,
		.index-cell-tick,
		.index-cell-logo,
		.index-cell-title,
		.index-cell-arrow {
			transition: none !important;
			transform: none !important;
		}
	}
</style>
