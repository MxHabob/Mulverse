<script lang="ts">
import { BadgeCheck, Check, CircleAlert, Package } from "@mulverse/ui/icons";
import {
  getCompareAtSavingsPercent,
  getText,
  isOfferInStock,
} from "@mulverse/catalog";
import type { AppStatus, Subscription } from "@mulverse/catalog";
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
import type { StoreLocale } from "#lib/i18n.js";
import { m } from "#lib/paraglide/messages.js";

type Props = {
  appStatus: AppStatus;
  offer: Subscription;
  locale: StoreLocale;
  selected: boolean;
  activeQuantity?: number;
  showOriginTag?: boolean;
  onSelect: () => void;
  onSelectBulkQuantity?: (quantity: number) => void;
};

let {
  appStatus,
  offer,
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
const formattedPrice = $derived(formatStorePrice(offer.price, locale));
const formattedCompareAt = $derived(
  formatStorePrice(offer.compareAtPrice, locale),
);
const formattedDuration = $derived(formatStoreDuration(offer.duration, locale));
const formattedWarranty = $derived(formatStoreWarranty(offer.warranty, locale));
const stockInfo = $derived(formatStoreStock(offer, locale));
const origin = $derived(resolveOfferDataOrigin(offer));
const savingsPercent = $derived(getCompareAtSavingsPercent(offer));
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
  if (badge === "vip") {
    return "border-amber-500/35 bg-amber-500/12 text-amber-700 dark:text-amber-300";
  }
  if (badge === "best-seller") {
    return "border-primary/35 bg-primary/12 text-primary dark:border-[#7da6ff]/45 dark:bg-[#7da6ff]/14 dark:text-[#9cbdff]";
  }
  return "border-[var(--store-hairline-strong)] bg-[var(--store-surface-subtle)] text-foreground/85";
}

function warrantyClasses(): string {
  if (offer.warranty?.kind === "full") {
    return "border-[color-mix(in_oklch,var(--store-verified)_35%,transparent)] bg-[color-mix(in_oklch,var(--store-verified)_10%,transparent)] text-[var(--store-verified)]";
  }
  if (offer.warranty?.kind === "none") {
    return "border-[var(--store-hairline)] bg-[var(--store-surface-subtle)] text-muted-foreground";
  }
  return "border-[var(--store-hairline-strong)] bg-[var(--store-surface-subtle)] text-foreground/85";
}

function stockClasses(): string {
  if (!stockInfo) return "";
  if (stockInfo.state === "out-of-stock") {
    return "border-destructive/35 bg-destructive/10 text-destructive";
  }
  if (stockInfo.state === "low-stock") {
    return "border-amber-500/40 bg-amber-500/12 text-amber-700 dark:text-amber-300";
  }
  return "border-[var(--store-hairline)] bg-[var(--store-surface-subtle)] text-muted-foreground";
}
</script>

<div
	role="radio"
	tabindex="0"
	aria-checked={selected}
	aria-label={`${m.store_plan_label({}, { locale })}: ${offerName}`}
	onclick={onSelect}
	onkeydown={(event) => {
		if (event.key === "Enter" || event.key === " ") {
			event.preventDefault();
			onSelect();
		}
	}}
	class={`group relative cursor-pointer overflow-hidden rounded-xl border p-4 text-start transition-[background-color,border-color,box-shadow,transform] duration-150 outline-none focus-visible:ring-2 focus-visible:ring-primary active:scale-[0.995] ${
		selected
			? "border-primary/70 bg-[color-mix(in_srgb,var(--store-surface-elevated)_92%,var(--primary)_8%)] shadow-[0_14px_34px_-22px_color-mix(in_srgb,var(--primary)_45%,transparent)] ring-1 ring-primary/25"
			: "border-[var(--store-hairline-strong)] bg-[var(--store-surface-elevated)] hover:border-foreground/30 hover:bg-[var(--store-surface-hover)]"
	} ${!isAvailable ? "opacity-80" : ""}`}
>
	<!-- Subtle start accent bar on selected plan -->
	{#if selected}
		<span
			class="pointer-events-none absolute inset-y-2.5 start-0 w-[3px] rounded-e-full bg-primary"
			aria-hidden="true"
		></span>
	{/if}

	<!-- Top row: Radio indicator + Title + Price -->
	<div class="flex items-start justify-between gap-3.5">
		<div class="flex min-w-0 items-start gap-2.5">
			<span
				class={`mt-0.5 grid size-4.5 shrink-0 place-items-center rounded-full border transition-colors ${
					selected
						? "border-primary bg-primary text-primary-foreground"
						: "border-[var(--store-hairline-strong)] bg-[var(--store-surface)]"
				}`}
				aria-hidden="true"
			>
				{#if selected}
					<Check class="size-2.5 stroke-[3]" />
				{/if}
			</span>

			<div class="min-w-0 space-y-1">
				<div class="flex flex-wrap items-center gap-1.5">
					<span class="text-sm font-semibold leading-snug text-foreground">
						<bdi dir="auto">{offerName}</bdi>
					</span>
					{#each offer.badges ?? [] as badge (badge)}
						<span
							class={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wide ${badgeClasses(badge)}`}
						>
							{formatStoreOfferBadge(badge, locale)}
						</span>
					{/each}
					{#if showOriginTag && origin === "sample"}
						<span
							class="inline-flex items-center rounded-full border border-dashed border-[var(--store-hairline-strong)] px-2 py-0.5 text-[10px] font-medium text-muted-foreground"
						>
							{formatOriginBadge(origin, locale)}
						</span>
					{/if}
					{#if !isAvailable}
						<span
							class="inline-flex items-center rounded-full border border-[var(--store-hairline-strong)] bg-[var(--store-surface-subtle)] px-2 py-0.5 text-[10px] font-medium text-muted-foreground"
						>
							{appStatus === "coming-soon" || offer.status === "coming-soon"
								? m.store_coming_soon({}, { locale })
								: !inStock
									? m.store_stock_out({}, { locale })
									: m.store_unavailable({}, { locale })}
						</span>
					{/if}
				</div>

				{#if offerDescription}
					<p class="text-xs leading-5 text-muted-foreground">
						{offerDescription}
					</p>
				{/if}
			</div>
		</div>

		<div class="store-nums shrink-0 text-end">
			{#if formattedPrice}
				<div dir="ltr" class="text-base font-bold tracking-tight text-foreground">
					<bdi>{formattedPrice}</bdi>
				</div>
				{#if formattedCompareAt && savingsPercent > 0}
					<div class="mt-0.5 flex items-center justify-end gap-1.5 whitespace-nowrap text-[11px]">
						<span dir="ltr" class="text-muted-foreground line-through">
							<bdi>{formattedCompareAt}</bdi>
						</span>
						<span
							dir="ltr"
							class="rounded bg-[color-mix(in_oklch,var(--store-verified)_12%,transparent)] px-1 py-px font-semibold text-[var(--store-verified)]"
						>
							-{savingsPercent}%
						</span>
					</div>
				{/if}
			{:else}
				<span class="inline-block max-w-[8.5rem] text-xs font-medium text-muted-foreground">
					{isPendingPrice
						? m.store_price_pending({}, { locale })
						: m.store_unavailable({}, { locale })}
				</span>
			{/if}
			{#if formattedDuration}
				<div class="mt-0.5 text-[11px] font-medium text-muted-foreground">
					{formattedDuration}
				</div>
			{/if}
		</div>
	</div>

	<!-- Structured commercial meta: Warranty & Stock pills -->
	{#if formattedWarranty || stockInfo}
		<div class="mt-3 flex flex-wrap items-center gap-1.5 ps-7">
			{#if formattedWarranty}
				<span
					class={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${warrantyClasses()}`}
				>
					<BadgeCheck class="size-3 shrink-0" aria-hidden="true" />
					<span>{formattedWarranty}</span>
				</span>
			{/if}

			{#if stockInfo}
				<span
					class={`store-nums inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${stockClasses()}`}
				>
					{#if stockInfo.state === "low-stock" || stockInfo.state === "out-of-stock"}
						<CircleAlert class="size-3 shrink-0" aria-hidden="true" />
					{:else}
						<Package class="size-3 shrink-0" aria-hidden="true" />
					{/if}
					<span>{stockInfo.label}</span>
				</span>
			{/if}
		</div>
	{/if}

	<!-- Interactive Bulk / Volume Discount Tiers -->
	{#if offer.bulkDiscounts && offer.bulkDiscounts.length > 0}
		<div class="mt-3 border-t border-[var(--store-hairline)] pt-2.5 ps-7">
			<div class="mb-1.5 text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
				{m.store_bulk_heading({}, { locale })}
			</div>
			<div class="flex flex-wrap gap-1.5">
				{#each offer.bulkDiscounts as tier (tier.minQuantity)}
					{@const isTierActive = selected && activeQuantity >= tier.minQuantity}
					<button
						type="button"
						onclick={(event) => {
							event.stopPropagation();
							onSelect();
							onSelectBulkQuantity?.(tier.minQuantity);
						}}
						class={`store-nums inline-flex cursor-pointer items-center rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors ${
							isTierActive
								? "border-primary/60 bg-primary/14 text-primary dark:border-[#7da6ff]/55 dark:bg-[#7da6ff]/16 dark:text-[#a8c5ff]"
								: "border-[var(--store-hairline)] bg-[var(--store-surface)] text-foreground/80 hover:border-primary/40 hover:text-foreground"
						}`}
					>
						{formatStoreBulkTier(tier, locale)}
					</button>
				{/each}
			</div>
		</div>
	{/if}
</div>
