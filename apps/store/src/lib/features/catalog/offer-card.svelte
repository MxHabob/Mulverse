<script lang="ts">
import {
  clampOrderQuantity,
  getApplicableBulkDiscount,
  getCompareAtSavingsPercent,
  getMaxOrderQuantity,
  isOfferInStock,
  type App,
  type Subscription,
} from "@mulverse/catalog";
import { Check } from "@mulverse/ui/icons";
import {
  formatOriginBadge,
  formatStoreBulkTier,
  formatStoreOfferBadge,
  formatStorePrice,
  formatStoreStock,
  resolveOfferDataOrigin,
} from "#lib/catalog-format.js";
import type { StoreLocale } from "#lib/i18n.js";
import { m } from "#lib/paraglide/messages.js";
import { presentPlan } from "./plan-presentation.js";

type Props = {
  app: App;
  offer: Subscription;
  isPreviewMode: boolean;
  locale: StoreLocale;
  selected: boolean;
  groupName: string;
  activeQuantity: number;
  onSelect: () => void;
  onSelectBulkQuantity: (quantity: number) => void;
};

let {
  app,
  offer,
  isPreviewMode,
  locale,
  selected,
  groupName,
  activeQuantity,
  onSelect,
  onSelectBulkQuantity,
}: Props = $props();

const plan = $derived(presentPlan(app, offer, locale));
const origin = $derived(resolveOfferDataOrigin(offer));
const isConfirmed = $derived(origin === "confirmed");
const showOfferPrice = $derived(
  isConfirmed || (isPreviewMode && origin === "sample"),
);
const formattedPrice = $derived(
  showOfferPrice ? formatStorePrice(offer.price, locale) : undefined,
);
const formattedCompareAt = $derived(
  isConfirmed ? formatStorePrice(offer.compareAtPrice, locale) : undefined,
);
const stockInfo = $derived(formatStoreStock(offer, locale));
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
  app.status === "active" &&
    offer.status === "active" &&
    formattedPrice !== undefined &&
    inStock,
);
const isPendingPrice = $derived(
  offer.status === "coming-soon" && formattedPrice === undefined,
);

const statusNote = $derived(
  !inStock
    ? m.store_stock_out({}, { locale })
    : app.status === "coming-soon" || offer.status === "coming-soon"
      ? m.store_coming_soon({}, { locale })
      : !isAvailable
        ? undefined
        : stockInfo?.state === "low-stock" || stockInfo?.state === "in-stock"
          ? stockInfo.label
          : undefined,
);
</script>

<div
  class={`group relative min-w-0 transition-colors focus-within:outline-2 focus-within:outline-offset-[-2px] focus-within:outline-ring motion-reduce:transition-none ${selected ? "bg-primary/[0.055]" : "hover:bg-foreground/[0.025]"}`}
  data-selected={selected}
>
  <span
    class={`pointer-events-none absolute inset-y-0 start-0 w-[2.5px] bg-primary transition-transform duration-200 origin-top ${selected ? "scale-y-100" : "scale-y-0"}`}
    aria-hidden="true"
  ></span>
  <label class="flex min-h-16 cursor-pointer items-start gap-3 px-4 py-4 sm:px-5">
    <input type="radio" class="peer sr-only" name={groupName} value={offer.id} checked={selected} onchange={onSelect} />
    <span
      class="mt-0.5 grid size-4.5 shrink-0 place-items-center rounded-full border border-border bg-background peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground"
      aria-hidden="true"
    >
      {#if selected}<Check class="size-3 stroke-[3]" />{/if}
    </span>
    <span class="flex min-w-0 flex-1 flex-wrap items-start justify-between gap-x-2 gap-y-2">
      <span class="min-w-0 flex-[1_1_9rem] space-y-1">
        <span class="block text-[14px] font-semibold leading-relaxed [overflow-wrap:anywhere]">
          <bdi>{plan.title}</bdi>
        </span>
        {#if plan.facts.length || statusNote || (!isPreviewMode && !isConfirmed)}
          <span class="flex flex-wrap gap-x-2 gap-y-0.5 text-xs leading-relaxed text-muted-foreground">
            {#each plan.facts as fact (fact)}
              <span><bdi>{fact}</bdi></span>
            {/each}
            {#if statusNote}
              <span class="font-medium text-foreground/80">{statusNote}</span>
            {/if}
            {#if !isPreviewMode && !isConfirmed}
              <span>{formatOriginBadge(origin, locale)}</span>
            {/if}
          </span>
        {/if}
        {#if isAvailable && (plan.isTrial || offer.badges?.length)}
          <span class="flex flex-wrap gap-2 text-xs font-medium text-primary">
            {#if plan.isTrial}
              <span class="inline-flex items-center rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                {m.store_trial_badge({}, { locale })}
              </span>
            {/if}
            {#each offer.badges as badge (badge)}
              <span>{formatStoreOfferBadge(badge, locale)}</span>
            {/each}
          </span>
        {/if}
      </span>
      <span class="ms-auto flex max-w-full flex-col items-end gap-1 text-end tabular-nums">
        {#if formattedPrice}
          <bdi dir="ltr" class="text-base font-semibold leading-relaxed">{formattedPrice}</bdi>
          {#if formattedCompareAt && savingsPercent > 0}
            <span class="flex flex-wrap justify-end gap-1.5 text-xs">
              <s dir="ltr" class="text-muted-foreground">{formattedCompareAt}</s>
              <bdi dir="ltr" class="font-semibold text-primary">−{savingsPercent}%</bdi>
            </span>
          {/if}
        {:else}
          <span class="text-xs text-muted-foreground">
            {isPendingPrice ? m.store_price_pending({}, { locale }) : m.store_unavailable({}, { locale })}
          </span>
        {/if}
      </span>
    </span>
  </label>

  {#if visibleBulkDiscounts.length}
    <div class="flex flex-wrap items-center gap-2 px-3.5 pb-3 text-xs sm:px-4">
      <span class="text-muted-foreground">{m.store_bulk_heading({}, { locale })}</span>
      {#each visibleBulkDiscounts as tier (tier.minQuantity)}
        {@const invalid = clampOrderQuantity(offer, tier.minQuantity) !== tier.minQuantity}
        <button
          type="button"
          disabled={!isAvailable || invalid}
          aria-pressed={activeBulkTier?.minQuantity === tier.minQuantity}
          class="min-h-9 rounded-[var(--radius-control)] border border-border/60 px-2.5 font-medium transition-colors hover:bg-muted aria-pressed:border-primary aria-pressed:bg-primary/10 disabled:opacity-50"
          onclick={() => onSelectBulkQuantity(tier.minQuantity)}
        >
          {formatStoreBulkTier(tier, locale)}
        </button>
      {/each}
      {#if hasStockLimitedBulkTiers && maxOrderQty !== undefined}
        <span class="text-muted-foreground">{m.store_bulk_stock_limit({ count: maxOrderQty }, { locale })}</span>
      {/if}
    </div>
  {/if}
</div>
