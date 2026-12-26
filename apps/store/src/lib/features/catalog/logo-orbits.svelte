<script lang="ts">
import { page } from "$app/state";
import { getText } from "@mulverse/catalog";
import type { App, Category } from "@mulverse/catalog";
import { onMount } from "svelte";
import { formatStorePrice } from "#lib/catalog-format.js";
import { getAppMetrics } from "#lib/catalog-helpers.js";
import AppLogo from "#lib/components/app-logo.svelte";
import {
  type CurrencyPriceMatrix,
  getStoreCurrency,
  resolveOfferPricesForCurrency,
  type StoreDisplayFxRates,
} from "#lib/currency.svelte.js";
import type { StoreLocale } from "#lib/i18n.js";
import { setMascotMood } from "#lib/mascot.svelte.js";
import { m } from "#lib/paraglide/messages.js";

type Props = {
  primaryRow: readonly App[];
  secondaryRow: readonly App[];
  categories?: readonly Category[];
  isPreviewMode?: boolean;
  locale: StoreLocale;
  collapsed?: boolean;
  paused?: boolean;
  onSelect: (app: App, originEl?: HTMLElement | null) => void;
};

let {
  primaryRow,
  secondaryRow,
  categories,
  isPreviewMode = false,
  locale,
  collapsed = false,
  paused = false,
  onSelect,
}: Props = $props();

let sectionEl = $state<HTMLElement | null>(null);
let previewApp = $state<App | null>(null);
let inViewport = $state(true);
let tabHidden = $state(false);
let isWideViewport = $state(true);

const activePrimaryRow = $derived(
  isWideViewport ? primaryRow.slice(0, 64) : primaryRow.slice(0, 28),
);
const activeSecondaryRow = $derived(
  isWideViewport ? secondaryRow.slice(0, 64) : secondaryRow.slice(0, 28),
);
const primaryOrbitDuration = $derived(
  Math.max(46, Math.round(activePrimaryRow.length * 2.15)),
);
const secondaryOrbitDuration = $derived(
  Math.max(52, Math.round(activeSecondaryRow.length * 2.25)),
);
const isPaused = $derived(collapsed || paused || !inViewport || tabHidden);

$effect(() => {
  if (paused || collapsed) {
    previewApp = null;
  } else if (typeof document !== "undefined") {
    const active = document.activeElement;
    if (active instanceof HTMLElement && active.closest(".orbit-logo-btn")) {
      active.blur();
    }
    previewApp = null;
  }
});

const activeCurrency = $derived(
  getStoreCurrency(page.data.visitorCurrency as string | undefined),
);
const fxRates = $derived(page.data.fxRates as StoreDisplayFxRates | undefined);
const currencyMatrix = $derived(
  page.data.currencyMatrix as CurrencyPriceMatrix | undefined,
);
const previewMetrics = $derived(
  previewApp
    ? getAppMetrics(previewApp, {
        categories,
        includeSampleOffers: isPreviewMode,
      })
    : undefined,
);
const previewPrice = $derived(
  previewApp && previewMetrics?.startingOffer
    ? formatStorePrice(
        resolveOfferPricesForCurrency({
          appId: previewApp.id,
          offer: previewMetrics.startingOffer,
          targetCurrency: activeCurrency,
          matrix: currencyMatrix,
          fxRates,
        }).price,
        locale,
      )
    : undefined,
);

onMount(() => {
  const media = window.matchMedia("(min-width: 640px)");
  const syncMedia = () => {
    isWideViewport = media.matches;
  };
  syncMedia();
  media.addEventListener("change", syncMedia);

  const syncVisibility = () => {
    tabHidden = document.hidden;
  };
  syncVisibility();
  document.addEventListener("visibilitychange", syncVisibility);

  let observer: IntersectionObserver | undefined;
  if (typeof IntersectionObserver !== "undefined" && sectionEl) {
    observer = new IntersectionObserver(
      (entries) => {
        inViewport = entries.some((entry) => entry.isIntersecting);
      },
      { rootMargin: "80px 0px" },
    );
    observer.observe(sectionEl);
  }

  return () => {
    media.removeEventListener("change", syncMedia);
    document.removeEventListener("visibilitychange", syncVisibility);
    observer?.disconnect();
  };
});

function handleEnter(app: App): void {
  previewApp = app;
  setMascotMood("wink");
}

function handleLeave(): void {
  previewApp = null;
  setMascotMood("idle");
}
</script>

{#snippet orbitTile(app: App, duplicate: boolean)}
	{@const name = getText(app.name, locale)}
	{@const metrics = getAppMetrics(app, { categories, includeSampleOffers: isPreviewMode })}
	<button
		type="button"
		tabindex={duplicate ? -1 : 0}
		aria-hidden={duplicate ? "true" : undefined}
		aria-label={duplicate ? undefined : `${m.store_open_details({}, { locale })} ${name}`}
		style={`--orbit-accent:${metrics.accentColor}`}
		class="orbit-logo-btn group relative grid size-14 shrink-0 cursor-pointer place-items-center rounded-xl bg-transparent transition-[transform,opacity] duration-250 ease-out hover:z-10 hover:-translate-y-1.5 hover:scale-[1.14] active:scale-95 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:size-[3.85rem]"
		onpointerenter={() => handleEnter(app)}
		onpointerleave={handleLeave}
		onfocus={() => handleEnter(app)}
		onblur={handleLeave}
		onclick={(event) => onSelect(app, event.currentTarget)}
	>
		<span class="orbit-logo-glyph relative z-[1] grid place-items-center transition-[filter] duration-250 ease-out">
			<AppLogo {app} {locale} size={44} framed={false} decorative />
		</span>
	</button>
{/snippet}

<section
	bind:this={sectionEl}
	inert={collapsed}
	aria-hidden={collapsed ? "true" : undefined}
	data-orbit-paused={isPaused ? "true" : undefined}
	class={`relative bg-transparent [contain:layout_style] ${
		collapsed
			? "pointer-events-none h-0 overflow-hidden py-0 opacity-0 [content-visibility:hidden]"
			: "pb-5 pt-2 sm:pb-6 sm:pt-3"
	}`}
	aria-label={m.store_orbits_label({}, { locale })}
>
	{#if previewApp}
		<div
			class="pointer-events-none absolute -top-2 left-1/2 z-20 hidden -translate-x-1/2 -translate-y-full items-center gap-2 rounded-full bg-card/95 px-3 py-1 text-xs backdrop-blur-sm sm:inline-flex"
			aria-live="polite"
		>
			<span class="font-semibold text-foreground" dir="auto">
				{getText(previewApp.name, locale)}
			</span>
			{#if previewPrice}
				<span class="text-muted-foreground/60">·</span>
				<span class="tabular-nums lining-nums text-muted-foreground">
					{m.store_starts_from({}, { locale })} <bdi dir="ltr">{previewPrice}</bdi>
				</span>
			{/if}
		</div>
	{/if}

	<div
		class="mx-auto w-full max-w-[96rem] mask-[linear-gradient(90deg,transparent_0%,black_7%,black_93%,transparent_100%)] space-y-2.5 overflow-hidden sm:space-y-3"
		dir="ltr"
	>
		<div class="store-orbit-row overflow-hidden py-1">
			<div class="store-orbit-track flex w-max" style={`--orbit-duration: ${primaryOrbitDuration}s`}>
				<div class="flex shrink-0 items-center gap-2.5 pe-2.5 sm:gap-3 sm:pe-3">
					{#each activePrimaryRow as app (app.id)}
						{@render orbitTile(app, false)}
					{/each}
				</div>
				<div
					class="store-orbit-duplicate flex shrink-0 items-center gap-2.5 pe-2.5 sm:gap-3 sm:pe-3"
					aria-hidden="true"
				>
					{#each activePrimaryRow as app (`dup-1-${app.id}`)}
						{@render orbitTile(app, true)}
					{/each}
				</div>
			</div>
		</div>

		{#if activeSecondaryRow.length > 0}
			<div class="store-orbit-row overflow-hidden py-1">
				<div
					class="store-orbit-track flex w-max"
					data-direction="reverse"
					style={`--orbit-duration: ${secondaryOrbitDuration}s`}
				>
					<div class="flex shrink-0 items-center gap-2.5 pe-2.5 sm:gap-3 sm:pe-3">
						{#each activeSecondaryRow as app (app.id)}
							{@render orbitTile(app, false)}
						{/each}
					</div>
					<div
						class="store-orbit-duplicate flex shrink-0 items-center gap-2.5 pe-2.5 sm:gap-3 sm:pe-3"
						aria-hidden="true"
					>
						{#each activeSecondaryRow as app (`dup-2-${app.id}`)}
							{@render orbitTile(app, true)}
						{/each}
					</div>
				</div>
			</div>
		{/if}
	</div>
</section>

<style>
	.orbit-logo-btn:hover .orbit-logo-glyph,
	.orbit-logo-btn:focus-visible .orbit-logo-glyph {
		filter: drop-shadow(
			0 8px 14px color-mix(in oklch, var(--orbit-accent, var(--primary)) 30%, transparent)
		);
	}

	:global(.store-orbit-row:has(.orbit-logo-btn:hover)) .orbit-logo-btn:not(:hover) {
		opacity: 0.45;
		transform: scale(0.95);
	}

	@media (prefers-reduced-motion: reduce) {
		.orbit-logo-btn,
		.orbit-logo-glyph {
			transition: none !important;
		}

		:global(.store-orbit-row:has(.orbit-logo-btn:hover)) .orbit-logo-btn:not(:hover) {
			transform: none;
		}
	}
</style>
