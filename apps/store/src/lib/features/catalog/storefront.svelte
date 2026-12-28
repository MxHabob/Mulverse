<script lang="ts">
import { afterNavigate, goto, replaceState } from "$app/navigation";
import { page } from "$app/state";
import {
  getCompareAtSavingsPercent,
  type App,
  type Category,
} from "@mulverse/catalog";
import { ArrowRight } from "@mulverse/ui/icons";
import type { Component } from "svelte";
import { onMount } from "svelte";
import {
  filterAndSortStoreApps,
  findStoreApp,
  getEditorialMostUsedApps,
  getOrbitRows,
  getSearchSuggestionApps,
} from "#lib/catalog-helpers.js";
import CatalogUnavailableNotice from "#lib/components/catalog-unavailable-notice.svelte";
import DealsGridShowcase from "#lib/features/catalog/deals-grid-showcase.svelte";
import EditorialShowcase from "#lib/features/catalog/editorial-showcase.svelte";
import LogoOrbits from "#lib/features/catalog/logo-orbits.svelte";
import TypewriterSearch from "#lib/features/catalog/typewriter-search.svelte";
import {
  getLocalizedStoreHref,
  getStoreDirection,
  getStoreLocale,
  STORE_LOCALE_CHANGE_EVENT,
  type StoreLocale,
} from "#lib/i18n.js";
import { m } from "#lib/paraglide/messages.js";

type ModalOriginSnapshot = {
  cardRect: { left: number; top: number; width: number; height: number };
  logoRect: { left: number; top: number; width: number; height: number } | null;
};

type DetailsSheetComponent = Component<
  {
    app: App | undefined;
    categories?: readonly Category[];
    initialOfferId?: string;
    isPreviewMode?: boolean;
    locale: StoreLocale;
    open?: boolean;
    originSnapshot?: ModalOriginSnapshot | null;
    onRequestOffer: (
      app: App,
      subscriptionId: string,
      quantity: number,
    ) => void;
  },
  Record<string, never>,
  "open"
>;

const apps = $derived(
  ((page.data.apps as readonly App[] | undefined) ?? []).filter(
    (app) => app.status !== "draft",
  ),
);
const categories = $derived(
  (page.data.categories as readonly Category[] | undefined) ?? [],
);
const isPreviewMode = $derived(Boolean(page.data.isPreviewMode));
const isCatalogUnavailable = $derived(
  Boolean(page.data.isCatalogUnavailable) && apps.length === 0,
);
const orbitRows = $derived(getOrbitRows(apps));
const popularAppSlugs = $derived(
  (page.data.popularAppSlugs as readonly string[] | undefined) ?? [],
);
const mostUsedApps = $derived(
  getEditorialMostUsedApps(apps, popularAppSlugs),
);
const typewriterSuggestions = $derived(getSearchSuggestionApps(apps));

let locale = $state<StoreLocale>(getStoreLocale());
const dealShowcaseApps = $derived(
  filterAndSortStoreApps(apps, {
    categories,
    categoryId: "deals",
    sort: "featured",
    locale,
    includeSampleOffers: isPreviewMode,
  }),
);
const activeLaunchDiscount = $derived(
  Math.round(Number(page.data.launchDiscountPercent ?? 0)),
);
const maxStoreDiscount = $derived.by(() => {
  let maxPercent = 0;
  for (const app of apps) {
    for (const offer of app.subscriptions) {
      if (offer.status !== "active") continue;
      const pct = getCompareAtSavingsPercent(offer);
      if (pct > maxPercent) maxPercent = pct;
    }
  }
  return maxPercent;
});
const displayDiscountPercent = $derived(
  activeLaunchDiscount > 0 ? activeLaunchDiscount : maxStoreDiscount,
);
let heroQuery = $state("");
let selectedSlug = $state<string | undefined>(undefined);
let preferredOfferId = $state<string | undefined>(undefined);
let sheetOpen = $state(false);
let originSnapshot = $state<ModalOriginSnapshot | null>(null);
let DetailsSheet = $state<DetailsSheetComponent | null>(null);
let detailsSheetPromise: Promise<void> | null = null;

const selectedApp = $derived(
  selectedSlug ? findStoreApp(apps, selectedSlug) : undefined,
);

function ensureDetailsSheetLoaded(): void {
  if (DetailsSheet || detailsSheetPromise) return;
  detailsSheetPromise = import(
    "#lib/features/catalog/app-details-sheet.svelte"
  ).then((module) => {
    DetailsSheet = module.default;
  });
}

function syncFromUrl(searchParams: Pick<URLSearchParams, "get">): void {
  const appSlug = searchParams.get("app")?.trim();
  const offerId = searchParams.get("offer")?.trim() || undefined;
  if (appSlug && findStoreApp(apps, appSlug)) {
    originSnapshot = null;
    ensureDetailsSheetLoaded();
    preferredOfferId = offerId;
    selectedSlug = appSlug;
    sheetOpen = true;
  }
}

$effect(() => {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent("mulverse:store-modal", { detail: sheetOpen }),
  );
  if (!sheetOpen) {
    originSnapshot = null;
    const url = new URL(window.location.href);
    if (url.searchParams.has("app") || url.searchParams.has("offer")) {
      url.searchParams.delete("app");
      url.searchParams.delete("offer");
      try {
        replaceState(`${url.pathname}${url.search}`, {});
      } catch {
        // ignore if router is not mounted
      }
    }
    const active = document.activeElement;
    if (
      active instanceof HTMLElement &&
      active.closest(
        ".orbit-logo-btn, #store-featured button, #store-deals button",
      )
    ) {
      active.blur();
    }
  }
});

afterNavigate(({ to }) => {
  if (to?.url) syncFromUrl(to.url.searchParams);
});

onMount(() => {
  syncFromUrl(page.url.searchParams);
  const updateLocale = () => {
    locale = getStoreLocale();
  };

  window.addEventListener(STORE_LOCALE_CHANGE_EVENT, updateLocale);

  return () => {
    window.removeEventListener(STORE_LOCALE_CHANGE_EVENT, updateLocale);
    window.dispatchEvent(
      new CustomEvent("mulverse:store-modal", { detail: false }),
    );
  };
});

function toRectBox(rect: DOMRect) {
  return {
    left: rect.left,
    top: rect.top,
    width: rect.width,
    height: rect.height,
  };
}

function openApp(
  app: App,
  originEl?: HTMLElement | null,
  offerId?: string,
): void {
  if (originEl) {
    const logoEl =
      originEl.querySelector<HTMLElement>("[data-app-logo]") ??
      (originEl.matches("[data-app-logo]") ? originEl : null);
    originSnapshot = {
      cardRect: toRectBox(originEl.getBoundingClientRect()),
      logoRect: logoEl ? toRectBox(logoEl.getBoundingClientRect()) : null,
    };
  } else {
    originSnapshot = null;
  }
  ensureDetailsSheetLoaded();
  preferredOfferId = offerId;
  selectedSlug = app.slug;
  sheetOpen = true;
}

function openCheckout(
  app: App,
  subscriptionId: string,
  quantity: number,
): void {
  const search = new URLSearchParams({
    app: app.slug,
    offer: subscriptionId,
  });
  if (quantity > 1) {
    search.set("qty", String(quantity));
  }
  void goto(getLocalizedStoreHref(`/checkout?${search}`, locale));
}

function submitHeroSearch(): void {
  const trimmed = heroQuery.trim();
  if (!trimmed) return;
  const search = new URLSearchParams({ q: trimmed });
  void goto(getLocalizedStoreHref(`/catalog?${search}`, locale));
}
</script>

<div
	class="flex flex-1 flex-col bg-transparent text-foreground"
	lang={locale}
	dir={getStoreDirection(locale)}
>
	<main id="main-content" class="flex-1">
		<!-- Minimalist Centered Editorial Hero -->
		<section class="catalog-intro relative overflow-clip pb-8 pt-[calc(var(--store-header-height)+3.25rem)] sm:pb-11 sm:pt-[calc(var(--store-header-height)+4.5rem)] lg:pb-14 lg:pt-[calc(var(--store-header-height)+5.5rem)]">
			<div class="mx-auto flex w-full flex-col items-center text-center [max-width:min(92rem,calc(100%_-_2_*_var(--layout-margin)))]">
				<h1 class="text-[clamp(2rem,8.5vw,5.4rem)] font-medium leading-[1.08] tracking-[var(--tracking-display)] text-foreground rtl:tracking-normal">
					<span class="block">{m.store_heading_line_one({}, { locale })}</span>
					<span class="block font-bold text-[color:var(--focus-ink)]">
						{m.store_heading_line_two({}, { locale })}
					</span>
				</h1>

				<form
					class="mt-8 w-full sm:mt-10"
					onsubmit={(event) => {
						event.preventDefault();
						submitHeroSearch();
					}}
				>
					<TypewriterSearch
						bind:value={heroQuery}
						{locale}
						suggestions={typewriterSuggestions}
						paused={sheetOpen}
						onSubmitQuery={submitHeroSearch}
					/>
				</form>

				{#if displayDiscountPercent > 0}
					<a
						href={dealShowcaseApps.length > 0
							? "#store-deals"
							: getLocalizedStoreHref("/catalog?category=deals", locale)}
						class="group mt-5 inline-flex flex-wrap items-center justify-center gap-2 text-[13px] font-medium text-foreground/65 no-underline transition-colors hover:text-foreground"
					>
						<span class="size-1.5 rounded-full bg-primary" aria-hidden="true"></span>
						<span class="font-mono text-[12.5px] font-semibold text-[color:var(--focus-ink)]" dir="ltr">
							-{displayDiscountPercent}%
						</span>
						<span>{m.store_deals_section_heading({}, { locale })}</span>
						<span class="text-foreground/30" aria-hidden="true">·</span>
						<span class="underline decoration-border underline-offset-4 transition-colors group-hover:decoration-foreground/60">
							{m.store_deals_explore_all({}, { locale })}
						</span>
						<ArrowRight
							class="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
							aria-hidden="true"
						/>
					</a>
				{/if}
			</div>
		</section>

		{#if isCatalogUnavailable}
			<CatalogUnavailableNotice {locale} />
		{:else}
			<!-- Interactive Dual Opposing Transparent Logo Orbits -->
			<div class="catalog-orbits">
				<LogoOrbits
					primaryRow={orbitRows.primary}
					secondaryRow={orbitRows.secondary}
					{categories}
					{isPreviewMode}
					{locale}
					paused={sheetOpen}
					onSelect={openApp}
				/>
			</div>

			<!-- Editorial Discovery Folio + Special Offers Showcase + Architectural Portal to /catalog -->
			<EditorialShowcase
				apps={mostUsedApps}
				{categories}
				{isPreviewMode}
				{locale}
				showPortal={dealShowcaseApps.length === 0}
				onSelectApp={openApp}
			/>

			{#if dealShowcaseApps.length > 0}
				<DealsGridShowcase
					sectionId="store-deals"
					apps={dealShowcaseApps}
					{categories}
					{isPreviewMode}
					{locale}
					showPortal={true}
					onSelectApp={openApp}
				/>
			{/if}
		{/if}
	</main>

	{#if DetailsSheet}
		<DetailsSheet
			app={selectedApp}
			{categories}
			initialOfferId={preferredOfferId}
			{isPreviewMode}
			{locale}
			bind:open={sheetOpen}
			{originSnapshot}
			onRequestOffer={openCheckout}
		/>
	{/if}
</div>

<style>
	.catalog-intro {
		background: linear-gradient(
			to top,
			var(--structure) 0 min(7svh, 3.5rem),
			transparent min(7svh, 3.5rem)
		);
	}

	.catalog-orbits {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		align-items: center;
		min-height: 29svh;
		background:
			radial-gradient(ellipse 32% 108% at 0% 100%, var(--primary), transparent 88%),
			radial-gradient(ellipse 32% 108% at 100% 100%, var(--primary), transparent 88%),
			var(--structure);
	}
</style>
