<script lang="ts">
import { page } from "$app/state";
import type { App, Subscription } from "@mulverse/catalog";
import {
  getCompareAtSavingsPercent,
  getText,
  isOfferInStock,
  isOfferOrderable,
} from "@mulverse/catalog";
import { Badge } from "@mulverse/ui/components/ui/badge";
import { BadgeCheck, Check, CircleAlert } from "@mulverse/ui/icons";
import type { Snippet } from "svelte";
import { tick } from "svelte";
import { cubicOut } from "svelte/easing";
import { fly } from "svelte/transition";
import {
  formatStoreCreditAmount,
  formatStoreDuration,
  formatStoreOfferBadge,
  formatStorePrice,
  formatStoreStock,
  formatStoreWarranty,
  resolveOfferDataOrigin,
} from "#lib/catalog-format.js";
import {
  extractOfferApiMeta,
  getOffersForGroup,
  partitionAppOffers,
  shouldUseComparisonColumns,
} from "#lib/catalog-helpers.js";
import {
  type CurrencyPriceMatrix,
  getStoreCurrency,
  type StoreDisplayFxRates,
  withOfferDisplayCurrency,
} from "#lib/currency.svelte.js";
import OfferCard from "#lib/features/catalog/offer-card.svelte";
import { getStoreDirection, type StoreLocale } from "#lib/i18n.js";
import { m } from "#lib/paraglide/messages.js";

type Props = {
  app: App;
  selectedOfferId: string | undefined;
  selectedGroupId?: string;
  showOutOfStockSection?: boolean;
  activeQuantity?: number;
  isPreviewMode?: boolean;
  locale: StoreLocale;
  reducedMotion?: boolean;
  active?: boolean;
  showStickyHeader?: boolean;
  headerClearanceEnd?: boolean;
  scrollableClass?: string;
  autoSelectOnGroupChange?: boolean;
  showSelectedApiStrip?: boolean;
  headingId?: string;
  onSelectOffer: (offerId: string, quantity?: number) => void;
  mobileHeaderMeta?: Snippet<[boolean]>;
  mobileInlineDetails?: Snippet;
  mobileFooterNotice?: Snippet;
};

let {
  app,
  selectedOfferId,
  selectedGroupId = $bindable("all"),
  showOutOfStockSection = $bindable(false),
  activeQuantity = 1,
  isPreviewMode = false,
  locale,
  reducedMotion = false,
  active = true,
  showStickyHeader = true,
  headerClearanceEnd = false,
  scrollableClass = "scrollbar-none min-h-0 flex-1 overflow-y-auto overscroll-y-contain",
  autoSelectOnGroupChange = true,
  showSelectedApiStrip = true,
  headingId = "store-offers-heading",
  onSelectOffer,
  mobileHeaderMeta,
  mobileInlineDetails,
  mobileFooterNotice,
}: Props = $props();

let tabsWrapperEl = $state<HTMLDivElement | null>(null);
let tabIndicatorStyle = $state("");
let tabIndicatorReady = $state(false);

const partition = $derived(partitionAppOffers(app));
const visibleOffers = $derived(getOffersForGroup(partition, selectedGroupId));
const useComparisonColumns = $derived(
  shouldUseComparisonColumns(partition, visibleOffers),
);
const selectedOffer = $derived(
  partition.orderedOffers.find((offer) => offer.id === selectedOfferId),
);
const activeGroupMeta = $derived(
  selectedGroupId !== "all"
    ? partition.offerGroups.find((group) => group.id === selectedGroupId)
    : undefined,
);

const activeCurrency = $derived(
  getStoreCurrency(page.data.visitorCurrency as string | undefined),
);
const fxRates = $derived(page.data.fxRates as StoreDisplayFxRates | undefined);
const currencyMatrix = $derived(
  page.data.currencyMatrix as CurrencyPriceMatrix | undefined,
);

const isSelectedConfirmed = $derived(
  selectedOffer ? resolveOfferDataOrigin(selectedOffer) === "confirmed" : false,
);
const selectedDurationText = $derived(
  formatStoreDuration(selectedOffer?.duration, locale),
);
const selectedWarrantyText = $derived(
  isSelectedConfirmed
    ? formatStoreWarranty(selectedOffer?.warranty, locale)
    : undefined,
);

function localized(value: Parameters<typeof getText>[0]): string {
  return getText(value, locale);
}

function selectGroup(groupId: string): void {
  selectedGroupId = groupId;
  if (!autoSelectOnGroupChange) return;
  const offersInGroup = getOffersForGroup(partition, groupId);
  if (!offersInGroup.some((offer) => offer.id === selectedOfferId)) {
    const first =
      offersInGroup.find((offer) => isOfferOrderable(app, offer)) ??
      offersInGroup[0];
    if (first) onSelectOffer(first.id);
  }
}

function updateTabIndicator(): void {
  if (!tabsWrapperEl) return;
  const activeTab = tabsWrapperEl.querySelector<HTMLButtonElement>(
    `button[data-group-id="${selectedGroupId}"]`,
  );
  if (!activeTab) {
    tabIndicatorReady = false;
    return;
  }
  const containerRect = tabsWrapperEl.getBoundingClientRect();
  const btnRect = activeTab.getBoundingClientRect();
  if (containerRect.width === 0 || btnRect.width === 0) {
    return;
  }
  const left = btnRect.left - containerRect.left;
  tabIndicatorStyle = `transform:translate3d(${left}px,0,0);width:${btnRect.width}px;`;
  tabIndicatorReady = true;
}

$effect(() => {
  const el = tabsWrapperEl;
  if (!el || typeof ResizeObserver === "undefined") return;
  const resizeObserver = new ResizeObserver(() => {
    if (active && partition.hasMultipleGroups) {
      updateTabIndicator();
    }
  });
  resizeObserver.observe(el);
  return () => {
    resizeObserver.disconnect();
  };
});

$effect(() => {
  void app.id;
  void active;
  void selectedGroupId;
  void partition.hasMultipleGroups;
  void showStickyHeader;
  void locale;
  if (!active || !partition.hasMultipleGroups) return;
  void tick().then(() => {
    updateTabIndicator();
  });
});

function hasGroupOffers(groupId: string): boolean {
  return partition.primaryPoolOffers.some((offer) => offer.groupId === groupId);
}

function displayOfferFor(offer: Subscription): Subscription {
  return withOfferDisplayCurrency({
    appId: app.id,
    offer,
    targetCurrency: activeCurrency,
    matrix: currencyMatrix,
    fxRates,
  });
}
</script>

{#snippet familyTabs(tabItemClass: string, wrapperSpacingClass: string)}
	<div
		class={`scrollbar-none -mx-1 overflow-x-auto px-1 ${wrapperSpacingClass}`}
		role="tablist"
		aria-labelledby={headingId}
	>
		<div
			bind:this={tabsWrapperEl}
			class="relative flex w-max items-center gap-4 pb-1.5"
		>
			{#if tabIndicatorReady}
				<span
					class="pointer-events-none absolute bottom-0 left-0 z-0 h-[2px] bg-foreground transition-[transform,width] duration-260 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
					style={tabIndicatorStyle}
					aria-hidden="true"
				></span>
			{/if}

			<button
				type="button"
				role="tab"
				data-group-id="all"
				aria-selected={selectedGroupId === "all"}
				onclick={() => selectGroup("all")}
				class={`relative z-[1] inline-flex shrink-0 cursor-pointer items-center transition-colors ${tabItemClass} ${
					selectedGroupId === "all"
						? "font-semibold text-foreground"
						: "font-medium text-foreground/58 hover:text-foreground"
				}`}
			>
				<span>{m.store_all_groups({}, { locale })}</span>
			</button>

			{#each partition.offerGroups as group (group.id)}
				{#if hasGroupOffers(group.id)}
					<button
						type="button"
						role="tab"
						data-group-id={group.id}
						aria-selected={selectedGroupId === group.id}
						onclick={() => selectGroup(group.id)}
						class={`relative z-[1] inline-flex shrink-0 cursor-pointer items-center transition-colors ${tabItemClass} ${
							selectedGroupId === group.id
								? "font-semibold text-foreground"
								: "font-medium text-foreground/58 hover:text-foreground"
						}`}
					>
						<span>{localized(group.label)}</span>
					</button>
				{/if}
			{/each}
		</div>
	</div>
{/snippet}

{#if showStickyHeader}
	<div class="shrink-0 border-b border-border/50 px-5 pb-2.5 pt-4">
		<div class={`flex items-center justify-between gap-3 ${headerClearanceEnd ? "pe-10" : ""}`}>
			<div>
				<h2 id={headingId} class="text-[15px] font-semibold tracking-[-0.015em] text-foreground rtl:tracking-normal">
					{partition.isApiCreditApp
						? m.store_credit_tiers_heading({}, { locale })
						: m.store_offers_heading({}, { locale })}
				</h2>
				{#if activeGroupMeta?.description}
					<p class="mt-0.5 text-[12px] leading-relaxed text-foreground/68">
						{localized(activeGroupMeta.description)}
					</p>
				{/if}
			</div>
		</div>

		{#if partition.hasMultipleGroups}
			{@render familyTabs("py-0.5 text-[12.5px]", "mt-2.5")}
		{/if}
	</div>
{/if}

<div data-lenis-prevent class={scrollableClass}>
	{#if !showStickyHeader && (mobileHeaderMeta || partition.hasMultipleGroups)}
		<div class="space-y-3 border-b border-border/50 px-4 pb-3 pt-3">
			{#if mobileHeaderMeta}
				{@render mobileHeaderMeta(partition.isApiCreditApp)}
			{/if}
			{#if activeGroupMeta?.description}
				<p class="text-[12px] leading-relaxed text-foreground/66">
					{localized(activeGroupMeta.description)}
				</p>
			{/if}
			{#if partition.hasMultipleGroups}
				{@render familyTabs("py-1 text-[13px]", "")}
			{/if}
		</div>
	{/if}

	{#if partition.isApiCreditApp}
		<!-- MODE A: API CREDITS ARCHITECTURAL SPECTRUM MATRIX -->
		<div class="px-5 py-5 sm:px-7 sm:py-6">
			<div
				role="radiogroup"
				aria-labelledby={headingId}
				class="grid grid-cols-2 overflow-hidden border-s border-t border-border/50 sm:grid-cols-4"
			>
				{#each visibleOffers as offer (offer.id)}
					{@const isSelected = selectedOffer?.id === offer.id}
					{@const isConfirmedOffer = resolveOfferDataOrigin(offer) === "confirmed"}
					{@const showTilePrice =
						isConfirmedOffer ||
						(isPreviewMode && resolveOfferDataOrigin(offer) === "sample")}
					{@const displayOffer = displayOfferFor(offer)}
					{@const creditText = formatStoreCreditAmount(offer.creditValue, locale)}
					{@const apiMeta = extractOfferApiMeta(offer, locale)}
					{@const priceText = showTilePrice
						? formatStorePrice(displayOffer.price, locale)
						: undefined}
					{@const compareAtText = isConfirmedOffer
						? formatStorePrice(displayOffer.compareAtPrice, locale)
						: undefined}
					{@const tileSavings = isConfirmedOffer
						? getCompareAtSavingsPercent(displayOffer)
						: 0}
					{@const stock = formatStoreStock(offer, locale)}
					{@const tileSupplier = offer.attributes?.find(
						(a) => a.id === "supplier-code",
					)}
					{@const tileSupplierCode = tileSupplier
						? localized(tileSupplier.value)
						: undefined}
					<button
						type="button"
						role="radio"
						aria-checked={isSelected}
						data-selected={isSelected ? "true" : "false"}
						onclick={() => onSelectOffer(offer.id)}
						class="group relative flex cursor-pointer flex-col items-start justify-between gap-2.5 border-b border-e border-border/50 bg-transparent p-4 text-start outline-none transition-[background-color] duration-180 hover:bg-foreground/[0.025] focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring data-[selected=true]:bg-foreground/[0.035]"
					>
						<span
							class="pointer-events-none absolute inset-x-0 top-0 h-[2.5px] origin-left scale-x-0 bg-foreground transition-transform duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[selected=true]:scale-x-100 motion-reduce:transition-none rtl:origin-right"
							aria-hidden="true"
						></span>

						<div class="w-full space-y-1">
							<div class="flex w-full items-center justify-between gap-1.5">
								<span dir="ltr" class="tabular-nums lining-nums font-mono text-[1.15rem] font-bold tracking-[-0.02em] text-foreground">
									{creditText}
								</span>
								<span
									class={`grid size-4.5 shrink-0 place-items-center rounded-full transition-all duration-180 ${
										isSelected
											? "scale-100 bg-foreground text-background"
											: "scale-75 opacity-0"
									}`}
									aria-hidden="true"
								>
									<Check class="size-2.5 stroke-[3]" />
								</span>
							</div>
							<div class="font-mono text-[10.5px] font-semibold leading-snug text-foreground/65" dir="auto">
								{apiMeta.accountLabel}
							</div>
							{#if apiMeta.modelsSummary}
								<div class="text-[11px] font-medium leading-snug text-foreground/58" dir="auto">
									{apiMeta.modelsSummary}
								</div>
							{/if}
						</div>

						<div class="w-full space-y-0.5 pt-1">
							<div dir="ltr" class="tabular-nums lining-nums text-[14px] font-semibold text-foreground">
								<bdi>{priceText ?? m.store_price_pending({}, { locale })}</bdi>
							</div>
							{#if compareAtText && tileSavings > 0}
								<div class="tabular-nums lining-nums flex items-center gap-1.5 whitespace-nowrap text-[11px]">
									<span dir="ltr" class="text-foreground/48 line-through">
										<bdi>{compareAtText}</bdi>
									</span>
									<span dir="ltr" class="font-semibold text-primary">
										-{tileSavings}%
									</span>
								</div>
							{/if}
							{#if stock}
								<div class="tabular-nums lining-nums text-[11.5px] leading-snug text-foreground/60">
									{stock.label}
								</div>
							{/if}
							{#if tileSupplierCode}
								<div dir="ltr" class="break-all font-mono text-[10px] font-medium text-foreground/52">
									{tileSupplierCode}
								</div>
							{/if}
						</div>
					</button>
				{/each}
			</div>

			{#if showSelectedApiStrip && selectedOffer}
				{@const selectedApiMeta = extractOfferApiMeta(selectedOffer, locale)}
				{#key selectedOffer.id}
					<div
						class="mt-5 space-y-3 border-b border-border/50 pb-5"
						in:fly={{
							y: reducedMotion ? 0 : 4,
							duration: reducedMotion ? 0 : 180,
							easing: cubicOut,
						}}
					>
						<div class="flex flex-wrap items-center gap-2">
							<span class="rounded-md bg-foreground/[0.07] px-2 py-0.5 font-mono text-[11.5px] font-semibold text-foreground">
								{selectedApiMeta.accountLabel} · {m.store_not_regular_app_subscription({}, { locale })}
							</span>
							{#if selectedDurationText}
								<span class="text-[12.5px] font-medium text-foreground/72">
									· {selectedDurationText}
								</span>
							{/if}
							{#if selectedWarrantyText}
								<span class="inline-flex items-center gap-1 text-[12.5px] font-medium text-primary">
									· <BadgeCheck class="size-3.5" aria-hidden="true" />
									<span>{selectedWarrantyText}</span>
								</span>
							{/if}
						</div>
						{#if selectedOffer.description}
							<p class="text-[13px] leading-[1.6] text-foreground/78">
								{localized(selectedOffer.description)}
							</p>
						{/if}
						{#if selectedOffer.features?.length}
							<ul class="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
								{#each selectedOffer.features as feature}
									<li class="flex items-start gap-2 text-[12.5px] leading-[1.5] text-foreground/84">
										<Check class="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
										<span dir="auto">{localized(feature)}</span>
									</li>
								{/each}
							</ul>
						{/if}
					</div>
				{/key}
				{@render mobileInlineDetails?.()}
			{/if}
		</div>
	{:else if useComparisonColumns}
		<!-- MODE B: SIDE-BY-SIDE DURATION COMPARISON SPECIMEN STRIP -->
		<div class="px-5 py-5 sm:px-7 sm:py-6">
			<div
				role="radiogroup"
				aria-labelledby={headingId}
				class={`grid grid-cols-1 overflow-hidden border-s border-t border-border/50 ${
					visibleOffers.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3"
				}`}
			>
				{#each visibleOffers as offer (offer.id)}
					{@const isSelected = selectedOffer?.id === offer.id}
					{@const isConfirmedOffer = resolveOfferDataOrigin(offer) === "confirmed"}
					{@const showColPrice =
						isConfirmedOffer ||
						(isPreviewMode && resolveOfferDataOrigin(offer) === "sample")}
					{@const displayOffer = displayOfferFor(offer)}
					{@const formattedPrice = showColPrice
						? formatStorePrice(displayOffer.price, locale)
						: undefined}
					{@const formattedCompareAt = isConfirmedOffer
						? formatStorePrice(displayOffer.compareAtPrice, locale)
						: undefined}
					{@const formattedDuration = formatStoreDuration(offer.duration, locale)}
					{@const formattedWarranty = isConfirmedOffer
						? formatStoreWarranty(offer.warranty, locale)
						: undefined}
					{@const savings = isConfirmedOffer
						? getCompareAtSavingsPercent(displayOffer)
						: 0}
					{@const inStock = isOfferInStock(offer)}
					{@const stockInfo = formatStoreStock(offer, locale)}
					{@const isAvailable =
						app.status === "active" &&
						offer.status === "active" &&
						formattedPrice !== undefined &&
						inStock}
					{@const colSupplier = offer.attributes?.find(
						(a) => a.id === "supplier-code",
					)}
					{@const colSupplierCode = colSupplier
						? localized(colSupplier.value)
						: undefined}
					{@const colDealAttr = offer.attributes?.find((a) => a.id === "deal")}
					{@const colDealBadge = colDealAttr
						? localized(colDealAttr.value).trim()
						: undefined}
					<button
						type="button"
						role="radio"
						aria-checked={isSelected}
						data-selected={isSelected ? "true" : "false"}
						onclick={() => onSelectOffer(offer.id)}
						class={`group relative flex cursor-pointer flex-col justify-between gap-5 border-b border-e border-border/50 bg-transparent p-5 text-start outline-none transition-[background-color] duration-200 hover:bg-foreground/[0.025] focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring data-[selected=true]:bg-foreground/[0.035] ${
							!isAvailable ? "opacity-75" : ""
						}`}
					>
						<span
							class="pointer-events-none absolute inset-x-0 top-0 h-[2.5px] origin-left scale-x-0 bg-foreground transition-transform duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[selected=true]:scale-x-100 motion-reduce:transition-none rtl:origin-right"
							aria-hidden="true"
						></span>

						<div class="space-y-3">
							<div class="flex items-start justify-between gap-2">
								<div>
									<div class="text-[16px] font-semibold tracking-[-0.015em] text-foreground rtl:tracking-normal" dir={getStoreDirection(locale)}>
										<bdi dir={getStoreDirection(locale)}>{localized(offer.name)}</bdi>
									</div>
									{#if formattedDuration}
										<div class="mt-0.5 text-[12.5px] font-medium text-foreground/62">
											{formattedDuration}
										</div>
									{/if}
								</div>
								<span
									class={`mt-0.5 grid size-4.5 shrink-0 place-items-center rounded-full border transition-all duration-200 ${
										isSelected
											? "border-foreground bg-foreground text-[var(--canvas)]"
											: "border-border bg-transparent group-hover:border-foreground/45"
									}`}
									aria-hidden="true"
								>
									{#if isSelected}
										<Check class="size-2.5 stroke-[3]" />
									{/if}
								</span>
							</div>

							{#if isAvailable && (colDealBadge || offer.badges?.length)}
								<div class="flex flex-wrap gap-2">
									{#if colDealBadge}
										<span class="border border-primary/25 bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-foreground">
											{colDealBadge}
										</span>
									{/if}
									{#each offer.badges ?? [] as badge (badge)}
										<span class="border border-border bg-transparent px-2 py-0.5 text-[11px] font-medium text-foreground/78">
											{formatStoreOfferBadge(badge, locale)}
										</span>
									{/each}
								</div>
							{/if}

							{#if offer.description}
								<p class="text-[13px] leading-[1.55] text-foreground/68">
									{localized(offer.description)}
								</p>
							{/if}
						</div>

						<div class="space-y-1.5 border-t border-border/50 pt-4">
							{#if formattedPrice}
								<div class="tabular-nums lining-nums flex flex-wrap items-baseline gap-2">
									<span dir="ltr" class="text-[1.4rem] font-bold tracking-[-0.025em] text-foreground">
										<bdi>{formattedPrice}</bdi>
									</span>
									{#if formattedCompareAt && savings > 0}
										<span dir="ltr" class="text-[12.5px] text-foreground/45 line-through">
											<bdi>{formattedCompareAt}</bdi>
										</span>
										<Badge
											variant="success"
											dir="ltr"
											class="px-1.5 py-[0.1875rem] font-mono text-[10.5px] tabular-nums lining-nums"
										>
											-{savings}%
										</Badge>
									{/if}
								</div>
								{#if savings > 0}
									<div class="text-[12px] font-semibold text-primary">
										{m.store_save_up_to({ percent: savings }, { locale })}
									</div>
								{/if}
							{:else}
								<div class="text-[13px] font-medium text-foreground/60">
									{offer.status === "coming-soon"
										? m.store_price_pending({}, { locale })
										: m.store_unavailable({}, { locale })}
								</div>
							{/if}

							{#if stockInfo && (stockInfo.state === "out-of-stock" || stockInfo.state === "low-stock")}
								<div class="flex items-center gap-1 pt-0.5 text-[12px] font-medium text-primary">
									<CircleAlert class="size-3.5 shrink-0" aria-hidden="true" />
									<span>{stockInfo.label}</span>
								</div>
							{/if}
							{#if formattedWarranty}
								<div class="flex items-center gap-1 pt-0.5 text-[12px] font-medium text-primary">
									<BadgeCheck class="size-3.5 shrink-0" aria-hidden="true" />
									<span>{formattedWarranty}</span>
								</div>
							{/if}
							{#if colSupplierCode}
								<div dir="ltr" class="pt-0.5 font-mono text-[10.5px] font-medium text-foreground/52">
									{colSupplierCode}
								</div>
							{/if}
						</div>
					</button>
					{#if isSelected && mobileInlineDetails}
						<div class="sm:hidden">
							{@render mobileInlineDetails()}
						</div>
					{/if}
				{/each}
			</div>
		</div>
	{:else if visibleOffers.length > 0}
		<!-- MODE C: MULTI-TIER / BULK ARCHITECTURAL PLAN LEDGER -->
		<div role="radiogroup" aria-labelledby={headingId}>
			{#each visibleOffers as offer (offer.id)}
				<OfferCard
					appId={app.id}
					{offer}
					appStatus={app.status}
					{isPreviewMode}
					{locale}
					selected={selectedOffer?.id === offer.id}
					activeQuantity={selectedOffer?.id === offer.id ? activeQuantity : 1}
					onSelect={() => onSelectOffer(offer.id)}
					onSelectBulkQuantity={(targetQty) => onSelectOffer(offer.id, targetQty)}
				/>
				{#if selectedOffer?.id === offer.id && mobileInlineDetails}
					{@render mobileInlineDetails()}
				{/if}
			{/each}
		</div>
	{:else}
		<div class="px-6 py-12 text-center">
			<p class="text-[15px] font-semibold text-foreground">
				{m.store_coming_soon({}, { locale })}
			</p>
			<p class="mt-1.5 text-[13.5px] leading-relaxed text-foreground/65">
				{m.store_no_offers_description({}, { locale })}
			</p>
		</div>
	{/if}

	{#if partition.hasMixedStockOffers}
		<div class="border-t border-border/50">
			<button
				type="button"
				aria-expanded={showOutOfStockSection}
				onclick={() => (showOutOfStockSection = !showOutOfStockSection)}
				class="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-start text-[12.5px] font-medium text-foreground/68 transition-colors hover:bg-foreground/[0.02] hover:text-foreground sm:px-5"
			>
				<span class="flex items-center gap-2">
					<span>{m.store_oos_section_toggle({}, { locale })}</span>
					<Badge
						variant="outline"
						class="border-border/70 bg-secondary/40 px-1.5 py-0 font-mono text-[10.5px] text-foreground/72"
					>
						{partition.outOfStockOrderedOffers.length}
					</Badge>
				</span>
				<svg
					viewBox="0 0 16 16"
					fill="none"
					stroke="currentColor"
					stroke-width="1.75"
					stroke-linecap="round"
					stroke-linejoin="round"
					class={`size-4 shrink-0 text-foreground/55 transition-transform duration-200 ${
						showOutOfStockSection ? "rotate-180" : ""
					}`}
					aria-hidden="true"
				>
					<path d="m4 6 4 4 4-4" />
				</svg>
			</button>

			{#if showOutOfStockSection}
				<div
					class="border-t border-border/40 bg-foreground/[0.015]"
					role="group"
					aria-label={m.store_oos_section_toggle({}, { locale })}
				>
					{#each partition.outOfStockOrderedOffers as offer (offer.id)}
						<OfferCard
							appId={app.id}
							{offer}
							appStatus={app.status}
							{isPreviewMode}
							{locale}
							selected={selectedOffer?.id === offer.id}
							activeQuantity={selectedOffer?.id === offer.id ? activeQuantity : 1}
							onSelect={() => onSelectOffer(offer.id)}
							onSelectBulkQuantity={(targetQty) => onSelectOffer(offer.id, targetQty)}
						/>
						{#if selectedOffer?.id === offer.id && mobileInlineDetails}
							{@render mobileInlineDetails()}
						{/if}
					{/each}
				</div>
			{/if}
		</div>
	{/if}

	{#if mobileFooterNotice}
		{@render mobileFooterNotice()}
	{/if}
</div>
