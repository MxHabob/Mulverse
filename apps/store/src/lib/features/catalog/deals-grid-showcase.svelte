<script lang="ts">
import { page } from "$app/state";
import type { App, Category } from "@mulverse/catalog";
import { getCompareAtSavingsPercent, getText } from "@mulverse/catalog";
import { Badge } from "@mulverse/ui/components/ui/badge";
import { ArrowRight } from "@mulverse/ui/icons";
import { formatStorePrice } from "#lib/catalog-format.js";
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
import { getLocalizedStoreHref, type StoreLocale } from "#lib/i18n.js";
import { pulseMascot } from "#lib/mascot.svelte.js";
import { m } from "#lib/paraglide/messages.js";

type Props = {
  sectionId?: string;
  apps: readonly App[];
  categories: readonly Category[];
  isPreviewMode?: boolean;
  locale: StoreLocale;
  showPortal?: boolean;
  onSelectApp: (app: App, originEl?: HTMLElement | null) => void;
};

let {
  sectionId = "store-deals",
  apps,
  categories,
  isPreviewMode = false,
  locale,
  showPortal = true,
  onSelectApp,
}: Props = $props();

const categoryLookup = $derived(
  new Map(categories.map((category) => [category.id, category])),
);
const activeCurrency = $derived(
  getStoreCurrency(page.data.visitorCurrency as string | undefined),
);
const fxRates = $derived(page.data.fxRates as StoreDisplayFxRates | undefined);
const currencyMatrix = $derived(
  page.data.currencyMatrix as CurrencyPriceMatrix | undefined,
);

function localized(value: Parameters<typeof getText>[0]): string {
  return getText(value, locale);
}

function updateInkOrigin(event: PointerEvent): void {
  const target = event.currentTarget as HTMLElement | null;
  if (!target) return;
  const rect = target.getBoundingClientRect();
  target.style.setProperty("--ink-x", `${event.clientX - rect.left}px`);
  target.style.setProperty("--ink-y", `${event.clientY - rect.top}px`);
}
</script>

<section
	id={sectionId}
	class="mx-auto w-full scroll-mt-[calc(var(--store-header-height)+1rem)] py-12 [max-width:min(92rem,calc(100%_-_2_*_var(--layout-margin)))] sm:py-16"
	aria-labelledby={`${sectionId}-heading`}
>
	<!-- Editorial Header aligned with Catalog identity -->
	<div class="mb-7 flex flex-col gap-4 border-t border-border/50 pt-7 sm:mb-9 sm:flex-row sm:items-end sm:justify-between">
		<div class="space-y-1.5">
			<div class="flex flex-wrap items-center gap-2.5">
				<h2
					id={`${sectionId}-heading`}
					class="text-[clamp(2rem,4.5vw,3.4rem)] font-bold leading-[1.06] tracking-[-0.03em] text-foreground rtl:tracking-normal"
				>
					{m.store_deals_section_heading({}, { locale })}
				</h2>
				<span
					class="tabular-nums inline-flex items-center rounded-md border border-primary/25 bg-primary/[0.08] px-2 py-0.5 text-[12px] font-semibold text-primary dark:border-primary/35 dark:bg-primary/15"
				>
					{apps.length}
				</span>
			</div>

			<p class="text-[13.5px] leading-relaxed text-foreground/62 sm:text-[15px]">
				{m.store_deals_category_description({}, { locale })}
			</p>

			<p class="inline-flex items-center gap-1.5 pt-0.5 text-[12.5px] font-medium text-primary">
				<span aria-hidden="true">◆</span>
				<span>{m.store_deals_highlight({}, { locale })}</span>
			</p>
		</div>

		<a
			href={getLocalizedStoreHref("/catalog?category=deals", locale)}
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

	<!-- Compact Architectural Square Deal Tiles (Catalog Grid Aesthetics, Mobile-First 2-col -> Desktop 5-col) -->
	<div
		class="deals-atlas-grid grid grid-cols-2 border-s border-t border-border/50 max-[359px]:grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
	>
		{#each apps as app (app.id)}
			{@const category = categoryLookup.get(app.categoryId)}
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
			{@const supplierDeal = getAppSupplierDealSummary(app, locale, isPreviewMode)?.label}
			{@const discountPct = displayStarting ? getCompareAtSavingsPercent(displayStarting) : 0}
			{@const dealBadge = supplierDeal ?? (discountPct > 0 ? `-${discountPct}%` : null)}
			{@const outOfStock = isAppOutOfStock(app)}
			<button
				type="button"
				onclick={(event) => onSelectApp(app, event.currentTarget)}
				aria-label={`${m.store_open_details({}, { locale })} ${localized(app.name)}`}
				class="deal-tile group/tile relative flex min-h-[10.5rem] w-full cursor-pointer flex-col justify-between gap-3 border-e border-b border-border/50 p-3.5 text-start outline-none transition-[background-color] duration-200 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring sm:min-h-[11.5rem] sm:p-4.5"
			>
				<!-- Top Architectural Drafting Beam -->
				<span
					class="deal-tile-beam pointer-events-none absolute inset-x-0 top-0 z-[2] h-[1.5px]"
					aria-hidden="true"
				></span>

				<!-- Corner Reticle Bracket -->
				<span
					class="deal-tile-corner pointer-events-none absolute end-2.5 top-2.5 hidden size-2 sm:block"
					aria-hidden="true"
				></span>

				<!-- Top Row: Brand Logo + Primary Blue Deal Pill -->
				<div class="relative z-[1] flex items-start justify-between gap-2">
					<div class="deal-tile-logo shrink-0">
						<AppLogo {app} {locale} size={36} framed={false} decorative />
					</div>
					{#if dealBadge}
						<Badge
							variant="outline"
							dir="auto"
							class="max-w-[68%] truncate border-primary/25 bg-primary/[0.09] px-1.5 py-[0.1875rem] text-[10px] font-semibold leading-tight text-primary tabular-nums lining-nums dark:border-primary/35 dark:bg-primary/15 sm:text-[10.5px]"
						>
							{dealBadge}
						</Badge>
					{/if}
				</div>

				<!-- Middle: App Name & Realm Indicator -->
				<div class="relative z-[1] min-w-0 space-y-1 text-start">
					<h3
						class="deal-tile-title truncate text-[14px] font-semibold leading-snug tracking-[-0.015em] text-foreground rtl:tracking-normal sm:text-[15px]"
					>
						<bdi dir="auto">{localized(app.name)}</bdi>
					</h3>
					{#if category}
						<div class="flex items-center gap-1 text-[11px] text-foreground/52 sm:text-[11.5px]">
							<span class="inline-flex shrink-0 text-foreground/48">
								<AtlasGlyph categoryId={app.categoryId} size={11} />
							</span>
							<span class="truncate">{localized(category.name)}</span>
						</div>
					{/if}
				</div>

				<!-- Footer: Price & Action Arrow -->
				<div class="relative z-[1] flex items-end justify-between gap-2 border-t border-border/35 pt-2.5">
					<div class="min-w-0">
						{#if price}
							<span class="block text-[10px] font-medium text-foreground/50">
								{m.store_starts_from({}, { locale })}
							</span>
							<div class="tabular-nums lining-nums flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
								<span dir="ltr" class="text-[14px] font-bold tracking-[-0.02em] text-foreground sm:text-[15.5px]">
									<bdi>{price}</bdi>
								</span>
								{#if compareAtPrice}
									<span dir="ltr" class="text-[11px] text-foreground/42 line-through">
										<bdi>{compareAtPrice}</bdi>
									</span>
								{/if}
							</div>
						{:else if outOfStock}
							<Badge
								variant="outline"
								class="border-primary/25 bg-primary/[0.08] px-1.5 py-[0.125rem] text-[10.5px] font-medium text-primary dark:border-primary/35 dark:bg-primary/15"
							>
								{m.store_stock_out({}, { locale })}
							</Badge>
						{:else}
							<Badge
								variant="outline"
								class="border-primary/25 bg-primary/[0.08] px-1.5 py-[0.125rem] text-[10.5px] font-medium text-primary dark:border-primary/35 dark:bg-primary/15"
							>
								{m.store_coming_soon({}, { locale })}
							</Badge>
						{/if}
					</div>

					<span
						class="deal-tile-arrow grid size-6 shrink-0 place-items-center text-foreground/45 transition-[color,transform] duration-200 group-hover/tile:translate-x-0.5 group-hover/tile:text-foreground rtl:group-hover/tile:-translate-x-0.5"
						aria-hidden="true"
					>
						<ArrowRight class="size-3.5 rtl:rotate-180" />
					</span>
				</div>
			</button>
		{/each}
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
	.deal-tile {
		background-color: transparent;
		contain: layout style;
	}

	.deal-tile:hover,
	.deal-tile:focus-visible {
		background-color: color-mix(in oklch, var(--foreground) 2.5%, transparent);
	}

	.deal-tile-logo {
		transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.deal-tile:hover .deal-tile-logo,
	.deal-tile:focus-visible .deal-tile-logo {
		transform: translateY(-2px) scale(1.07);
	}

	.deal-tile-beam {
		background-color: var(--foreground);
		transform-origin: left center;
		transform: scaleX(0);
		transition: transform 320ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	:global([dir="rtl"]) .deal-tile-beam {
		transform-origin: right center;
	}

	.deal-tile:hover .deal-tile-beam,
	.deal-tile:focus-visible .deal-tile-beam {
		transform: scaleX(1);
	}

	.deal-tile-corner {
		border-top: 1px solid color-mix(in oklch, var(--foreground) 55%, transparent);
		border-inline-end: 1px solid color-mix(in oklch, var(--foreground) 55%, transparent);
		opacity: 0;
		transform: scale(0.55);
		transition:
			opacity 200ms ease,
			transform 260ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.deal-tile:hover .deal-tile-corner,
	.deal-tile:focus-visible .deal-tile-corner {
		opacity: 1;
		transform: scale(1);
	}

	@media (prefers-reduced-motion: reduce) {
		.deal-tile,
		.deal-tile-logo,
		.deal-tile-beam,
		.deal-tile-corner,
		.deal-tile-arrow {
			transition: none !important;
			transform: none !important;
		}
	}
</style>
