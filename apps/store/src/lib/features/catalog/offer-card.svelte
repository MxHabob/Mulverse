<script lang="ts">
import { Badge } from "@mulverse/ui/components/ui/badge";
import { Card, CardContent } from "@mulverse/ui/components/ui/card";
import { getText } from "@mulverse/catalog";
import type { AppStatus, Subscription } from "@mulverse/catalog";
import { formatStoreDuration, formatStorePrice } from "#lib/catalog-format.js";
import MarkdownContent from "#lib/components/markdown-content.svelte";
import type { StoreLocale } from "#lib/i18n.js";
import { m } from "#lib/paraglide/messages.js";

type Props = {
  appStatus: AppStatus;
  offer: Subscription;
  locale: StoreLocale;
  selected: boolean;
  onSelect: () => void;
};

let { appStatus, offer, locale, selected, onSelect }: Props = $props();

function localized(value: Parameters<typeof getText>[0]): string {
  return getText(value, locale);
}

function statusLabel(status: Subscription["status"]): string {
  if (appStatus === "coming-soon" || status === "coming-soon") {
    return m.store_coming_soon({}, { locale });
  }
  if (appStatus !== "active" || status === "unavailable") {
    return m.store_unavailable({}, { locale });
  }
  return m.store_available({}, { locale });
}

const isAvailable = $derived(appStatus === "active" && offer.status === "active");
const extraAttributes = $derived(
  (offer.attributes ?? []).filter(
    (attribute) =>
      !["billing-period", "currency", "data-mode"].includes(attribute.id),
  ),
);
</script>

<Card
  class={`rounded-lg border-border/70 bg-background/70 shadow-none ${
    selected ? "border-primary/70 bg-primary/5 ring-1 ring-primary/40" : ""
  }`}
>
  <CardContent class="space-y-3 p-4">
    <div class="flex items-start justify-between gap-4">
      <label class="inline-flex min-w-0 cursor-pointer items-center gap-2 font-semibold">
        <input
          type="radio"
          name="subscription-offer"
          value={offer.id}
          checked={selected}
          onchange={onSelect}
          aria-label={`${m.store_plan_label({}, { locale })}: ${localized(offer.name)}`}
          class="size-4 shrink-0 accent-primary"
        />
        <span>{localized(offer.name)}</span>
      </label>
      {#if !isAvailable}
        <Badge variant="outline" class="shrink-0">{statusLabel(offer.status)}</Badge>
      {/if}
    </div>

    <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <p class="text-lg font-semibold">
        {formatStorePrice(offer.price, locale) ?? m.store_offer_unavailable({}, { locale })}
        {#if offer.compareAtPrice}
          <span class="ms-2 text-xs font-normal text-muted-foreground line-through">
            {formatStorePrice(offer.compareAtPrice, locale)}
          </span>
        {/if}
      </p>
      {#if formatStoreDuration(offer.duration, locale)}
        <p class="text-sm text-muted-foreground">{formatStoreDuration(offer.duration, locale)}</p>
      {/if}
    </div>

    {#if offer.description || extraAttributes.length || offer.details}
      <details class="border-t border-border/70 pt-3 text-sm">
        <summary class="cursor-pointer font-medium">{m.store_offer_details({}, { locale })}</summary>
        <div class="space-y-2">
          {#if offer.description}
            <p class="mt-2 leading-6 text-muted-foreground">{localized(offer.description)}</p>
          {/if}
          {#if extraAttributes.length}
            <dl class="flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground">
              {#each extraAttributes as attribute (attribute.id)}
                <div class="flex gap-1">
                  <dt>{localized(attribute.label)}:</dt>
                  <dd>{localized(attribute.value)}</dd>
                </div>
              {/each}
            </dl>
          {/if}
          {#if offer.details}
            <MarkdownContent content={offer.details} {locale} className="mt-2" hideFirstHeading />
          {/if}
        </div>
      </details>
    {/if}
  </CardContent>
</Card>
