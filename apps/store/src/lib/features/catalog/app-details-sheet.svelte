<script lang="ts">
import { tick } from "svelte";
import { gsap } from "gsap";
import { Flip } from "gsap/Flip";
import { Badge } from "@mulverse/ui/components/ui/badge";
import { Button } from "@mulverse/ui/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@mulverse/ui/components/ui/dialog";
import { getText, starterCatalog } from "@mulverse/catalog";
import type { App } from "@mulverse/catalog";
import AppLogo from "#lib/components/app-logo.svelte";
import OfferCard from "#lib/features/catalog/offer-card.svelte";
import { formatStorePrice } from "#lib/catalog-format.js";
import { getStoreDirection, type StoreLocale } from "#lib/i18n.js";
import { m } from "#lib/paraglide/messages.js";

gsap.registerPlugin(Flip);

type Props = {
  app: App | undefined;
  locale: StoreLocale;
  open?: boolean;
  onRequestOffer: (app: App, subscriptionId: string) => void;
};

let { app, locale, open = $bindable(false), onRequestOffer }: Props = $props();
let selectedOfferId = $state<string | undefined>();
let logoInTitle = $state(false);
let logoFlip: gsap.core.Timeline | undefined;
let scrollContainer: HTMLDivElement | undefined = $state();
let heroLogo: HTMLSpanElement | undefined = $state();
let heroSection: HTMLDivElement | undefined = $state();

const category = $derived(
  app
    ? starterCatalog.categories.find((entry) => entry.id === app.categoryId)
    : undefined,
);
const appAttributes = $derived(
  (app?.attributes ?? []).filter((attribute) => attribute.id !== "category"),
);
const orderedOffers = $derived(
  app?.subscriptions.toSorted((left, right) => left.order - right.order) ?? [],
);
const selectedOffer = $derived(
  orderedOffers.find((offer) => offer.id === selectedOfferId),
);

$effect(() => {
  if (!app) {
    selectedOfferId = undefined;
    return;
  }

  const defaultOffer =
    orderedOffers.find((offer) => offer.status === "active") ?? orderedOffers[0];
  selectedOfferId = defaultOffer?.id;
});

$effect(() => {
  if (!open || !app) {
    logoFlip?.kill();
    logoInTitle = false;
    return;
  }

  logoInTitle = false;
  let cancelled = false;
  let detachScrollListener: (() => void) | undefined;

  async function setupScrollTransition() {
    await tick();
    if (cancelled || !scrollContainer || !heroLogo || !heroSection) return;

    const container = scrollContainer;
    const heroHeight = heroSection.offsetHeight;
    const source = heroLogo;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const state = reduceMotion ? undefined : Flip.getState(source);

    logoInTitle = true;
    await tick();
    if (cancelled || !state) return;

    logoFlip = Flip.from(state, {
      paused: true,
      duration: 1,
      ease: "none",
      absolute: true,
      scale: true,
    });

    const updateLogoPosition = () => {
      const progress = gsap.utils.clamp(
        0,
        1,
        container.scrollTop / heroHeight,
      );
      logoFlip?.progress(progress);
    };
    updateLogoPosition();
    const handleScroll = () => updateLogoPosition();
    container.addEventListener("scroll", handleScroll, { passive: true });
    detachScrollListener = () =>
      container.removeEventListener("scroll", handleScroll);
  }

  void setupScrollTransition();
  return () => {
    cancelled = true;
    detachScrollListener?.();
    logoFlip?.kill();
  };
});

function localized(value: Parameters<typeof getText>[0]): string {
  return getText(value, locale);
}
</script>

<Dialog bind:open>
  <DialogContent
    dir={getStoreDirection(locale)}
    class="flex h-dvh max-h-dvh w-full max-w-none flex-col gap-0 overflow-hidden rounded-none border-0 bg-background p-0 sm:h-[88dvh] sm:max-h-[88dvh] sm:w-[calc(100%-2rem)] sm:max-w-[480px] sm:rounded-xl sm:border sm:p-0"
    showCloseButton={false}
  >
    {#if app}
      <DialogClose
        class="absolute left-4 top-4 z-20 grid size-10 place-items-center rounded-md border border-border/70 bg-background/90 shadow-sm hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
      </DialogClose>
      <div class="flex h-full min-h-0 flex-col text-start">
        <div
          data-lenis-prevent
          bind:this={scrollContainer}
          class="scrollbar-none min-h-0 flex-1 overflow-y-auto overscroll-y-contain"
        >
          <div
            bind:this={heroSection}
            class="relative grid h-48 place-items-center border-b border-border/70 bg-muted/20"
          >
            {#if !logoInTitle}
              <span bind:this={heroLogo} data-flip-id={`${app.slug}-app-logo`}>
                <AppLogo {app} {locale} size={112} decorative />
              </span>
            {/if}
          </div>

          <DialogHeader class="sticky top-0 z-10 gap-0 border-b border-border/70 bg-background px-5 py-5 text-start shadow-sm sm:px-6">
            <div class="flex items-start justify-between gap-3">
              <div class="flex min-w-0 items-center gap-3">
                {#if logoInTitle}
                  <span
                    data-flip-id={`${app.slug}-app-logo`}
                    class="grid size-10 shrink-0 place-items-center"
                  >
                    <AppLogo {app} {locale} size={40} decorative />
                  </span>
                {/if}
                <DialogTitle class="min-w-0 text-start text-xl font-bold leading-tight sm:text-2xl">
                  {localized(app.name)}
                </DialogTitle>
              </div>
              {#if category}
                <Badge variant="secondary" class="shrink-0">
                  {localized(category.name)}
                </Badge>
              {/if}
            </div>
            <DialogDescription class="mt-2 text-start leading-6">
              {localized(app.description)}
            </DialogDescription>
          </DialogHeader>

          <div class="space-y-5 px-5 py-4 text-start sm:px-6">
          {#if appAttributes.length}
            <section aria-label={m.store_app_details({}, { locale })}>
              <dl class="flex flex-wrap gap-x-5 gap-y-2 text-sm">
                {#each appAttributes as attribute (attribute.id)}
                  <div class="flex items-center gap-2">
                    <dt class="text-muted-foreground">
                      {localized(attribute.label)}
                    </dt>
                    <dd class="font-medium">{localized(attribute.value)}</dd>
                  </div>
                {/each}
              </dl>
            </section>
          {/if}

          <section aria-labelledby="store-offers-heading">
            <h2 id="store-offers-heading" class="text-lg font-semibold">
              {m.store_offers_heading({}, { locale })}
            </h2>
            <p class="mt-1 text-xs leading-5 text-muted-foreground">
              {m.store_demo_notice({}, { locale })}
            </p>

            {#if orderedOffers.length}
              <div role="radiogroup" aria-labelledby="store-offers-heading" class="mt-3 space-y-3">
                {#each orderedOffers as offer (offer.id)}
                  <OfferCard
                    {offer}
                    appStatus={app.status}
                    {locale}
                    selected={selectedOffer?.id === offer.id}
                    onSelect={() => (selectedOfferId = offer.id)}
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

        <div class="shrink-0 border-t border-border/70 bg-background px-5 py-4 sm:px-6">
          <Button
            class="h-12 w-full"
            disabled={
              !selectedOffer ||
              app.status !== "active" ||
              selectedOffer.status !== "active" ||
              !formatStorePrice(selectedOffer.price, locale)
            }
            onclick={() => {
              if (selectedOffer) onRequestOffer(app, selectedOffer.id);
            }}
          >
            {m.store_request_offer({}, { locale })}
          </Button>
        </div>
      </div>
    {/if}
  </DialogContent>
</Dialog>
