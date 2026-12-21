<script lang="ts">
import { page } from "$app/state";
import { getText } from "@mulverse/catalog";
import type { App, Category } from "@mulverse/catalog";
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

let activeFilter = $state<string>("all");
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

const hasDirectDiscount = $derived(
  dealEntries.some((entry) => entry.deal.dealKind === "supplier_discount"),
);
const hasBulkDiscount = $derived(
  dealEntries.some((entry) => entry.deal.dealKind === "bulk_discount"),
);

const activeDealCategories = $derived.by(() => {
  const seen = new Set(dealEntries.map((entry) => entry.app.categoryId));
  return categories
    .filter((category) => seen.has(category.id))
    .toSorted((left, right) => left.order - right.order);
});

const resolvedFilter = $derived.by(() => {
  if (activeFilter === "all") return "all";
  if (activeFilter === "direct" && hasDirectDiscount) return "direct";
  if (activeFilter === "bulk" && hasBulkDiscount) return "bulk";
  if (activeDealCategories.some((category) => category.id === activeFilter)) {
    return activeFilter;
  }
  return "all";
});

const filteredEntries = $derived.by(() => {
  if (resolvedFilter === "all") return dealEntries;
  if (resolvedFilter === "direct") {
    return dealEntries.filter(
      (entry) => entry.deal.dealKind === "supplier_discount",
    );
  }
  if (resolvedFilter === "bulk") {
    return dealEntries.filter(
      (entry) => entry.deal.dealKind === "bulk_discount",
    );
  }
  return dealEntries.filter(
    (entry) => entry.app.categoryId === resolvedFilter,
  );
});

const shouldClampMobile = $derived(
  resolvedFilter === "all" &&
    !mobileExpanded &&
    filteredEntries.length > MOBILE_INITIAL_DEALS_LIMIT,
);

function selectFilter(next: string): void {
  activeFilter = next;
  if (next !== "all") {
    mobileExpanded = true;
  }
}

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
    return `${durationText} · ${categoryName}`;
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
<section id={sectionId} class="py-[clamp(2.5rem,5.5vw,4.5rem)]">
	<div
		class="mx-auto w-[min(var(--container-max),calc(100%-var(--container-gutter)*2))]"
	>
		<!-- Editorial Section Header (Clean — No Numeric Count Box) -->
		<div class="mb-5 flex flex-wrap items-end justify-between gap-4 sm:mb-6">
			<div class="space-y-1.5">
				<h2
					id={`${sectionId}-heading`}
					class="text-[clamp(2rem,4.5vw,3.4rem)] font-bold leading-[1.06] tracking-[-0.03em] text-foreground rtl:tracking-normal"
				>
					{m.store_deals_section_heading({}, { locale })}
				</h2>
				<p
					class="max-w-lg text-[13.5px] leading-relaxed text-muted-foreground sm:text-[14px]"
				>
					{m.store_deals_category_description({}, { locale })}
				</p>
				<div
					class="inline-flex items-center gap-2 pt-0.5 text-[11.5px] font-medium tracking-[0.02em] text-primary"
				>
					<span class="size-1.5 rotate-45 bg-primary" aria-hidden="true"></span>
					<span>{m.store_deals_highlight({}, { locale })}</span>
				</div>
			</div>

			<a
				href={allDealsHref}
				class="group inline-flex items-center gap-2 border-b border-border pb-1 text-[13px] font-medium text-muted-foreground transition-colors hover:border-primary hover:text-primary"
			>
				<span>{m.store_deals_explore_all({}, { locale })}</span>
				<ArrowRight
					size={14}
					aria-hidden="true"
					class="transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
				/>
			</a>
		</div>

		<!-- Clean Filter Strip (Horizontally Scrollable on Mobile, Aligned on Desktop) -->
		<div
			class="mb-4 flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar"
			role="tablist"
			aria-label={m.store_deals_section_heading({}, { locale })}
		>
			<button
				type="button"
				role="tab"
				aria-selected={resolvedFilter === "all"}
				class={`shrink-0 rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors cursor-pointer ${
					resolvedFilter === "all"
						? "border-primary bg-primary/[0.08] text-primary dark:bg-primary/15"
						: "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
				}`}
				onclick={() => selectFilter("all")}
			>
				{locale === "ar" ? "الكل" : "All"}
			</button>

			{#if hasDirectDiscount}
				<button
					type="button"
					role="tab"
					aria-selected={resolvedFilter === "direct"}
					class={`shrink-0 rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors cursor-pointer ${
						resolvedFilter === "direct"
							? "border-primary bg-primary/[0.08] text-primary dark:bg-primary/15"
							: "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
					}`}
					onclick={() => selectFilter("direct")}
				>
					{locale === "ar" ? "تخفيضات مباشرة" : "Direct Discounts"}
				</button>
			{/if}

			{#if hasBulkDiscount}
				<button
					type="button"
					role="tab"
					aria-selected={resolvedFilter === "bulk"}
					class={`shrink-0 rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors cursor-pointer ${
						resolvedFilter === "bulk"
							? "border-primary bg-primary/[0.08] text-primary dark:bg-primary/15"
							: "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
					}`}
					onclick={() => selectFilter("bulk")}
				>
					{locale === "ar" ? "خصومات الجملة" : "Bulk Savings"}
				</button>
			{/if}

			{#each activeDealCategories as category (category.id)}
				<button
					type="button"
					role="tab"
					aria-selected={resolvedFilter === category.id}
					class={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors cursor-pointer ${
						resolvedFilter === category.id
							? "border-primary bg-primary/[0.08] text-primary dark:bg-primary/15"
							: "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
					}`}
					onclick={() => selectFilter(category.id)}
				>
					<AtlasGlyph
						categoryId={category.id}
						size={12}
						class="opacity-80"
					/>
					<span>{getText(category.name, locale)}</span>
				</button>
			{/each}
		</div>

		<!-- Architectural Hairline Compact Deals Grid -->
		<div
			class="deals-atlas-grid grid grid-cols-2 max-[359px]:grid-cols-1 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-px border border-border bg-border"
			data-mobile-clamped={shouldClampMobile ? "true" : undefined}
		>
			{#each filteredEntries as entry (entry.app.id)}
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
					class="deals-atlas-tile group relative flex min-h-[8.85rem] min-w-0 flex-col justify-between gap-2.5 bg-card p-3 text-start transition-colors duration-200 hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary sm:min-h-[9.25rem] sm:p-3.5 cursor-pointer"
					onclick={(event) =>
						onSelectApp(app, event.currentTarget, entry.deal.offer.id)}
				>
					<!-- Top: Compact Logo + Cobalt Deal Pill -->
					<div class="flex items-start justify-between gap-2">
						<div class="shrink-0">
							<AppLogo {app} {locale} size={34} />
						</div>

						<span
							class="inline-flex max-w-[calc(100%-2.75rem)] shrink-0 items-center truncate rounded-md border border-primary/25 bg-primary/[0.08] px-1.5 py-0.5 text-[10px] font-semibold tracking-[0.01em] text-primary dark:border-primary/35 dark:bg-primary/15 sm:px-2 sm:text-[10.5px]"
						>
							{entry.deal.label}
						</span>
					</div>

					<!-- Middle: Brand + Concise Offer Context -->
					<div class="min-w-0 space-y-0.5">
						<h3
							class="truncate text-[0.9375rem] font-semibold leading-tight tracking-[-0.015em] text-foreground rtl:tracking-normal sm:text-[1rem]"
						>
							{appName}
						</h3>
						<div
							class="flex min-w-0 items-center gap-1 text-[11px] font-medium text-muted-foreground sm:text-[11.5px]"
						>
							{#if entry.category}
								<AtlasGlyph
									categoryId={entry.category.id}
									size={11}
									class="shrink-0 opacity-75"
								/>
							{/if}
							<span class="truncate">{subtitleText}</span>
						</div>
					</div>

					<!-- Bottom: Deal Offer Price (with Compare-At when present) & Arrow -->
					<div
						class="flex items-end justify-between gap-2 border-t border-border/60 pt-2"
					>
						<div class="flex min-w-0 flex-wrap items-baseline gap-x-1.5 gap-y-0.5 tabular-nums">
							{#if currencyDealOffer.price}
								<span
									class="text-[0.9375rem] font-bold leading-none tracking-[-0.02em] text-foreground sm:text-[1rem]"
								>
									{formatStorePrice(currencyDealOffer.price, locale)}
								</span>
							{/if}
							{#if hasCompareAt && currencyDealOffer.compareAtPrice}
								<span
									class="text-[10.5px] font-medium leading-none text-muted-foreground/80 line-through sm:text-[11px]"
								>
									{formatStorePrice(currencyDealOffer.compareAtPrice, locale)}
								</span>
							{/if}
						</div>

						<ArrowRight
							size={13}
							aria-hidden="true"
							class="shrink-0 text-muted-foreground transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-primary rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
						/>
					</div>
				</button>
			{/each}
		</div>

		<!-- Mobile Progressive Expand Bar (keeps desktop grid dense & mobile scroll crisp) -->
		{#if resolvedFilter === "all" && filteredEntries.length > MOBILE_INITIAL_DEALS_LIMIT}
			<button
				type="button"
				class="mt-px flex w-full items-center justify-center gap-2 border border-border bg-card py-2.5 text-[12.5px] font-semibold text-foreground transition-colors hover:bg-muted/40 hover:text-primary sm:hidden cursor-pointer"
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
	</div>
</section>
{/if}

<style>
	.deals-atlas-tile::before {
		content: "";
		position: absolute;
		inset-block-start: 0;
		inset-inline: 0;
		height: 2px;
		background: var(--color-primary);
		transform: scaleX(0);
		transform-origin: center;
		transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.deals-atlas-tile:hover::before,
	.deals-atlas-tile:focus-visible::before {
		transform: scaleX(1);
	}

	@media (max-width: 639px) {
		.deals-atlas-grid[data-mobile-clamped="true"]
			> .deals-atlas-tile:nth-child(n + 9) {
			display: none;
		}
	}

	.no-scrollbar {
		scrollbar-width: none;
	}
	.no-scrollbar::-webkit-scrollbar {
		display: none;
	}
</style>
