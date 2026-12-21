<script lang="ts">
import { page } from "$app/state";
import type { App, Category } from "@mulverse/catalog";
import { getCompareAtSavingsPercent, getText } from "@mulverse/catalog";
import { ArrowRight, BadgeCheck } from "@mulverse/ui/icons";
import { Badge } from "@mulverse/ui/components/ui/badge";
import {
  formatOriginBadge,
  formatStoreCreditAmount,
  formatStorePrice,
  resolveAppDataOrigin,
} from "#lib/catalog-format.js";
import {
  getAppMetrics,
  getAppSupplierDealSummary,
  isAppOutOfStock,
} from "#lib/catalog-helpers.js";
import AppLogo from "#lib/components/app-logo.svelte";
import {
  type CurrencyPriceMatrix,
  getStoreCurrency,
  type StoreDisplayFxRates,
  withOfferDisplayCurrency,
} from "#lib/currency.svelte.js";
import AtlasGlyph from "#lib/features/catalog/atlas-glyph.svelte";
import type { StoreLocale } from "#lib/i18n.js";
import { pulseMascot, setMascotMood } from "#lib/mascot.svelte.js";
import { m } from "#lib/paraglide/messages.js";
import { getLocalizedStoreHref } from "#lib/i18n.js";

type Props = {
  sectionId?: string;
  apps: readonly App[];
  categories: readonly Category[];
  isPreviewMode?: boolean;
  locale: StoreLocale;
  heading?: string;
  subtitle?: string;
  highlightText?: string;
  ctaHref?: string;
  ctaLabel?: string;
  showDealBadges?: boolean;
  showPortal?: boolean;
  onSelectApp: (app: App, originEl?: HTMLElement | null) => void;
};

let {
  sectionId = "store-featured",
  apps,
  categories,
  isPreviewMode = false,
  locale,
  heading,
  subtitle,
  highlightText,
  ctaHref,
  ctaLabel,
  showDealBadges = false,
  showPortal = true,
  onSelectApp,
}: Props = $props();

const categoryLookup = $derived(
  new Map(categories.map((category) => [category.id, category])),
);

let activeSlug = $state<string | undefined>(undefined);
let plinthEl = $state<HTMLDivElement | null>(null);

const activeApp = $derived(
  apps.find((app) => app.slug === activeSlug) ?? apps[0],
);
const activeCategory = $derived(
  activeApp ? categoryLookup.get(activeApp.categoryId) : undefined,
);
const activeCurrency = $derived(
  getStoreCurrency(page.data.visitorCurrency as string | undefined),
);
const fxRates = $derived(page.data.fxRates as StoreDisplayFxRates | undefined);
const currencyMatrix = $derived(
  page.data.currencyMatrix as CurrencyPriceMatrix | undefined,
);
const activeMetrics = $derived(
  activeApp
    ? getAppMetrics(activeApp, {
        categories,
        includeSampleOffers: isPreviewMode,
      })
    : undefined,
);
const activeOfferDisplay = $derived(
  activeApp && activeMetrics?.startingOffer
    ? withOfferDisplayCurrency({
        appId: activeApp.id,
        offer: activeMetrics.startingOffer,
        targetCurrency: activeCurrency,
        matrix: currencyMatrix,
        fxRates,
      })
    : undefined,
);
const activePrice = $derived(
  activeOfferDisplay
    ? formatStorePrice(activeOfferDisplay.price, locale)
    : undefined,
);
const activeCompareAt = $derived(
  activeOfferDisplay?.compareAtPrice
    ? formatStorePrice(activeOfferDisplay.compareAtPrice, locale)
    : undefined,
);
const activeDiscountPercent = $derived(
  activeOfferDisplay ? getCompareAtSavingsPercent(activeOfferDisplay) : 0,
);
const activeDealBadge = $derived(
  showDealBadges && activeApp
    ? getAppSupplierDealSummary(activeApp, locale, isPreviewMode)?.label
    : undefined,
);
const activeBadgeLabel = $derived(
  showDealBadges
    ? (activeDealBadge ?? null)
    : activeDiscountPercent > 0
      ? `-${activeDiscountPercent}%`
      : null,
);
const activeWarranty = $derived(
  activeMetrics?.startingOffer
    ? m.store_warranty_per_plan({}, { locale })
    : undefined,
);
const activeOrigin = $derived(
  activeApp ? resolveAppDataOrigin(activeApp) : "sample",
);
const activeOriginBadge = $derived(formatOriginBadge(activeOrigin, locale));

const activePreviewLabels = $derived.by(() => {
  if (!activeApp) return [] as string[];
  const dedupe = (items: string[]): string[] => {
    const seen = new Set<string>();
    const result: string[] = [];
    for (const item of items) {
      const clean = item.trim();
      if (!clean) continue;
      const key = clean.replace(/\s+/g, " ").toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(clean);
      if (result.length >= 3) break;
    }
    return result;
  };
  if (activeApp.offerGroups && activeApp.offerGroups.length > 0) {
    return dedupe(
      activeApp.offerGroups.map((group) => getText(group.label, locale)),
    );
  }
  if (activeMetrics?.creditMin && activeMetrics?.creditMax) {
    const min = formatStoreCreditAmount(activeMetrics.creditMin, locale);
    const max = formatStoreCreditAmount(activeMetrics.creditMax, locale);
    if (min && max) return [min === max ? min : `${min} – ${max}`];
  }
  return dedupe(
    activeApp.subscriptions
      .filter((sub) => sub.status === "active")
      .map((sub) => getText(sub.name, locale)),
  );
});

const maxShowcaseDiscount = $derived.by(() => {
  let maxPct = 0;
  for (const app of apps) {
    const metrics = getAppMetrics(app, {
      categories,
      includeSampleOffers: isPreviewMode,
    });
    if (metrics.maxSavingsPercent > maxPct) maxPct = metrics.maxSavingsPercent;
  }
  return maxPct;
});

function localized(value: Parameters<typeof getText>[0]): string {
  return getText(value, locale);
}

function previewApp(app: App): void {
  activeSlug = app.slug;
  setMascotMood("curious");
}

function handleRosterLeave(): void {
  setMascotMood("idle");
}

function updateInkOrigin(event: PointerEvent): void {
  const target = event.currentTarget;
  if (!(target instanceof HTMLElement)) return;
  const bounds = target.getBoundingClientRect();
  target.style.setProperty("--ink-x", `${event.clientX - bounds.left}px`);
  target.style.setProperty("--ink-y", `${event.clientY - bounds.top}px`);
}
</script>

<!-- Editorial Discovery Folio: Architectural Roster + Living Specimen Plinth + Atlas Gateway -->
<section
	id={sectionId}
	class={`mx-auto w-full scroll-mt-[calc(var(--store-header-height)+1rem)] pt-10 [max-width:min(92rem,calc(100%_-_2_*_var(--layout-margin)))] sm:pt-16 ${
		showPortal ? "pb-14 sm:pb-20" : "pb-6 sm:pb-10"
	}`}
	aria-labelledby={`${sectionId}-title`}
>
	<!-- Editorial Section Masthead -->
	<div class="mb-7 flex flex-wrap items-end justify-between gap-4 sm:mb-10">
		<div class="space-y-1.5">
			<h2
				id={`${sectionId}-title`}
				class="text-[clamp(1.7rem,3.2vw,2.5rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-foreground rtl:tracking-normal"
			>
				{heading ?? m.store_most_used_heading({}, { locale })}
			</h2>
			<p class="text-[14px] text-foreground/65 sm:text-[15px]">
				{subtitle ?? m.store_most_used_subtitle({}, { locale })}
			</p>
			{#if highlightText ?? (maxShowcaseDiscount > 0 ? m.store_discount_up_to({ percent: maxShowcaseDiscount }, { locale }) : undefined)}
				<p class="inline-flex items-center gap-2 pt-0.5 text-[12px] font-semibold text-primary">
					<span class="size-1.5 rotate-45 bg-primary" aria-hidden="true"></span>
					<span>
						{highlightText ??
							m.store_discount_up_to(
								{ percent: maxShowcaseDiscount },
								{ locale },
							)}
					</span>
				</p>
			{/if}
		</div>

		<a
			href={ctaHref ?? getLocalizedStoreHref("/catalog", locale)}
			onclick={() => pulseMascot(320)}
			class="group inline-flex shrink-0 items-center gap-2 text-[13.5px] font-medium text-foreground/78 no-underline transition-colors hover:text-foreground sm:text-[14.5px]"
		>
			<span class="underline decoration-foreground/25 underline-offset-4 transition-colors group-hover:decoration-foreground/70">
				{ctaLabel ?? m.store_explore_full_catalog({}, { locale })}
			</span>
			<ArrowRight
				class="size-4 transition-transform duration-200 group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
				aria-hidden="true"
			/>
		</a>
	</div>

	<!-- Asymmetric Split Folio (Desktop) / Architectural Roster (Mobile) -->
	<div class="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12 xl:gap-14">
		<!-- Start Column: Architectural Hairline Roster (Transparent logos, unified Atlas typography) -->
		<div
			class="lg:col-span-7"
			role="presentation"
			onpointerleave={handleRosterLeave}
		>
			<div class="border-t border-border/50">
				{#each apps as app (app.id)}
					{@const isFocused = activeApp?.id === app.id}
					{@const metrics = getAppMetrics(app, { categories, includeSampleOffers: isPreviewMode })}
					{@const displayStarting = metrics.startingOffer
						? withOfferDisplayCurrency({
								appId: app.id,
								offer: metrics.startingOffer,
								targetCurrency: activeCurrency,
								matrix: currencyMatrix,
								fxRates,
							})
						: undefined}
					{@const price = displayStarting ? formatStorePrice(displayStarting.price, locale) : undefined}
					{@const compareAtPrice = displayStarting?.compareAtPrice
						? formatStorePrice(displayStarting.compareAtPrice, locale)
						: undefined}
					{@const discountPercent = displayStarting ? getCompareAtSavingsPercent(displayStarting) : 0}
					{@const rowDealBadge = showDealBadges
						? (getAppSupplierDealSummary(app, locale, isPreviewMode)?.label ?? null)
						: null}
					{@const rowBadgeLabel = showDealBadges
						? rowDealBadge
						: discountPercent > 0
							? `-${discountPercent}%`
							: null}
					{@const rowOutOfStock = isAppOutOfStock(app)}
					<button
						type="button"
						data-focused={isFocused ? "true" : "false"}
						onpointerenter={() => previewApp(app)}
						onfocus={() => previewApp(app)}
						onclick={(event) => onSelectApp(app, event.currentTarget)}
						class="roster-row group/row relative flex w-full cursor-pointer flex-col items-stretch gap-2 border-b border-border/50 px-2 py-4 text-start transition-[background-color] duration-200 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring lg:flex-row lg:items-center lg:justify-between lg:gap-4 lg:py-3.5 sm:px-3"
					>
						<!-- Architectural Leading Drafting Beam -->
						<span
							class="roster-rail-mark pointer-events-none absolute inset-y-0 start-0 w-[2px]"
							aria-hidden="true"
						></span>

						<!-- Mobile Clean Stacked Card (< lg): Full title right beside logo, crisp price, full 2-line readable description -->
						<div class="flex w-full flex-col gap-2 ps-2.5 lg:hidden">
							<div class="flex items-start justify-between gap-3">
								<div class="flex min-w-0 flex-1 items-center gap-3">
									<div
										class="shrink-0 transition-transform duration-260 ease-out group-hover/row:-translate-y-0.5 group-hover/row:scale-[1.08] group-data-[focused=true]/row:scale-[1.04]"
									>
										<AppLogo {app} {locale} size={42} framed={false} decorative />
									</div>
									<div class="min-w-0 flex-1 text-start">
										<span
											class="roster-title block text-start text-[16px] font-semibold leading-snug tracking-[-0.015em] text-foreground transition-transform duration-250 ease-out rtl:tracking-normal"
										>
											<bdi dir="auto">{localized(app.name)}</bdi>
										</span>
									</div>
								</div>

								{#if price}
									<div class="tabular-nums lining-nums flex shrink-0 flex-col items-end whitespace-nowrap">
										<div class="flex items-center gap-1.5">
											<span class="text-[11px] font-medium text-foreground/52">
												{m.store_starts_from({}, { locale })}
											</span>
											{#if rowBadgeLabel}
												<Badge
													variant="success"
													dir="auto"
													class={showDealBadges
														? "px-1.5 py-[0.1875rem] text-[10.5px] font-semibold tabular-nums lining-nums"
														: "px-1.5 py-[0.1875rem] font-mono text-[10.5px] tabular-nums lining-nums"}
												>
													{rowBadgeLabel}
												</Badge>
											{/if}
										</div>
										<div class="mt-0.5 flex items-baseline gap-1.5">
											<span dir="ltr" class="text-[15.5px] font-semibold tracking-[-0.015em] text-foreground">
												<bdi>{price}</bdi>
											</span>
											{#if compareAtPrice}
												<span dir="ltr" class="text-[11.5px] text-foreground/42 line-through">
													<bdi>{compareAtPrice}</bdi>
												</span>
											{/if}
										</div>
									</div>
								{:else if rowOutOfStock}
									<Badge
										variant="outline"
										class="shrink-0 border-primary/25 bg-primary/[0.08] px-[0.4375rem] py-[0.1875rem] text-[11.5px] font-medium leading-[1.15] text-primary dark:border-primary/35 dark:bg-primary/15"
									>
										{m.store_stock_out({}, { locale })}
									</Badge>
								{:else}
									<Badge
										variant="outline"
										class="shrink-0 border-primary/25 bg-primary/[0.08] px-[0.4375rem] py-[0.1875rem] text-[11.5px] font-medium leading-[1.15] text-primary dark:border-primary/35 dark:bg-primary/15"
									>
										{m.store_coming_soon({}, { locale })}
									</Badge>
								{/if}
							</div>

							<div class="flex items-end justify-between gap-3">
								<p class="line-clamp-2 flex-1 text-[13px] leading-[1.55] text-foreground/68">
									{localized(app.description)}
								</p>
								<span
									class="roster-arrow-cue grid size-7 shrink-0 place-items-center"
									aria-hidden="true"
								>
									<ArrowRight
										class="size-4 transition-transform duration-220 group-hover/row:translate-x-0.5 rtl:rotate-180 rtl:group-hover/row:-translate-x-0.5"
									/>
								</span>
							</div>
						</div>

						<!-- Desktop Roster Row (lg+) -->
						<div class="hidden min-w-0 flex-1 items-center gap-3.5 ps-2.5 lg:flex sm:gap-4 sm:ps-3">
							<div
								class="shrink-0 transition-transform duration-260 ease-out group-hover/row:-translate-y-0.5 group-hover/row:scale-[1.08] group-data-[focused=true]/row:scale-[1.04]"
							>
								<AppLogo {app} {locale} size={42} framed={false} decorative />
							</div>

							<div class="min-w-0 flex-1 text-start">
								<span
									class="roster-title block truncate text-[16px] font-semibold tracking-[-0.015em] text-foreground transition-transform duration-250 ease-out rtl:tracking-normal sm:text-[1.22rem]"
								>
									<bdi dir="auto">{localized(app.name)}</bdi>
								</span>
							</div>
						</div>

						<!-- End Price + Kinetic Launch Cue (Desktop lg+ — sleek single-line architectural rhythm with inline "يبدأ من") -->
						<div class="hidden shrink-0 items-center gap-3 lg:flex sm:gap-3.5">
							{#if price}
								<div class="tabular-nums lining-nums flex items-baseline gap-2 whitespace-nowrap">
									<span class="text-[11.5px] font-medium text-foreground/50">
										{m.store_starts_from({}, { locale })}
									</span>
									<span dir="ltr" class="text-[15px] font-semibold tracking-[-0.015em] text-foreground">
										<bdi>{price}</bdi>
									</span>
									{#if compareAtPrice}
										<span dir="ltr" class="text-[11.5px] text-foreground/42 line-through">
											<bdi>{compareAtPrice}</bdi>
										</span>
									{/if}
									{#if rowBadgeLabel}
										<Badge
											variant="success"
											dir="auto"
											class={showDealBadges
												? "px-1.5 py-[0.1875rem] text-[10.5px] font-semibold tabular-nums lining-nums"
												: "px-1.5 py-[0.1875rem] font-mono text-[10.5px] tabular-nums lining-nums"}
										>
											{rowBadgeLabel}
										</Badge>
									{/if}
								</div>
							{:else if rowOutOfStock}
								<Badge variant="outline" class="border-primary/25 bg-primary/[0.08] px-[0.4375rem] py-[0.1875rem] text-[11.5px] font-medium leading-[1.15] text-primary dark:border-primary/35 dark:bg-primary/15">
									{m.store_stock_out({}, { locale })}
								</Badge>
							{:else}
								<Badge variant="outline" class="border-primary/25 bg-primary/[0.08] px-[0.4375rem] py-[0.1875rem] text-[11.5px] font-medium leading-[1.15] text-primary dark:border-primary/35 dark:bg-primary/15">
									{m.store_coming_soon({}, { locale })}
								</Badge>
							{/if}

							<span
								class="roster-arrow-cue grid size-7.5 place-items-center"
								aria-hidden="true"
							>
								<ArrowRight
									class="size-4 transition-transform duration-220 group-hover/row:translate-x-0.5 rtl:rotate-180 rtl:group-hover/row:-translate-x-0.5"
								/>
							</span>
						</div>
					</button>
				{/each}
			</div>
		</div>

		<!-- End Column (Desktop): Sticky Transparent Architectural Gallery Stage (Zero filled box or color wash) -->
		{#if activeApp && activeMetrics}
			<aside
				class="hidden lg:sticky lg:top-[calc(var(--store-header-height)+2rem)] lg:col-span-5 lg:block"
				aria-live="polite"
			>
				<div
					bind:this={plinthEl}
					class="specimen-stage relative border-t border-border bg-transparent pt-6 pb-2"
				>
					<!-- Short Architectural Keystroke Index Bar on Top Rule -->
					<span class="pointer-events-none absolute start-0 -top-px h-[2px] w-12 bg-foreground" aria-hidden="true"></span>

					{#key `${activeApp.id}-${locale}`}
						<div class="specimen-enter relative z-[1] flex flex-col">
							<!-- Realm & Origin Line -->
							<div class="flex items-center justify-between gap-2 text-[12.5px] font-medium text-foreground/62">
								{#if activeCategory}
									<span class="inline-flex items-center gap-1.5">
										<span class="inline-flex text-foreground">
											<AtlasGlyph categoryId={activeApp.categoryId} size={15} active />
										</span>
										<span>{localized(activeCategory.name)}</span>
									</span>
								{/if}

								{#if !isPreviewMode && activeOrigin === "reference"}
									<span class="font-mono text-[11px] font-medium text-foreground/50">
										{activeOriginBadge}
									</span>
								{/if}
							</div>

							<!-- Hero Transparent Specimen Mark Floating inside Precision Monochrome Reticle -->
							<div class="relative my-8 flex items-center justify-center py-6">
								<!-- Pure Geometric Hairline Crosshair Reticle (Zero fill, transparent backdrop) -->
								<svg
									class="specimen-reticle pointer-events-none absolute size-44 text-foreground"
									viewBox="0 0 180 180"
									fill="none"
									aria-hidden="true"
								>
									<circle cx="90" cy="90" r="82" stroke="currentColor" stroke-opacity="0.09" stroke-width="1" stroke-dasharray="3 5" />
									<circle cx="90" cy="90" r="56" stroke="currentColor" stroke-opacity="0.12" stroke-width="1" />
									<line x1="90" y1="0" x2="90" y2="16" stroke="currentColor" stroke-opacity="0.22" stroke-width="1" />
									<line x1="90" y1="164" x2="90" y2="180" stroke="currentColor" stroke-opacity="0.22" stroke-width="1" />
									<line x1="0" y1="90" x2="16" y2="90" stroke="currentColor" stroke-opacity="0.22" stroke-width="1" />
									<line x1="164" y1="90" x2="180" y2="90" stroke="currentColor" stroke-opacity="0.22" stroke-width="1" />
								</svg>

								<div class="relative z-[1]">
									<AppLogo
										app={activeApp}
										{locale}
										size={84}
										framed={false}
										decorative
									/>
								</div>
							</div>

							<!-- Editorial Identity -->
							<div class="space-y-2 text-start">
								<h3
									class="text-[1.65rem] font-bold leading-tight tracking-[-0.025em] text-foreground rtl:tracking-normal xl:text-[1.85rem]"
								>
									<bdi dir="auto">{localized(activeApp.name)}</bdi>
								</h3>
								<p class="text-[14px] leading-[1.68] text-foreground/68">
									{localized(activeApp.description)}
								</p>
							</div>

							<!-- Authentic Plan / Tier Specs (Pure open typography, zero boxes) -->
							{#if activePreviewLabels.length > 0}
								<div class="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12.5px] font-medium text-foreground/60">
									{#each activePreviewLabels as label, index (label)}
										{#if index > 0}
											<span class="text-foreground/22" aria-hidden="true">·</span>
										{/if}
										<span dir="auto"><bdi dir="auto">{label}</bdi></span>
									{/each}
								</div>
							{/if}

							<!-- Commercial Threshold & Seamless Launch to Product Portal -->
							<div class="mt-7 flex items-end justify-between gap-4 border-t border-border/50 pt-5">
								<div>
									{#if activePrice}
										<div class="flex flex-wrap items-center gap-2">
											<span class="text-[11.5px] font-medium text-foreground/58">
												{m.store_starts_from({}, { locale })}
											</span>
											{#if activeBadgeLabel}
												<Badge
													variant="success"
													dir="auto"
													class={showDealBadges
														? "px-1.5 py-[0.1875rem] text-[10.5px] font-semibold tabular-nums lining-nums"
														: "px-1.5 py-[0.1875rem] font-mono text-[10.5px] tabular-nums lining-nums"}
												>
													{activeBadgeLabel}
												</Badge>
											{/if}
											{#if activeWarranty}
												<span class="inline-flex items-center gap-1 text-[11.5px] font-medium text-primary">
													<BadgeCheck class="size-3.5 shrink-0" aria-hidden="true" />
													<span>{activeWarranty}</span>
												</span>
											{/if}
										</div>
										<div class="tabular-nums lining-nums mt-0.5 flex items-baseline gap-1.5 whitespace-nowrap">
											<span dir="ltr" class="text-[1.35rem] font-bold tracking-[-0.02em] text-foreground">
												<bdi>{activePrice}</bdi>
											</span>
											{#if activeCompareAt}
												<span dir="ltr" class="text-[13px] text-foreground/42 line-through">
													<bdi>{activeCompareAt}</bdi>
												</span>
											{/if}
										</div>
									{:else if isAppOutOfStock(activeApp)}
										<Badge variant="outline" class="border-primary/25 bg-primary/[0.08] px-[0.4375rem] py-[0.1875rem] text-[11.5px] font-medium leading-[1.15] text-primary dark:border-primary/35 dark:bg-primary/15">
											{m.store_stock_out({}, { locale })}
										</Badge>
									{:else}
										<Badge variant="outline" class="border-primary/25 bg-primary/[0.08] px-[0.4375rem] py-[0.1875rem] text-[11.5px] font-medium leading-[1.15] text-primary dark:border-primary/35 dark:bg-primary/15">
											{m.store_coming_soon({}, { locale })}
										</Badge>
									{/if}
								</div>

								<button
									type="button"
									onpointerenter={updateInkOrigin}
									onclick={() => onSelectApp(activeApp, plinthEl)}
									class="mulverse-ink-pill group/cta inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-foreground px-5.5 text-[13.5px] font-semibold text-background transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
								>
									<span>{m.store_inspect_plans({}, { locale })}</span>
									<ArrowRight
										class="size-4 transition-transform duration-200 group-hover/cta:translate-x-0.5 rtl:rotate-180 rtl:group-hover/cta:-translate-x-0.5"
										aria-hidden="true"
									/>
								</button>
							</div>
						</div>
					{/key}
				</div>
			</aside>
		{/if}
	</div>

	{#if showPortal}
		<!-- Architectural Catalog Portal Threshold -->
		<div class="mt-14 rounded-[24px] border border-border/50 bg-card px-6 py-9 sm:mt-20 sm:px-10 sm:py-12">
			<div class="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
				<div class="max-w-xl space-y-2.5">
					<h2 class="text-[clamp(1.6rem,3.4vw,2.65rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-foreground rtl:tracking-normal">
						{m.store_portal_title({}, { locale })}
					</h2>
					<p class="text-xs leading-relaxed text-muted-foreground sm:text-sm">
						{m.store_portal_description({}, { locale })}
					</p>
				</div>

				<a
					href={getLocalizedStoreHref("/catalog", locale)}
					onpointerenter={updateInkOrigin}
					onclick={() => pulseMascot(400)}
					class="mulverse-ink-pill group/portal inline-flex h-12 w-fit shrink-0 items-center gap-3 rounded-full bg-foreground px-7 text-sm font-medium text-background no-underline transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
				>
					<span>{m.store_explore_full_catalog({}, { locale })}</span>
					<ArrowRight
						class="size-4 transition-transform duration-200 group-hover/portal:translate-x-0.5 rtl:rotate-180 rtl:group-hover/portal:-translate-x-0.5"
						aria-hidden="true"
					/>
				</a>
			</div>

			<!-- Direct Open Realm Doors into /catalog?category=... (Pure monochrome icon + typography) -->
			<div class="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-border/50 pt-6">
				{#each categories as category (category.id)}
					<a
						href={getLocalizedStoreHref(`/catalog?category=${encodeURIComponent(category.id)}`, locale)}
						onclick={() => pulseMascot(280)}
						class="portal-door group/door inline-flex items-center gap-1.5 text-xs font-medium text-foreground/60 no-underline transition-colors duration-200 hover:text-foreground sm:text-[13px]"
					>
						<span class="portal-door-icon inline-flex text-foreground/50 transition-all duration-200 group-hover/door:-translate-y-0.5 group-hover/door:text-foreground">
							<AtlasGlyph categoryId={category.id} size={15} />
						</span>
						<span>{localized(category.name)}</span>
					</a>
				{/each}
			</div>
		</div>
	{/if}
</section>

<style>
	.roster-row {
		background-color: transparent;
	}

	.roster-row[data-focused="true"],
	.roster-row:hover {
		background-color: color-mix(in oklch, var(--foreground) 2.8%, transparent);
	}

	.roster-rail-mark {
		background-color: var(--foreground);
		transform-origin: top center;
		transform: scaleY(0);
		transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.roster-row[data-focused="true"] .roster-rail-mark,
	.roster-row:hover .roster-rail-mark {
		transform: scaleY(1);
	}

	.roster-row[data-focused="true"] .roster-title,
	.roster-row:hover .roster-title {
		transform: translateX(4px);
	}

	:global([dir="rtl"]) .roster-row[data-focused="true"] .roster-title,
	:global([dir="rtl"]) .roster-row:hover .roster-title {
		transform: translateX(-4px);
	}

	.roster-arrow-cue {
		color: color-mix(in oklch, var(--foreground) 44%, transparent);
		transition: color 220ms ease;
	}

	.roster-row[data-focused="true"] .roster-arrow-cue,
	.roster-row:hover .roster-arrow-cue {
		color: var(--foreground);
	}

	/* Precision Reticle Reveal on Product Switch */
	@keyframes reticle-in {
		from {
			opacity: 0;
			transform: scale(0.92) rotate(-14deg);
		}
		to {
			opacity: 1;
			transform: scale(1) rotate(0deg);
		}
	}

	.specimen-reticle {
		animation: reticle-in 420ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	@keyframes specimen-reveal {
		from {
			opacity: 0;
			transform: translateY(7px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	.specimen-enter {
		animation: specimen-reveal 240ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	@media (prefers-reduced-motion: reduce) {
		.roster-rail-mark,
		.roster-title,
		.roster-arrow-cue,
		.specimen-reticle,
		.specimen-enter,
		.portal-door-icon {
			animation: none !important;
			transition: none !important;
			transform: none !important;
		}
	}
</style>
