<script lang="ts">
import { page } from "$app/state";
import type { App, Category } from "@mulverse/catalog";
import {
  getCompareAtSavingsPercent,
  getText,
  isOfferOrderable,
} from "@mulverse/catalog";
import { ArrowRight, BadgeCheck } from "@mulverse/ui/icons";
import { Badge } from "@mulverse/ui/components/ui/badge";
import {
  formatOriginBadge,
  formatStoreCreditAmount,
  formatStoreDuration,
  formatStorePrice,
  resolveAppDataOrigin,
} from "#lib/catalog-format.js";
import {
  getAppMetrics,
  getBestSupplierDealOffer,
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
import { m } from "#lib/paraglide/messages.js";

type Props = {
  app: App;
  categoryName: string;
  categoryAccent: string;
  categories?: readonly Category[];
  isPreviewMode?: boolean;
  isDealsView?: boolean;
  locale: StoreLocale;
  featured?: boolean;
  mode?: "grid" | "list";
  onOpen: (
    app: App,
    originEl?: HTMLElement | null,
    preferredOfferId?: string,
  ) => void;
};

let {
  app,
  categoryName,
  categoryAccent,
  categories,
  isPreviewMode = false,
  isDealsView = false,
  locale,
  featured = false,
  mode = "grid",
  onOpen,
}: Props = $props();

const appName = $derived(getText(app.name, locale));
const appDescription = $derived(getText(app.description, locale));
const activeCurrency = $derived(
  getStoreCurrency(page.data.visitorCurrency as string | undefined),
);
const fxRates = $derived(page.data.fxRates as StoreDisplayFxRates | undefined);
const currencyMatrix = $derived(
  page.data.currencyMatrix as CurrencyPriceMatrix | undefined,
);
const metrics = $derived(
  getAppMetrics(app, { categories, includeSampleOffers: isPreviewMode }),
);
const bestDealMatch = $derived(
  isDealsView
    ? getBestSupplierDealOffer(app, locale, isPreviewMode)
    : undefined,
);
const primaryOffer = $derived(bestDealMatch?.offer ?? metrics.startingOffer);
const startingOfferDisplay = $derived(
  primaryOffer
    ? withOfferDisplayCurrency({
        appId: app.id,
        offer: primaryOffer,
        targetCurrency: activeCurrency,
        matrix: currencyMatrix,
        fxRates,
      })
    : undefined,
);
const startingPrice = $derived(
  startingOfferDisplay
    ? formatStorePrice(startingOfferDisplay.price, locale)
    : undefined,
);
const startingCompareAt = $derived(
  startingOfferDisplay?.compareAtPrice
    ? formatStorePrice(startingOfferDisplay.compareAtPrice, locale)
    : undefined,
);
const startingDiscountPercent = $derived(
  startingOfferDisplay ? getCompareAtSavingsPercent(startingOfferDisplay) : 0,
);
const maxAppDiscountPercent = $derived.by(() => {
  if (startingDiscountPercent > 0) return startingDiscountPercent;
  let best = 0;
  for (const sub of app.subscriptions) {
    if (
      metrics.activeOfferCount > 0
        ? !isOfferOrderable(app, sub)
        : sub.status !== "active"
    )
      continue;
    const disp = withOfferDisplayCurrency({
      appId: app.id,
      offer: sub,
      targetCurrency: activeCurrency,
      matrix: currencyMatrix,
      fxRates,
    });
    const pct = getCompareAtSavingsPercent(disp);
    if (pct > best) best = pct;
  }
  return best;
});
const discountBadgeLabel = $derived(
  startingDiscountPercent > 0
    ? `-${startingDiscountPercent}%`
    : maxAppDiscountPercent > 0
      ? m.store_discount_up_to({ percent: maxAppDiscountPercent }, { locale })
      : null,
);
const supplierDealBadgeLabel = $derived(
  isDealsView ? (bestDealMatch?.label ?? null) : null,
);
const activeBadgeLabel = $derived(
  isDealsView ? supplierDealBadgeLabel : discountBadgeLabel,
);
const creditRangeLabel = $derived.by(() => {
  if (!metrics.creditMin || !metrics.creditMax) return undefined;
  const minText = formatStoreCreditAmount(metrics.creditMin, locale);
  const maxText = formatStoreCreditAmount(metrics.creditMax, locale);
  if (!minText || !maxText) return undefined;
  return minText === maxText ? minText : `${minText} – ${maxText}`;
});
const warrantyLabel = $derived(
  startingPrice ? m.store_warranty_per_plan({}, { locale }) : undefined,
);
const isNonActive = $derived(app.status !== "active");
const appOutOfStock = $derived(isAppOutOfStock(app));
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
    if (
      metrics.activeOfferCount > 0
        ? !isOfferOrderable(app, sub)
        : sub.status !== "active"
    )
      continue;
    const dur = formatStoreDuration(sub.duration, locale);
    if (dur && !seen.has(dur)) {
      seen.add(dur);
      labels.push(dur);
    }
    if (labels.length >= 3) break;
  }
  return labels;
});
</script>

{#if mode === "list"}
	<!-- Architectural Atlas Comparison Ledger Row (Pure Monochrome Geometry) -->
	<button
		type="button"
		data-api={metrics.isApiCategory ? "true" : "false"}
		data-realm={app.categoryId}
		data-accent={categoryAccent}
		onclick={(event) => onOpen(app, event.currentTarget, bestDealMatch?.offer.id)}
		aria-label={`${m.store_open_details({}, { locale })} ${appName}`}
		class="atlas-specimen atlas-list-row group/cell relative flex w-full cursor-pointer items-center justify-between gap-4 border-b border-border/50 px-3 py-4.5 text-start outline-none focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring sm:grid sm:grid-cols-12 sm:items-center sm:gap-5 sm:px-5 sm:py-5"
	>
		<!-- Vertical Architectural Drafting Beam -->
		<span
			class="atlas-beam-vertical pointer-events-none absolute inset-y-0 start-0 z-[2] w-[2px]"
			aria-hidden="true"
		></span>

		<!-- Identity: Transparent Brand Logo + Name + Description -->
		<div class="flex min-w-0 flex-1 items-center gap-3.5 sm:col-span-5 sm:gap-4">
			<div class="atlas-logo shrink-0">
				<AppLogo {app} {locale} size={46} framed={false} decorative />
			</div>
			<div class="min-w-0 flex-1">
				<div class="flex flex-wrap items-center gap-x-2 gap-y-0.5">
					<h2
						class="atlas-title text-start text-[16px] font-semibold leading-snug tracking-[-0.015em] text-foreground rtl:tracking-normal"
					>
						<bdi dir="auto">{appName}</bdi>
					</h2>
					{#if metrics.isApiCategory}
						<span
							class="shrink-0 font-mono text-[10.5px] font-semibold tracking-[0.06em] text-foreground/58 uppercase"
						>
							· {m.store_api_badge({}, { locale })}
						</span>
					{/if}
					{#if isNonActive}
						<span
							class="shrink-0 text-[12px] font-medium text-foreground/55"
						>
							{app.status === "coming-soon"
								? m.store_coming_soon({}, { locale })
								: m.store_unavailable({}, { locale })}
						</span>
					{/if}
				</div>
				<p class="mt-1 text-[13.5px] leading-relaxed text-foreground/66">
					{appDescription}
				</p>
			</div>
		</div>

		<!-- Realm + Structured Plan Tokens / API Credit Spectrum -->
		<div class="hidden min-w-0 flex-col gap-1.5 sm:col-span-4 sm:flex">
			<div class="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] font-medium text-foreground/64">
				<span class="inline-flex shrink-0 text-foreground/55 transition-colors duration-200 group-hover/cell:text-foreground">
					<AtlasGlyph categoryId={app.categoryId} size={14} />
				</span>
				<span>{categoryName}</span>
				{#if warrantyLabel}
					<span class="text-foreground/22" aria-hidden="true">·</span>
					<span
						class="inline-flex shrink-0 items-center gap-1 text-[12px] font-medium text-foreground/72"
					>
						<BadgeCheck class="size-3.5 text-primary" aria-hidden="true" />
						<span>{warrantyLabel}</span>
					</span>
				{/if}
			</div>

			{#if creditRangeLabel}
				<div class="flex items-center gap-2 font-mono text-[12px] font-medium text-foreground/78">
					<span class="text-foreground/55">
						{m.catalog_api_credits_tag({}, { locale })}
					</span>
					<span class="text-foreground/22" aria-hidden="true">·</span>
					<span dir="ltr" class="tabular-nums lining-nums">{creditRangeLabel}</span>
				</div>
			{:else if variantPreview.length > 0}
				<div class="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] font-medium text-foreground/60">
					{#each variantPreview as tier, index (tier)}
						{#if index > 0}
							<span class="text-foreground/22" aria-hidden="true">·</span>
						{/if}
						<span dir="auto" class="transition-colors duration-200 group-hover/cell:text-foreground/85">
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
					{#if activeBadgeLabel}
						<Badge
							variant="success"
							dir="auto"
							class={isDealsView
								? "mb-0.5 px-1.5 py-[0.1875rem] text-[10.5px] font-semibold tabular-nums lining-nums"
								: "mb-0.5 px-1.5 py-[0.1875rem] font-mono text-[10.5px] tabular-nums lining-nums"}
						>
							{activeBadgeLabel}
						</Badge>
					{/if}
					<div
						class="tabular-nums lining-nums flex items-baseline gap-1.5 whitespace-nowrap"
					>
						<span
							dir="ltr"
							class="text-[16px] font-semibold tracking-[-0.015em] text-foreground"
						>
							<bdi>{startingPrice}</bdi>
						</span>
						{#if startingCompareAt}
							<span dir="ltr" class="text-[11.5px] text-foreground/42 line-through">
								<bdi>{startingCompareAt}</bdi>
							</span>
						{/if}
					</div>
					{#if !isPreviewMode && dataOrigin === "reference"}
						<span
							class="mt-0.5 hidden font-mono text-[11px] text-foreground/55 sm:inline"
						>
							{originBadgeText}
						</span>
					{/if}
				{:else if appOutOfStock}
					<Badge variant="outline" class="border-primary/25 bg-primary/[0.08] px-[0.4375rem] py-[0.1875rem] text-[11.5px] font-medium leading-[1.15] text-primary dark:border-primary/35 dark:bg-primary/15">
						{m.store_stock_out({}, { locale })}
					</Badge>
				{:else}
					<Badge variant="outline" class="border-primary/25 bg-primary/[0.08] px-[0.4375rem] py-[0.1875rem] text-[11.5px] font-medium leading-[1.15] text-primary dark:border-primary/35 dark:bg-primary/15">
						{m.store_coming_soon({}, { locale })}
					</Badge>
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
	<!-- Mulverse Living Digital Atlas Specimen Cell (Pure Monochrome Geometry) -->
	<button
		type="button"
		data-api={metrics.isApiCategory ? "true" : "false"}
		data-realm={app.categoryId}
		data-featured={featured ? "true" : "false"}
		onclick={(event) => onOpen(app, event.currentTarget, bestDealMatch?.offer.id)}
		aria-label={`${m.store_open_details({}, { locale })} ${appName}`}
		class={`atlas-specimen group/cell relative flex h-full w-full cursor-pointer flex-col items-stretch justify-between gap-2.5 border-b border-border/50 px-1.5 py-4 text-start outline-none focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring sm:gap-0 sm:border-e ${
			featured
				? "sm:min-h-[16.25rem] sm:px-7 sm:py-6.5"
				: "sm:min-h-[15.75rem] sm:px-6 sm:py-6"
		}`}
	>
		<!-- Precision Architectural Top Drafting Beam -->
		<span
			class="atlas-beam-top pointer-events-none absolute inset-x-0 top-0 z-[2] h-[1.5px]"
			aria-hidden="true"
		></span>

		<!-- Architectural Corner Registration Bracket -->
		<span
			class="atlas-corner-mark pointer-events-none absolute end-3.5 top-3.5 hidden size-2.5 sm:block"
			aria-hidden="true"
		></span>

		<!-- Mobile Clean Editorial Card Composition (Full legible title, 2-line description, wrapping metadata — zero awkward clipping) -->
		<div class="relative z-[1] flex w-full flex-col gap-2.5 sm:hidden">
			<!-- Row 1: Logo + Full Name (start) | Price & Discount (end) -->
			<div class="flex items-start justify-between gap-3">
				<div class="flex min-w-0 flex-1 items-center gap-3">
					<div class="atlas-logo shrink-0">
						<AppLogo
							{app}
							{locale}
							size={42}
							framed={false}
							decorative
						/>
					</div>
					<div class="min-w-0 flex-1 text-start">
						<h2
							class="atlas-title text-start text-[15.5px] font-semibold leading-snug tracking-[-0.015em] text-foreground rtl:tracking-normal"
						>
							<bdi dir="auto">{appName}</bdi>
						</h2>
						{#if isNonActive}
							<span class="mt-0.5 block text-[11.5px] font-medium text-foreground/55">
								{app.status === "coming-soon"
									? m.store_coming_soon({}, { locale })
									: m.store_unavailable({}, { locale })}
							</span>
						{/if}
					</div>
				</div>

				<div class="flex min-w-0 flex-col items-end">
					{#if startingPrice}
						<div class="flex flex-wrap items-center justify-end gap-1.5">
							<span class="text-[11px] font-medium text-foreground/55">
								{m.store_starts_from({}, { locale })}
							</span>
							{#if activeBadgeLabel}
								<Badge
									variant="success"
									dir="auto"
									class={isDealsView
										? "px-1.5 py-[0.1875rem] text-[10.5px] font-semibold tabular-nums lining-nums"
										: "px-1.5 py-[0.1875rem] font-mono tabular-nums lining-nums"}
								>
									{activeBadgeLabel}
								</Badge>
							{/if}
						</div>
						<div class="tabular-nums lining-nums mt-0.5 flex flex-wrap items-baseline justify-end gap-1.5">
							<span
								dir="ltr"
								class="text-[15.5px] font-semibold tracking-[-0.02em] text-foreground"
							>
								<bdi>{startingPrice}</bdi>
							</span>
							{#if startingCompareAt}
								<span dir="ltr" class="text-[11.5px] text-foreground/42 line-through">
									<bdi>{startingCompareAt}</bdi>
								</span>
							{/if}
						</div>
					{:else if appOutOfStock}
						<Badge variant="outline" class="border-primary/25 bg-primary/[0.08] px-[0.4375rem] py-[0.1875rem] text-[11.5px] font-medium leading-[1.15] text-primary dark:border-primary/35 dark:bg-primary/15">
							{m.store_stock_out({}, { locale })}
						</Badge>
					{:else}
						<Badge variant="outline" class="border-primary/25 bg-primary/[0.08] px-[0.4375rem] py-[0.1875rem] text-[11.5px] font-medium leading-[1.15] text-primary dark:border-primary/35 dark:bg-primary/15">
							{m.store_coming_soon({}, { locale })}
						</Badge>
					{/if}
				</div>
			</div>

			<!-- Row 2: Full readable description -->
			<p class="text-[13px] leading-[1.55] text-foreground/68">
				{appDescription}
			</p>

			<!-- Row 3: Full-width wrapping Category, API range & Warranty (only if warranted) + Arrow -->
			<div class="flex items-center justify-between gap-2 pt-0.5">
				<div class="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-foreground/62">
					<span class="inline-flex items-center gap-1.5">
						<span class="inline-flex shrink-0 text-foreground/52">
							<AtlasGlyph categoryId={app.categoryId} size={13} />
						</span>
						<span>
							{metrics.isApiCategory
								? m.catalog_api_credits_tag({}, { locale })
								: categoryName}
						</span>
					</span>
					{#if creditRangeLabel}
						<span class="text-foreground/22" aria-hidden="true">·</span>
						<span dir="ltr" class="tabular-nums lining-nums font-mono text-[11.5px] font-medium text-foreground/72">
							{creditRangeLabel}
						</span>
					{/if}
					{#if warrantyLabel}
						<span class="text-foreground/22" aria-hidden="true">·</span>
						<span class="inline-flex items-center gap-1 font-medium text-primary">
							<BadgeCheck class="size-3.5 shrink-0" aria-hidden="true" />
							<span>{warrantyLabel}</span>
						</span>
					{/if}
				</div>

				<span
					class="atlas-launch-cue grid size-7 shrink-0 place-items-center rounded-full"
					aria-hidden="true"
				>
					<ArrowRight class="atlas-launch-arrow size-4 rtl:rotate-180" />
				</span>
			</div>
		</div>

		{#if featured}
			<!-- LEAD SPECIMEN COMPOSITION (Desktop sm+) -->
			<div class="relative z-[1] hidden min-w-0 flex-1 flex-col items-stretch gap-4 sm:flex">
				<!-- Identity Header Row -->
				<div class="flex min-w-0 flex-1 items-center gap-3.5 sm:w-full sm:flex-none sm:items-start sm:justify-between sm:gap-4">
					<div class="flex min-w-0 items-center gap-3.5 sm:gap-4">
						<div class="atlas-logo shrink-0">
							<AppLogo
								{app}
								{locale}
								size={46}
								framed={false}
								decorative
							/>
						</div>

						<div class="min-w-0 flex-1">
							<!-- Desktop Realm Coordinate above title (Pure icon + text, zero colored box) -->
							<div class="mb-1 hidden items-center gap-2 sm:flex">
								<span class="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-foreground/62 transition-colors duration-200 group-hover/cell:text-foreground">
									<span class="inline-flex shrink-0 text-foreground/52 transition-colors duration-200 group-hover/cell:text-foreground">
										<AtlasGlyph categoryId={app.categoryId} size={14} />
									</span>
									<span>
										{metrics.isApiCategory
											? m.catalog_api_credits_tag({}, { locale })
											: categoryName}
									</span>
								</span>
								{#if isNonActive}
									<span class="text-foreground/22" aria-hidden="true">·</span>
									<span class="text-[12px] font-medium text-foreground/55">
										{app.status === "coming-soon"
											? m.store_coming_soon({}, { locale })
											: m.store_unavailable({}, { locale })}
									</span>
								{/if}
							</div>

							<div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
								<h2
									class="atlas-title text-start text-[16.5px] font-semibold leading-snug tracking-[-0.02em] text-foreground rtl:tracking-normal sm:text-[1.45rem] sm:leading-tight"
								>
									<bdi dir="auto">{appName}</bdi>
								</h2>
								{#if creditRangeLabel}
									<span
										dir="ltr"
										class="tabular-nums lining-nums hidden font-mono text-[12px] font-medium text-foreground/62 sm:inline-flex"
									>
										{creditRangeLabel}
									</span>
								{/if}
							</div>

							<!-- Mobile compact description & meta -->
							<p class="mt-0.5 text-[13px] leading-snug text-foreground/68 sm:hidden">
								{appDescription}
							</p>
							<div class="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[12px] text-foreground/60 sm:hidden">
								<span class="inline-flex shrink-0 text-foreground/52">
									<AtlasGlyph categoryId={app.categoryId} size={12} />
								</span>
								<span>
									{metrics.isApiCategory
										? (creditRangeLabel ?? m.catalog_api_credits_tag({}, { locale }))
										: categoryName}
								</span>
								{#if warrantyLabel}
									<span class="text-foreground/22" aria-hidden="true">·</span>
									<span class="font-medium text-foreground/72">
										{warrantyLabel}
									</span>
								{/if}
							</div>
						</div>
					</div>
				</div>

				<!-- Desktop Editorial Description & Plan Architecture Tokens -->
				<div class="hidden flex-col gap-3 sm:flex">
					<p class="max-w-[52ch] text-[14.5px] leading-[1.65] text-foreground/70">
						{appDescription}
					</p>

					{#if variantPreview.length > 0}
						<div class="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] font-medium text-foreground/58">
							{#each variantPreview as tier, index (tier)}
								{#if index > 0}
									<span class="text-foreground/22" aria-hidden="true">·</span>
								{/if}
								<span dir="auto" class="transition-colors duration-200 group-hover/cell:text-foreground/85">
									{tier}
								</span>
							{/each}
						</div>
					{/if}
				</div>
			</div>
		{:else}
			<!-- STANDARD ATLAS SPECIMEN COMPOSITION (Desktop sm+) -->
			<div class="relative z-[1] hidden min-w-0 flex-1 flex-col items-stretch gap-4 sm:flex">
				<!-- Top Band: Transparent Brand Logo + Realm / API Coordinate -->
				<div class="flex shrink-0 items-center justify-between gap-3 sm:w-full">
					<div class="atlas-logo shrink-0">
						<AppLogo
							{app}
							{locale}
							size={46}
							framed={false}
							decorative
						/>
					</div>

					<div class="hidden min-w-0 items-center gap-1.5 sm:flex">
						{#if isNonActive}
							<span class="text-[12px] font-medium text-foreground/55">
								{app.status === "coming-soon"
									? m.store_coming_soon({}, { locale })
									: m.store_unavailable({}, { locale })}
							</span>
							<span class="text-foreground/22" aria-hidden="true">·</span>
						{/if}
						<span class="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-foreground/60 transition-colors duration-200 group-hover/cell:text-foreground">
							<span class="inline-flex shrink-0 text-foreground/50 transition-colors duration-200 group-hover/cell:text-foreground">
								<AtlasGlyph categoryId={app.categoryId} size={14} />
							</span>
							<span>
								{metrics.isApiCategory
									? m.catalog_api_credits_tag({}, { locale })
									: categoryName}
							</span>
						</span>
					</div>
				</div>

				<!-- Editorial Body: Title + Description + Consolidated Tiers -->
				<div class="min-w-0 flex-1">
					<div class="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
						<h2
							class="atlas-title text-start text-[16px] font-semibold leading-snug tracking-[-0.02em] text-foreground rtl:tracking-normal sm:text-[1.2rem] sm:leading-snug"
						>
							<bdi dir="auto">{appName}</bdi>
						</h2>
						{#if creditRangeLabel}
							<span
								dir="ltr"
								class="tabular-nums lining-nums hidden font-mono text-[11.5px] font-medium text-foreground/58 sm:inline-flex"
							>
								{creditRangeLabel}
							</span>
						{/if}
					</div>

					<p class="mt-1 text-[13px] leading-[1.6] text-foreground/68 sm:mt-1.5 sm:text-[13.75px]">
						{appDescription}
					</p>

					<!-- Desktop Structured Plan / Duration Tokens (Pure open typography, zero boxes) -->
					{#if variantPreview.length > 0}
						<div class="mt-3 hidden flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] font-medium text-foreground/56 sm:flex">
							{#each variantPreview as tier, index (tier)}
								{#if index > 0}
									<span class="text-foreground/22" aria-hidden="true">·</span>
								{/if}
								<span dir="auto" class="transition-colors duration-200 group-hover/cell:text-foreground/85">
									{tier}
								</span>
							{/each}
						</div>
					{/if}

					<!-- Mobile Compact Meta -->
					<div class="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[12px] text-foreground/60 sm:hidden">
						<span class="inline-flex shrink-0 text-foreground/50">
							<AtlasGlyph categoryId={app.categoryId} size={12} />
						</span>
						<span>
							{metrics.isApiCategory
								? (creditRangeLabel ?? m.catalog_api_credits_tag({}, { locale }))
								: categoryName}
						</span>
						{#if warrantyLabel}
							<span class="text-foreground/22" aria-hidden="true">·</span>
							<span class="font-medium text-foreground/72">
								{warrantyLabel}
							</span>
						{/if}
					</div>
				</div>
			</div>
		{/if}

		<!-- Commercial Footer Baseline (Desktop sm+ — Mobile has its own clean stacked card above) -->
		<div
			class="relative z-[1] hidden shrink-0 flex-row flex-wrap items-end justify-between gap-x-2 gap-y-2 sm:mt-5 sm:flex sm:w-full sm:border-t sm:border-border/50 sm:pt-4"
		>
			<div class="flex min-w-0 flex-col items-end sm:items-start">
				{#if startingPrice}
					<div class="flex flex-wrap items-center gap-2">
						<span class="text-[11.5px] font-medium text-foreground/58">
							{m.store_starts_from({}, { locale })}
						</span>
						{#if activeBadgeLabel}
							<Badge
								variant="success"
								dir="auto"
								class={isDealsView
									? "px-1.5 py-[0.1875rem] text-[10.5px] font-semibold tabular-nums lining-nums"
									: "px-1.5 py-[0.1875rem] font-mono text-[10.5px] tabular-nums lining-nums"}
							>
								{activeBadgeLabel}
							</Badge>
						{/if}
						{#if !isPreviewMode && dataOrigin === "reference"}
							<span class="hidden font-mono text-[11px] font-medium text-foreground/55 sm:inline">
								· {originBadgeText}
							</span>
						{/if}
					</div>
					<div class="tabular-nums lining-nums mt-0.5 flex flex-wrap items-baseline gap-1.5">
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
						{#if startingCompareAt}
							<span dir="ltr" class="text-[12px] text-foreground/42 line-through">
								<bdi>{startingCompareAt}</bdi>
							</span>
						{/if}
					</div>
				{:else if appOutOfStock}
					<Badge variant="outline" class="border-primary/25 bg-primary/[0.08] px-[0.4375rem] py-[0.1875rem] text-[11.5px] font-medium leading-[1.15] text-primary dark:border-primary/35 dark:bg-primary/15">
						{m.store_stock_out({}, { locale })}
					</Badge>
				{:else}
					<Badge variant="outline" class="border-primary/25 bg-primary/[0.08] px-[0.4375rem] py-[0.1875rem] text-[11.5px] font-medium leading-[1.15] text-primary dark:border-primary/35 dark:bg-primary/15">
						{m.store_coming_soon({}, { locale })}
					</Badge>
				{/if}
			</div>

			<div class="flex shrink-0 items-center gap-2">
				{#if warrantyLabel}
					<span
						class="hidden items-center gap-1 text-[12px] font-medium text-primary xl:inline-flex"
					>
						<BadgeCheck class="size-3.5 shrink-0" aria-hidden="true" />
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
		background-color: transparent;
		transition:
			background-color 240ms cubic-bezier(0.22, 1, 0.36, 1),
			opacity 240ms ease;
		contain: layout style;
	}

	.atlas-specimen:hover,
	.atlas-specimen:focus-visible {
		background-color: color-mix(in oklch, var(--foreground) 2.5%, transparent);
	}

	/* Transparent Brand Logo with Realm-Tuned Micro-Physics */
	.atlas-logo {
		transition: transform 320ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.atlas-specimen:hover .atlas-logo,
	.atlas-specimen:focus-visible .atlas-logo {
		transform: translateY(-2px) scale(1.07);
	}

	.atlas-specimen[data-realm="music"]:hover .atlas-logo,
	.atlas-specimen[data-realm="music"]:focus-visible .atlas-logo {
		transform: translateY(-2.5px) rotate(-4deg) scale(1.08);
	}

	.atlas-specimen[data-realm="design"]:hover .atlas-logo,
	.atlas-specimen[data-realm="design"]:focus-visible .atlas-logo {
		transform: translateY(-2px) rotate(4deg) scale(1.08);
	}

	.atlas-specimen[data-realm="api"]:hover .atlas-logo,
	.atlas-specimen[data-realm="api"]:focus-visible .atlas-logo {
		transform: translateX(2px) scale(1.07);
	}

	:global([dir="rtl"]) .atlas-specimen[data-realm="api"]:hover .atlas-logo,
	:global([dir="rtl"]) .atlas-specimen[data-realm="api"]:focus-visible .atlas-logo {
		transform: translateX(-2px) scale(1.07);
	}

	.atlas-specimen[data-realm="security"]:hover .atlas-logo,
	.atlas-specimen[data-realm="security"]:focus-visible .atlas-logo {
		transform: scale(1.08);
	}

	/* Architectural Top Drafting Beam (Pure Monochrome Ink) */
	.atlas-beam-top {
		background-color: var(--foreground);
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
		background-color: var(--foreground);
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
		border-top: 1px solid color-mix(in oklch, var(--foreground) 55%, transparent);
		border-inline-end: 1px solid color-mix(in oklch, var(--foreground) 55%, transparent);
		opacity: 0;
		transform: scale(0.55);
		transition:
			opacity 220ms ease,
			transform 280ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.atlas-specimen:hover .atlas-corner-mark,
	.atlas-specimen:focus-visible .atlas-corner-mark {
		opacity: 1;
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

	/* Kinetic Launch Cue (Pure Monochrome) */
	.atlas-launch-cue {
		color: color-mix(in oklch, var(--foreground) 48%, transparent);
		background-color: transparent;
		transition:
			color 240ms ease,
			transform 260ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.atlas-specimen:hover .atlas-launch-cue,
	.atlas-specimen:focus-visible .atlas-launch-cue {
		color: var(--foreground);
	}

	.atlas-launch-arrow {
		transition: transform 260ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.atlas-specimen:hover .atlas-launch-arrow,
	.atlas-specimen:focus-visible .atlas-launch-arrow {
		transform: translateX(3px);
	}

	:global([dir="rtl"]) .atlas-specimen:hover .atlas-launch-arrow,
	:global([dir="rtl"]) .atlas-specimen:focus-visible .atlas-launch-arrow {
		transform: rotate(180deg) translateX(3px);
	}

	@media (prefers-reduced-motion: reduce) {
		.atlas-specimen,
		.atlas-logo,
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
