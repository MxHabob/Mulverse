<script lang="ts">
import { Badge } from "@mulverse/ui/components/ui/badge";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@mulverse/ui/components/ui/sheet";
import { getText, starterCatalog } from "@mulverse/catalog";
import type { App } from "@mulverse/catalog";
import AppLogo from "#lib/components/app-logo.svelte";
import AppDetails from "#lib/features/catalog/app-details.svelte";
import OfferCard from "#lib/features/catalog/offer-card.svelte";
import type { StoreLocale } from "#lib/i18n.js";
import { m } from "#lib/paraglide/messages.js";

type Props = {
  app: App | undefined;
  locale: StoreLocale;
  open?: boolean;
  onRequestOffer: (app: App, subscriptionId: string) => void;
};

let { app, locale, open = $bindable(false), onRequestOffer }: Props = $props();

const category = $derived(
  app
    ? starterCatalog.categories.find((entry) => entry.id === app.categoryId)
    : undefined,
);
const coverImage = $derived(app?.assets?.images?.[0]);

function localized(value: Parameters<typeof getText>[0]): string {
  return getText(value, locale);
}
</script>

<Sheet bind:open>
  <SheetContent side="start" class="max-w-xl overflow-hidden p-0" showCloseButton={false}>
    {#if app}
      <div class="flex h-full min-h-0 flex-col">
        <div class="relative h-40 shrink-0 bg-muted/50">
          {#if coverImage}
            <img
              src={coverImage.src}
              alt={localized(coverImage.alt)}
              class="size-full object-cover"
              width={coverImage.width}
              height={coverImage.height}
            />
          {/if}
          <div class="absolute inset-0 grid place-items-center bg-background/10">
            <AppLogo
              {app}
              {locale}
              size={64}
              className="size-16 rounded-none object-contain bg-transparent p-0 shadow-none ring-0"
              tile={false}
              decorative
            />
          </div>
          <SheetClose
            class="absolute end-4 top-4 grid size-9 place-items-center rounded-full border border-border/70 bg-background/90 shadow-sm hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={m.store_close_details({}, { locale })}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.75"
              stroke-linecap="round"
              aria-hidden="true"
              class="size-4"
            >
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </SheetClose>
        </div>

        <SheetHeader class="gap-3 border-b border-border/70 px-5 py-5 text-start">
          <div>
            <SheetTitle class="text-start">{localized(app.name)}</SheetTitle>
            <SheetDescription class="mt-1 text-start">
              {localized(app.description)}
            </SheetDescription>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <Badge variant="outline">            {m.store_demo_badge({}, { locale })}</Badge>
            {#if category}
              <Badge variant="secondary">{localized(category.name)}</Badge>
            {/if}
          </div>
        </SheetHeader>

        <div
          data-lenis-prevent
          class="scrollbar-none min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-y-contain p-5"
        >
          {#if app.details}
            <AppDetails details={app.details} {locale} />
          {/if}

          <section class="!p-0" aria-labelledby="store-offers-heading">
            <h2 id="store-offers-heading" class="text-lg font-semibold">
              {m.store_offers_heading({}, { locale })}
            </h2>
            <p class="mt-1 text-xs leading-5 text-muted-foreground">
              {m.store_demo_notice({}, { locale })}
            </p>

            {#if app.subscriptions.length}
              <div class="mt-3 space-y-3">
                {#each app.subscriptions.toSorted((left, right) => left.order - right.order) as offer (offer.id)}
                  <OfferCard
                    {offer}
                    appStatus={app.status}
                    {locale}
                    onRequest={() => onRequestOffer(app, offer.id)}
                  />
                {/each}
              </div>
            {:else}
              <p class="mt-3 rounded-md border border-border/70 p-4 text-sm text-muted-foreground">
                {m.store_no_offers_description({}, { locale })}
              </p>
            {/if}
          </section>
        </div>
      </div>
    {/if}
  </SheetContent>
</Sheet>
