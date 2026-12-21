<script lang="ts">
import { page } from "$app/state";
import { getText } from "@mulverse/catalog";
import type { App, Category } from "@mulverse/catalog";
import { Badge } from "@mulverse/ui/components/ui/badge";
import { ArrowRight } from "@mulverse/ui/icons";
import {
  formatStoreDuration,
  formatStorePrice,
} from "#lib/catalog-format.js";
import {
  getBestSupplierDealOffer,
  type SupplierDealOfferMatch,
} from "#lib/catalog-helpers.js";
import AppLogo from "#lib/components/app-logo.svelte";
import {
  type CurrencyPriceMatrix,
  getStoreCurrency,
  type StoreDisplayFxRates,
  withOfferDisplayCurrency,
} from "#lib/currency.svelte.js";
import AtlasGlyph from "#lib/features/catalog/atlas-glyph.svelte";
import { getLocalizedStoreHref, type StoreLocale } from "#lib/i18n.js";
import { pulseMascot } from "#lib/mascot.svelte.js";
import { m } from "#lib/paraglide/messages.js";

type Props = {
  apps: readonly App[];
  categories: readonly Category[];
  locale: StoreLocale;
  isPreviewMode?: boolean;
  showPortal?: boolean;
  onSelectApp: (
    app: App,
    originEl?: HTMLElement | null,
    preferredOfferId?: string,
  ) => void;
  sectionId?: string;
};

type DealEntry = {
  app: App;
  category: Category | undefined;
  deal: SupplierDealOfferMatch;
};

const MOBILE_INITIAL_DEALS_LIMIT = 8;

let {
  apps,
  categories,
  locale,
  isPreviewMode = false,
  showPortal = false,
  onSelectApp,
  sectionId = "store-deals",
}: Props = $props();

let mobileExpanded = $state(false);

const allDealsHref = $derived(
  getLocalizedStoreHref("/catalog?category=deals", locale),
);
const activeCurrency = $derived(
  getStoreCurrency(page.data.visitorCurrency as string | undefined),
);
const fxRates = $derived(page.data.fxRates as StoreDisplayFxRates | undefined);
const currencyMatrix = $derived(
  page.data.currencyMatrix as CurrencyPriceMatrix | undefined,
);

const dealEntries = $derived.by((): DealEntry[] => {
  const entries: DealEntry[] = [];
  for (const app of apps) {
    const deal = getBestSupplierDealOffer(app, locale, isPreviewMode);
    if (!deal) continue;
    const category = categories.find((entry) => entry.id === app.categoryId);
    entries.push({ app, category, deal });
  }
  return entries;
});

const shouldClampMobile = $derived(
  !mobileExpanded && dealEntries.length > MOBILE_INITIAL_DEALS_LIMIT,
);

function updateInkOrigin(event: PointerEvent): void {
  const target = event.currentTarget;
  if (!(target instanceof HTMLElement)) return;
  const bounds = target.getBoundingClientRect();
  target.style.setProperty("--ink-x", `${event.clientX - bounds.left}px`);
  target.style.setProperty("--ink-y", `${event.clientY - bounds.top}px`);
}

function resolveOfferSubtitle(entry: DealEntry): string {
  const { deal, category } = entry;
  const durationText = formatStoreDuration(deal.offer.duration, locale);
  const categoryName = category ? getText(category.name, locale) : undefined;
  const bulkMin = deal.offer.bulkDiscounts?.[0]?.minQuantity;
  if (durationText && categoryName) {
    return `${categoryName} · ${durationText}`;
  }
  if (durationText) return durationText;
  if (bulkMin && categoryName) {
    return locale === "ar"
      ? `${categoryName} · من ${bulkMin}+`
      : `${categoryName} · ${bulkMin}+`;
  }
  return categoryName ?? getText(deal.offer.name, locale);
}
</script>

{#if dealEntries.length > 0}
<section
	id={sectionId}
	class={`mx-auto w-full scroll-mt-[calc(var(--store-header-height)+1rem)] pt-10 [max-width:min(92rem,calc(100%_-_2_*_var(--layout-margin)))] sm:pt-16 ${
		showPortal ? "pb-14 sm:pb-20" : "pb-6 sm:pb-10"
	}`}
	aria-labelledby={`${sectionId}-heading`}
>
	<!-- Editorial Section Masthead (Matches #store-featured Alignment & Typography) -->
	<div class="mb-7 flex flex-wrap items-end justify-between gap-4 sm:mb-10">
		<div class="space-y-1.5">
			<h2
				id={`${sectionId}-heading`}
				class="text-[clamp(1.7rem,3.2vw,2.5rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-foreground rtl:tracking-normal"
			>
				{m.store_deals_section_heading({}, { locale })}
			</h2>
			<p class="text-[14px] text-foreground/65 sm:text-[15px]">
				{m.store_deals_category_description({}, { locale })}
			</p>
			<p class="inline-flex items-center gap-2 pt-0.5 text-[12px] font-semibold text-primary">
				<span class="size-1.5 rotate-45 bg-primary" aria-hidden="true"></span>
				<span>{m.store_deals_highlight({}, { locale })}</span>
			</p>
		</div>

		<a
			href={allDealsHref}
			onclick={() => pulseMascot(320)}
			class="group inline-flex shrink-0 items-center gap-2 text-[13.5px] font-medium text-foreground/78 no-underline transition-colors hover:text-foreground sm:text-[14.5px]"
		>
			<span class="underline decoration-foreground/25 underline-offset-4 transition-colors group-hover:decoration-foreground/70">
				{m.store_deals_explore_all({}, { locale })}
			</span>
			<ArrowRight
				class="size-4 transition-transform duration-200 group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
				aria-hidden="true"
			/>
		</a>
	</div>

	<!-- Architectural Hairline Deals Grid (Matches Catalog Atlas Specimen Surfaces & Hover Physics) -->
	<div
		class="deals-atlas-grid grid grid-cols-2 max-[359px]:grid-cols-1 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 border-t border-s border-border/50"
		data-mobile-clamped={shouldClampMobile ? "true" : undefined}
	>
		{#each dealEntries as entry (entry.app.id)}
			{@const app = entry.app}
			{@const appName = getText(app.name, locale)}
			{@const subtitleText = resolveOfferSubtitle(entry)}
			{@const currencyDealOffer = withOfferDisplayCurrency({
				appId: app.id,
				offer: entry.deal.offer,
				targetCurrency: activeCurrency,
				matrix: currencyMatrix,
				fxRates,
			})}
			{@const hasCompareAt = Boolean(
				currencyDealOffer.compareAtPrice &&
					currencyDealOffer.price &&
					currencyDealOffer.compareAtPrice.amount >
						currencyDealOffer.price.amount,
			)}

			<button
				type="button"
				data-deal-app-slug={app.slug}
				class="deals-atlas-tile group/deal relative flex min-h-[10rem] min-w-0 flex-col justify-between gap-3 border-e border-b border-border/50 p-3.5 text-start focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring sm:min-h-[10.75rem] sm:p-4 cursor-pointer"
				onclick={(event) =>
					onSelectApp(app, event.currentTarget, entry.deal.offer.id)}
			>
				<!-- Identical Catalog Top Drafting Beam + Corner Registration Bracket -->
				<span
					class="deals-beam-top pointer-events-none absolute inset-x-0 top-0 h-[1.5px]"
					aria-hidden="true"
				></span>
				<span
					class="deals-corner-mark pointer-events-none absolute end-2.5 top-2.5 size-2"
					aria-hidden="true"
				></span>

				<!-- Top: Transparent Brand Logo, Brand Title & Full Wrapping Category/Duration Meta -->
				<div class="relative z-[1] space-y-2">
					<div class="deals-logo w-fit shrink-0">
						<AppLogo {app} {locale} size={36} framed={false} decorative />
					</div>

					<div class="space-y-1">
						<h3
							class="deals-title text-start text-[15px] font-semibold leading-snug tracking-[-0.015em] text-foreground break-words rtl:tracking-normal sm:text-[1rem]"
						>
							<bdi dir="auto">{appName}</bdi>
						</h3>

						<div class="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] font-medium leading-snug text-foreground/58 transition-colors duration-200 group-hover/deal:text-foreground sm:text-[11.5px]">
							{#if entry.category}
								<span class="inline-flex shrink-0 text-foreground/48 transition-colors duration-200 group-hover/deal:text-foreground">
									<AtlasGlyph categoryId={entry.category.id} size={12} />
								</span>
							{/if}
							<span>{subtitleText}</span>
						</div>
					</div>
				</div>

				<!-- Footer Baseline: Unified Translucent Blue Deal Pill above Price + Monochrome Arrow -->
				<div
					class="relative z-[1] flex items-end justify-between gap-2 border-t border-border/50 pt-3"
				>
					<div class="flex min-w-0 flex-col items-start gap-1">
						<Badge
							variant="success"
							dir="auto"
							class="px-1.5 py-[0.1875rem] text-[10.5px] font-semibold tabular-nums lining-nums"
						>
							{entry.deal.label}
						</Badge>

						<div class="tabular-nums lining-nums flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 whitespace-nowrap">
							{#if currencyDealOffer.price}
								<span
									dir="ltr"
									class="text-[15.5px] font-semibold leading-none tracking-[-0.02em] text-foreground sm:text-[16px]"
								>
									<bdi>{formatStorePrice(currencyDealOffer.price, locale)}</bdi>
								</span>
							{/if}
							{#if hasCompareAt && currencyDealOffer.compareAtPrice}
								<span
									dir="ltr"
									class="text-[11px] font-medium leading-none text-foreground/42 line-through sm:text-[11.5px]"
								>
									<bdi>{formatStorePrice(currencyDealOffer.compareAtPrice, locale)}</bdi>
								</span>
							{/if}
						</div>
					</div>

					<span
						class="deals-launch-cue grid size-7 shrink-0 place-items-center rounded-full"
						aria-hidden="true"
					>
						<ArrowRight class="deals-launch-arrow size-4 rtl:rotate-180" />
					</span>
				</div>
			</button>
		{/each}
	</div>

	<!-- Mobile Progressive Expand Bar (keeps mobile view clean & fast while preserving all offers in DOM) -->
	{#if dealEntries.length > MOBILE_INITIAL_DEALS_LIMIT}
		<button
			type="button"
			class="flex w-full items-center justify-center gap-2 border-x border-b border-border/50 py-2.5 text-[12.5px] font-medium text-foreground/78 transition-colors hover:bg-[color-mix(in_oklch,var(--foreground)_2.5%,transparent)] hover:text-foreground sm:hidden cursor-pointer"
			aria-expanded={mobileExpanded}
			onclick={() => {
				mobileExpanded = !mobileExpanded;
			}}
		>
			<span>
				{#if mobileExpanded}
					{locale === "ar" ? "عرض أقل" : "Show fewer offers"}
				{:else}
					{locale === "ar"
						? "عرض كل العروض الخاصة"
						: "View all special offers"}
				{/if}
			</span>
		</button>
	{/if}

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

			<!-- Direct Open Realm Doors into /catalog?category=... -->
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
						<span>{getText(category.name, locale)}</span>
					</a>
				{/each}
			</div>
		</div>
	{/if}
</section>
{/if}

<style>
	.deals-atlas-tile {
		background-color: transparent;
		transition:
			background-color 240ms cubic-bezier(0.22, 1, 0.36, 1),
			opacity 240ms ease;
		contain: layout style;
	}

	.deals-atlas-tile:hover,
	.deals-atlas-tile:focus-visible {
		background-color: color-mix(in oklch, var(--foreground) 2.5%, transparent);
	}

	.deals-logo {
		transition: transform 320ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.deals-atlas-tile:hover .deals-logo,
	.deals-atlas-tile:focus-visible .deals-logo {
		transform: translateY(-2px) scale(1.07);
	}

	.deals-beam-top {
		background-color: var(--foreground);
		transform-origin: left center;
		transform: scaleX(0);
		transition: transform 340ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	:global([dir="rtl"]) .deals-beam-top {
		transform-origin: right center;
	}

	.deals-atlas-tile:hover .deals-beam-top,
	.deals-atlas-tile:focus-visible .deals-beam-top {
		transform: scaleX(1);
	}

	.deals-corner-mark {
		border-top: 1px solid color-mix(in oklch, var(--foreground) 55%, transparent);
		border-inline-end: 1px solid color-mix(in oklch, var(--foreground) 55%, transparent);
		opacity: 0;
		transform: scale(0.55);
		transition:
			opacity 220ms ease,
			transform 280ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.deals-atlas-tile:hover .deals-corner-mark,
	.deals-atlas-tile:focus-visible .deals-corner-mark {
		opacity: 1;
		transform: scale(1);
	}

	.deals-title {
		transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.deals-atlas-tile:hover .deals-title,
	.deals-atlas-tile:focus-visible .deals-title {
		transform: translateX(3px);
	}

	:global([dir="rtl"]) .deals-atlas-tile:hover .deals-title,
	:global([dir="rtl"]) .deals-atlas-tile:focus-visible .deals-title {
		transform: translateX(-3px);
	}

	.deals-launch-cue {
		color: color-mix(in oklch, var(--foreground) 48%, transparent);
		background-color: transparent;
		transition:
			color 240ms ease,
			transform 260ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.deals-atlas-tile:hover .deals-launch-cue,
	.deals-atlas-tile:focus-visible .deals-launch-cue {
		color: var(--foreground);
	}

	:global(.deals-launch-arrow) {
		transition: transform 260ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.deals-atlas-tile:hover :global(.deals-launch-arrow),
	.deals-atlas-tile:focus-visible :global(.deals-launch-arrow) {
		transform: translateX(3px);
	}

	:global([dir="rtl"]) .deals-atlas-tile:hover :global(.deals-launch-arrow),
	:global([dir="rtl"]) .deals-atlas-tile:focus-visible :global(.deals-launch-arrow) {
		transform: rotate(180deg) translateX(3px);
	}

	@media (max-width: 639px) {
		.deals-atlas-grid[data-mobile-clamped="true"]
			> .deals-atlas-tile:nth-child(n + 9) {
			display: none;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.deals-atlas-tile,
		.deals-logo,
		.deals-beam-top,
		.deals-corner-mark,
		.deals-title,
		.deals-launch-cue,
		:global(.deals-launch-arrow) {
			transition: none !important;
			transform: none !important;
		}
	}
</style>
