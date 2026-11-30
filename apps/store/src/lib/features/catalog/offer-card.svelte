<script lang="ts">
import { Badge } from "@mulverse/ui/components/ui/badge";
import { Button } from "@mulverse/ui/components/ui/button";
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
  onRequest: () => void;
};

let { appStatus, offer, locale, onRequest }: Props = $props();

function localized(value: Parameters<typeof getText>[0]): string {
  return getText(value, locale);
}

function statusLabel(status: Subscription["status"]): string {
  if (status === "active") return m.store_available({}, { locale });
  if (status === "coming-soon") return m.store_coming_soon({}, { locale });
  return m.store_unavailable({}, { locale });
}
</script>

<Card class="rounded-md border-border/70 bg-background/70 shadow-none">
  <CardContent class="space-y-3 p-4">
    <div class="flex items-start justify-between gap-4">
      <div>
        <h3 class="font-medium">{localized(offer.name)}</h3>
        {#if offer.description}
          <p class="mt-1 text-sm leading-6 text-muted-foreground">
            {localized(offer.description)}
          </p>
        {/if}
      </div>
      <Badge variant={offer.status === "active" ? "default" : "outline"}>
        {statusLabel(offer.status)}
      </Badge>
    </div>

    {#if offer.details}
      <details class="border-t border-border/70 pt-3 text-sm">
        <summary class="cursor-pointer font-medium">{m.store_offer_details({}, { locale })}</summary>
        <MarkdownContent content={offer.details} {locale} className="mt-2" />
      </details>
    {/if}

    <div class="flex flex-wrap items-end justify-between gap-3 border-t border-border/70 pt-3">
      <div class="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {#if formatStoreDuration(offer.duration, locale)}
          <span>
            {m.checkout_duration({}, { locale })}: {formatStoreDuration(offer.duration, locale)}
          </span>
        {/if}
        <span class="font-semibold">
          {formatStorePrice(offer.price, locale) ?? m.store_offer_unavailable({}, { locale })}
        </span>
        {#if offer.compareAtPrice}
          <span class="text-muted-foreground line-through">
            {formatStorePrice(offer.compareAtPrice, locale)}
          </span>
        {/if}
      </div>
      <Button
        size="sm"
        disabled={
          appStatus !== "active" ||
          offer.status !== "active" ||
          !formatStorePrice(offer.price, locale)
        }
        onclick={onRequest}
      >
        {m.store_request_offer({}, { locale })}
      </Button>
    </div>
    {#if appStatus !== "active" || offer.status !== "active"}
      <p class="text-xs text-muted-foreground">{m.store_offer_unavailable({}, { locale })}</p>
    {/if}
  </CardContent>
</Card>
