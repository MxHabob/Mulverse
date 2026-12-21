<script lang="ts">
import { page } from "$app/state";
import {
  getApplicableBulkDiscount,
  getCompareAtSavingsPercent,
  getMaxOrderQuantity,
  getText,
  isOfferInStock,
} from "@mulverse/catalog";
import type { AppStatus, Subscription } from "@mulverse/catalog";
import { BadgeCheck, Check, CircleAlert, Package } from "@mulverse/ui/icons";
import {
  formatOriginBadge,
  formatStoreBulkTier,
  formatStoreDuration,
  formatStoreOfferBadge,
  formatStorePrice,
  formatStoreStock,
  formatStoreWarranty,
  resolveOfferDataOrigin,
} from "#lib/catalog-format.js";
import {
  type CurrencyPriceMatrix,
  getStoreCurrency,
  resolveOfferPricesForCurrency,
  type StoreDisplayFxRates,
} from "#lib/currency.svelte.js";
import { getStoreDirection, type StoreLocale } from "#lib/i18n.js";
import { m } from "#lib/paraglide/messages.js";

type Props = {
  appId?: string;
  appStatus: AppStatus;
  offer: Subscription;
  isPreviewMode?: boolean;
  locale: StoreLocale;
  selected: boolean;
  activeQuantity?: number;
  showOriginTag?: boolean;
  onSelect: () => void;
  onSelectBulkQuantity?: (quantity: number) => void;
};

let {
  appId,
  appStatus,
  offer,
  isPreviewMode = false,
  locale,
  selected,
  activeQuantity = 1,
  showOriginTag = false,
  onSelect,
  onSelectBulkQuantity,
}: Props = $props();

const offerName = $derived(getText(offer.name, locale));
const offerDescription = $derived(
  offer.description ? getText(offer.description, locale) : undefined,
);
const origin = $derived(resolveOfferDataOrigin(offer));
const isConfirmed = $derived(origin === "confirmed");
const showOfferPrice = $derived(
  isConfirmed || (isPreviewMode && origin === "sample"),
);
const activeCurrency = $derived(
  getStoreCurrency(page.data.visitorCurrency as string | undefined),
);
const fxRates = $derived(page.data.fxRates as StoreDisplayFxRates | undefined);
const currencyMatrix = $derived(
  page.data.currencyMatrix as CurrencyPriceMatrix | undefined,
);
const resolvedPrices = $derived(
  resolveOfferPricesForCurrency({
    appId,
    offer,
    targetCurrency: activeCurrency,
    matrix: currencyMatrix,
    fxRates,
  }),
);
const formattedPrice = $derived(
  showOfferPrice ? formatStorePrice(resolvedPrices.price, locale) : undefined,
);
const formattedCompareAt = $derived(
  isConfirmed
    ? formatStorePrice(resolvedPrices.compareAtPrice, locale)
    : undefined,
);
const formattedDuration = $derived(formatStoreDuration(offer.duration, locale));
const formattedWarranty = $derived(
  isConfirmed ? formatStoreWarranty(offer.warranty, locale) : undefined,
);
const stockInfo = $derived(formatStoreStock(offer, locale));
const supplierCode = $derived.by(() => {
  const attr = offer.attributes?.find((a) => a.id === "supplier-code");
  return attr ? getText(attr.value, locale).trim() : undefined;
});
const supplierDealBadge = $derived.by(() => {
  const attr = offer.attributes?.find((a) => a.id === "deal");
  return attr ? getText(attr.value, locale).trim() : undefined;
});
const savingsPercent = $derived(
  isConfirmed ? getCompareAtSavingsPercent(offer) : 0,
);
const visibleBulkDiscounts = $derived(
  isConfirmed && formattedPrice !== undefined
    ? (offer.bulkDiscounts ?? [])
    : [],
);
const maxOrderQty = $derived(getMaxOrderQuantity(offer));
const activeBulkTier = $derived(
  selected
    ? getApplicableBulkDiscount(visibleBulkDiscounts, activeQuantity)
    : undefined,
);
const hasStockLimitedBulkTiers = $derived(
  maxOrderQty !== undefined &&
    visibleBulkDiscounts.some((tier) => tier.minQuantity > maxOrderQty),
);
const inStock = $derived(isOfferInStock(offer));
const isAvailable = $derived(
  appStatus === "active" &&
    offer.status === "active" &&
    formattedPrice !== undefined &&
    inStock,
);
const isPendingPrice = $derived(
  offer.status === "coming-soon" && formattedPrice === undefined,
);

function badgeClasses(badge: string): string {
  if (badge === "vip" || badge === "best-seller") {
    return "border border-border bg-transparent text-foreground/85";
  }
  return "border border-border/50 bg-transparent text-foreground/68";
}
</script>

<!-- Architectural Plan Ledger Row (Zero heavy cards or pill soup) -->
<div
	role="radio"
	tabindex="0"
	aria-checked={selected}
	aria-label={`${m.store_plan_label({}, { locale })}: ${offerName}`}
	data-selected={selected ? "true" : "false"}
	onclick={onSelect}
	onkeydown={(event) => {
		if (event.key === "Enter" || event.key === " ") {
			event.preventDefault();
			onSelect();
		}
	}}
	class={`group relative cursor-pointer border-b border-border/50 bg-transparent px-4 py-4 text-start outline-none transition-[background-color] duration-200 hover:bg-foreground/[0.025] data-[selected=true]:bg-foreground/[0.035] focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring sm:px-4.5 sm:py-3 ${
		!isAvailable ? "opacity-75" : ""
	}`}
>
	<!-- Precision Vertical Selection Beam -->
	<span
		class="pointer-events-none absolute inset-y-0 start-0 w-[2.5px] origin-top scale-y-0 bg-foreground transition-transform duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[selected=true]:scale-y-100 motion-reduce:transition-none"
		aria-hidden="true"
	></span>

	<!-- Primary Row: Radio + Plan Identity + Price -->
	<div class="flex items-start justify-between gap-4">
		<div class="flex min-w-0 flex-1 items-start gap-3">
			<!-- Architectural Selection Node -->
			<span
				class={`mt-1 grid size-4.5 shrink-0 place-items-center rounded-full border transition-all duration-200 ${
					selected
						? "border-foreground bg-foreground text-background"
						: "border-border bg-transparent group-hover:border-foreground/45"
				}`}
				aria-hidden="true"
			>
				{#if selected}
					<Check class="size-2.5 stroke-[3]" />
				{/if}
			</span>

			<div class="min-w-0 flex-1">
				<div class="flex flex-wrap items-center gap-1.5">
					<span class="text-[15px] font-semibold leading-snug tracking-[-0.01em] text-foreground rtl:tracking-normal sm:text-[13.5px]">
						<bdi dir={getStoreDirection(locale)}>{offerName}</bdi>
					</span>
					{#if isAvailable}
						{#if supplierDealBadge}
							<span
								class="inline-flex items-center border border-primary/25 bg-primary/10 px-1.5 py-0.5 text-[10.5px] font-semibold leading-none text-foreground"
							>
								{supplierDealBadge}
							</span>
						{/if}
						{#each offer.badges ?? [] as badge (badge)}
							<span
								class={`inline-flex items-center px-1.5 py-0.5 text-[10.5px] font-medium leading-none ${badgeClasses(badge)}`}
							>
								{formatStoreOfferBadge(badge, locale)}
							</span>
						{/each}
					{/if}
					{#if !isPreviewMode && showOriginTag && !isConfirmed}
						<span class="text-[11.5px] font-medium text-foreground/55">
							· {formatOriginBadge(origin, locale)}
						</span>
					{/if}
					{#if !isAvailable && stockInfo?.state !== "out-of-stock"}
						<span class="text-[11.5px] font-medium text-foreground/55">
							· {appStatus === "coming-soon" || offer.status === "coming-soon"
								? m.store_coming_soon({}, { locale })
								: !inStock
									? m.store_stock_out({}, { locale })
									: m.store_unavailable({}, { locale })}
						</span>
					{/if}
				</div>
				{#if offerDescription}
					<p class="mt-1 text-[13px] leading-[1.55] text-foreground/68 sm:mt-0.5 sm:text-[12px] sm:leading-[1.45]">
						{offerDescription}
					</p>
				{/if}

				<!-- Clean Inline Typographic Spec Meta (Zero pill clutter) -->
				{#if formattedDuration || formattedWarranty || stockInfo || supplierCode}
					<div class="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12.5px] sm:mt-1.5 sm:gap-x-2 sm:text-[11.5px]">
						{#if formattedDuration}
							<span class="font-medium text-foreground/75">
								{formattedDuration}
							</span>
						{/if}

						{#if formattedWarranty}
							{#if formattedDuration}
								<span class="text-foreground/22" aria-hidden="true">·</span>
							{/if}
							<span
								class={`inline-flex items-center gap-1 font-medium ${
									offer.warranty?.kind === "full"
										? "text-primary"
										: offer.warranty?.kind === "none"
											? "text-foreground/55"
											: "text-foreground/78"
								}`}
							>
								<BadgeCheck class="size-3.5 shrink-0" aria-hidden="true" />
								<span>{formattedWarranty}</span>
							</span>
						{/if}

						{#if stockInfo}
							{#if formattedDuration || formattedWarranty}
								<span class="text-foreground/22" aria-hidden="true">·</span>
							{/if}
							<span
								class={`tabular-nums lining-nums inline-flex items-center gap-1 font-medium ${
									stockInfo.state === "out-of-stock"
										? "text-destructive"
										: stockInfo.state === "low-stock"
											? "text-primary"
											: "text-foreground/62"
								}`}
							>
								{#if stockInfo.state === "low-stock" || stockInfo.state === "out-of-stock"}
									<CircleAlert class="size-3.5 shrink-0" aria-hidden="true" />
								{:else}
									<Package class="size-3.5 shrink-0 opacity-75" aria-hidden="true" />
								{/if}
								<span>{stockInfo.label}</span>
							</span>
						{/if}

						{#if supplierCode}
							{#if formattedDuration || formattedWarranty || stockInfo}
								<span class="text-foreground/22" aria-hidden="true">·</span>
							{/if}
							<span
								dir="ltr"
								class="rounded bg-foreground/[0.06] px-1.5 py-0.5 font-mono text-[10.5px] font-medium text-foreground/65"
							>
								{supplierCode}
							</span>
						{/if}
					</div>
				{/if}
			</div>
		</div>

		<!-- End-Aligned Tabular Price Column -->
		<div class="tabular-nums lining-nums shrink-0 text-end">
			{#if formattedPrice}
				<div dir="ltr" class="text-[17px] font-bold tracking-[-0.02em] text-foreground sm:text-[15px]">
					<bdi>{formattedPrice}</bdi>
				</div>
				{#if formattedCompareAt && savingsPercent > 0}
					<div class="mt-0.5 flex items-center justify-end gap-1.5 whitespace-nowrap text-[12px] sm:text-[11px]">
						<span dir="ltr" class="text-foreground/48 line-through">
							<bdi>{formattedCompareAt}</bdi>
						</span>
						<span
							dir="ltr"
							class="font-semibold text-primary"
						>
							-{savingsPercent}%
						</span>
					</div>
				{/if}
			{:else}
				<span class="inline-block max-w-[9rem] text-[12.5px] font-medium text-foreground/60">
					{isPendingPrice
						? m.store_price_pending({}, { locale })
						: m.store_unavailable({}, { locale })}
				</span>
			{/if}
		</div>
	</div>

	<!-- Interactive Bulk / Volume Discount Tiers (Confirmed offers only) -->
	{#if visibleBulkDiscounts.length > 0}
		<div class="mt-3 space-y-1.5 ps-7.5">
			<div class="flex flex-wrap items-center gap-1.5">
				<span class="me-1 text-[11.5px] font-medium text-foreground/55">
					{m.store_bulk_heading({}, { locale })}:
				</span>
				{#each visibleBulkDiscounts as tier (tier.minQuantity)}
					{@const exceedsStock = maxOrderQty !== undefined && tier.minQuantity > maxOrderQty}
					{@const isTierActive = activeBulkTier?.minQuantity === tier.minQuantity}
					<button
						type="button"
						disabled={!isAvailable || exceedsStock}
						aria-pressed={isTierActive}
						title={exceedsStock && maxOrderQty !== undefined
							? m.store_bulk_stock_limit({ count: maxOrderQty }, { locale })
							: undefined}
						onclick={(event) => {
							event.stopPropagation();
							if (!isAvailable || exceedsStock) return;
							if (onSelectBulkQuantity) {
								onSelectBulkQuantity(tier.minQuantity);
							} else {
								onSelect();
							}
						}}
						class={`tabular-nums lining-nums inline-flex items-center border px-2 py-0.5 text-[11.5px] font-medium transition-colors ${
							exceedsStock || !isAvailable
								? "cursor-not-allowed border-dashed border-border/45 bg-transparent text-foreground/35 opacity-60"
								: isTierActive
									? "cursor-pointer border-foreground bg-foreground text-background font-semibold"
									: "cursor-pointer border-border/50 bg-transparent text-foreground/70 hover:border-border hover:text-foreground"
						}`}
					>
						{formatStoreBulkTier(tier, locale)}
					</button>
				{/each}
			</div>
			{#if hasStockLimitedBulkTiers && maxOrderQty !== undefined}
				<p class="text-[11px] font-medium text-foreground/50">
					{m.store_bulk_stock_limit({ count: maxOrderQty }, { locale })}
				</p>
			{/if}
		</div>
	{/if}
</div>
