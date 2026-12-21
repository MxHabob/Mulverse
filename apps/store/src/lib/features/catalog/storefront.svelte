<script lang="ts">
import { afterNavigate, goto } from "$app/navigation";
import { page } from "$app/state";
import type { App, Category } from "@mulverse/catalog";
import type { Component } from "svelte";
import { onMount } from "svelte";
import {
  editorialMostUsedSlugs,
  filterAndSortStoreApps,
  findStoreApp,
  getEditorialMostUsedApps,
  getOrbitRows,
} from "#lib/catalog-helpers.js";
import CatalogUnavailableNotice from "#lib/components/catalog-unavailable-notice.svelte";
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
const mostUsedApps = $derived(getEditorialMostUsedApps(apps));
const typewriterSuggestions = $derived(
  editorialMostUsedSlugs
    .map((slug) => findStoreApp(apps, slug))
    .filter((entry): entry is App => entry !== undefined),
);

let locale = $state<StoreLocale>(getStoreLocale());
const dealShowcaseApps = $derived(
  filterAndSortStoreApps(apps, {
    categories,
    categoryId: "deals",
    sort: "featured",
    locale,
    includeSampleOffers: isPreviewMode,
  }).slice(0, 10),
);
let heroQuery = $state("");
let selectedSlug = $state<string | undefined>(undefined);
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
  if (appSlug && findStoreApp(apps, appSlug)) {
    originSnapshot = null;
    ensureDetailsSheetLoaded();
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
    const active = document.activeElement;
    if (
      active instanceof HTMLElement &&
      active.closest(".orbit-logo-btn, #store-featured button, #store-deals button")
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

function openApp(app: App, originEl?: HTMLElement | null): void {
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
		<section class="relative overflow-clip pb-8 pt-[calc(var(--store-header-height)+3.25rem)] sm:pb-11 sm:pt-[calc(var(--store-header-height)+4.5rem)] lg:pb-14 lg:pt-[calc(var(--store-header-height)+5.5rem)]">
			<div class="mx-auto flex w-full flex-col items-center text-center [max-width:min(92rem,calc(100%_-_2_*_var(--layout-margin)))]">
				<h1 class="text-[clamp(2.55rem,7.2vw,5.4rem)] font-medium leading-[1.06] tracking-[var(--tracking-display)] text-foreground rtl:tracking-normal">
					<span class="block">{m.store_heading_line_one({}, { locale })}</span>
					<span class="block font-bold">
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
			</div>
		</section>

		{#if isCatalogUnavailable}
			<CatalogUnavailableNotice {locale} />
		{:else}
			<!-- Interactive Dual Opposing Transparent Logo Orbits -->
			<LogoOrbits
				primaryRow={orbitRows.primary}
				secondaryRow={orbitRows.secondary}
				{categories}
				{isPreviewMode}
				{locale}
				paused={sheetOpen}
				onSelect={openApp}
			/>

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
				<EditorialShowcase
					sectionId="store-deals"
					apps={dealShowcaseApps}
					{categories}
					{isPreviewMode}
					{locale}
					heading={m.store_deals_section_heading({}, { locale })}
					subtitle={m.store_deals_category_description({}, { locale })}
					highlightText={m.store_deals_highlight({}, { locale })}
					ctaHref={getLocalizedStoreHref("/catalog?category=deals", locale)}
					ctaLabel={m.store_deals_explore_all({}, { locale })}
					showDealBadges={true}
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
			{isPreviewMode}
			{locale}
			bind:open={sheetOpen}
			{originSnapshot}
			onRequestOffer={openCheckout}
		/>
	{/if}
</div>
