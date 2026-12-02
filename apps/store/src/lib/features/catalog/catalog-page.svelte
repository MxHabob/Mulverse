<script lang="ts">
import { afterNavigate, goto } from "$app/navigation";
import { page } from "$app/state";
import { getApp, getText, starterCatalog } from "@mulverse/catalog";
import type { App } from "@mulverse/catalog";
import { Button } from "@mulverse/ui/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@mulverse/ui/components/ui/select";
import { Info } from "@mulverse/ui/icons";
import type { Component } from "svelte";
import { onMount } from "svelte";
import {
  filterAndSortStoreApps,
  quickPickSlugs,
  type StoreSortKey,
} from "#lib/catalog-helpers.js";
import StoreFooter from "#lib/components/store-footer.svelte";
import StoreHeader from "#lib/components/store-header.svelte";
import AppCard from "#lib/features/catalog/app-card.svelte";
import CategoryDock from "#lib/features/catalog/category-dock.svelte";
import TypewriterSearch from "#lib/features/catalog/typewriter-search.svelte";
import {
  getStoreDirection,
  getStoreLocale,
  STORE_LOCALE_CHANGE_EVENT,
  type StoreLocale,
} from "#lib/i18n.js";
import { pulseMascot } from "#lib/mascot.svelte.js";
import { m } from "#lib/paraglide/messages.js";

type ModalOriginSnapshot = {
  cardRect: { left: number; top: number; width: number; height: number };
  logoRect: { left: number; top: number; width: number; height: number } | null;
};

type DetailsSheetComponent = Component<
  {
    app: App | undefined;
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

const apps = starterCatalog.apps.filter((app) => app.status !== "draft");
const categories = starterCatalog.categories;
const categoryLookup = new Map(
  categories.map((category) => [category.id, category]),
);
const quickPicks = quickPickSlugs
  .map((slug) => getApp(slug))
  .filter((entry): entry is App => entry !== undefined);
const typewriterSuggestions = [
  "chatgpt",
  "codex-astra-api",
  "claude",
  "youtube",
  "spotify",
  "netflix",
  "canva",
  "adobe",
  "nordvpn",
]
  .map((slug) => getApp(slug))
  .filter((entry): entry is App => entry !== undefined);

const pageSize = 18;

let locale = $state<StoreLocale>(getStoreLocale());
let query = $state("");
let selectedCategory = $state("");
let sortKey = $state<StoreSortKey>("featured");
let renderedCount = $state(pageSize);
let selectedSlug = $state<string | undefined>(undefined);
let sheetOpen = $state(false);
let originSnapshot = $state<ModalOriginSnapshot | null>(null);
let DetailsSheet = $state<DetailsSheetComponent | null>(null);
let detailsSheetPromise: Promise<void> | null = null;
let previousFilterKey: string | undefined;

const selectedApp = $derived(
  selectedSlug ? getApp(selectedSlug) : undefined,
);
const filteredApps = $derived(
  filterAndSortStoreApps(apps, {
    categoryId: selectedCategory || undefined,
    query,
    sort: sortKey,
    locale,
  }),
);
const visibleApps = $derived(filteredApps.slice(0, renderedCount));

const sortItems = $derived<Array<{ value: StoreSortKey; label: string }>>([
  { value: "featured", label: m.store_sort_featured({}, { locale }) },
  { value: "price-asc", label: m.store_sort_price_asc({}, { locale }) },
  { value: "name", label: m.store_sort_name({}, { locale }) },
]);

const sortLabel = $derived(
  sortItems.find((item) => item.value === sortKey)?.label ??
    sortItems[0]?.label ??
    "",
);

function localized(value: Parameters<typeof getText>[0]): string {
  return getText(value, locale);
}

function ensureDetailsSheetLoaded(): void {
  if (DetailsSheet || detailsSheetPromise) return;
  detailsSheetPromise = import(
    "#lib/features/catalog/app-details-sheet.svelte"
  ).then((module) => {
    DetailsSheet = module.default;
  });
}

function syncFromUrl(searchParams: Pick<URLSearchParams, "get">): void {
  const categoryParam = searchParams.get("category")?.trim();
  if (categoryParam && categoryLookup.has(categoryParam)) {
    selectedCategory = categoryParam;
  }

  const queryParam = searchParams.get("q");
  if (queryParam !== null) {
    query = queryParam;
  }

  const appSlug = searchParams.get("app")?.trim();
  if (appSlug && getApp(appSlug)) {
    originSnapshot = null;
    ensureDetailsSheetLoaded();
    selectedSlug = appSlug;
    sheetOpen = true;
  }
}

$effect(() => {
  const nextFilterKey = `${selectedCategory}::${query.trim()}::${sortKey}`;
  if (previousFilterKey !== undefined && previousFilterKey !== nextFilterKey) {
    renderedCount = pageSize;
  }
  previousFilterKey = nextFilterKey;
});

$effect(() => {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent("mulverse:store-modal", { detail: sheetOpen }),
  );
  if (!sheetOpen) {
    originSnapshot = null;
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
  const url = new URL("/checkout", page.url.href);
  url.searchParams.set("app", app.slug);
  url.searchParams.set("offer", subscriptionId);
  if (quantity > 1) {
    url.searchParams.set("qty", String(quantity));
  }
  void goto(`${url.pathname}${url.search}`);
}

function selectCategory(categoryId: string, event?: MouseEvent): void {
  selectedCategory = categoryId;
  pulseMascot(360);
  const target = event?.currentTarget;
  if (target instanceof HTMLElement) {
    target.scrollIntoView({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    });
  }
}

function submitSearch(originEl?: HTMLElement | null): void {
  if (filteredApps.length === 1) {
    openApp(filteredApps[0], originEl);
    return;
  }
  const grid = document.getElementById("store-apps");
  grid?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function updateInkOrigin(event: PointerEvent): void {
  const target = event.currentTarget;
  if (!(target instanceof HTMLElement)) return;
  const bounds = target.getBoundingClientRect();
  target.style.setProperty("--ink-x", `${event.clientX - bounds.left}px`);
  target.style.setProperty("--ink-y", `${event.clientY - bounds.top}px`);
}

function resetFilters(): void {
  query = "";
  selectedCategory = "";
  sortKey = "featured";
}
</script>

<svelte:head>
	<title>{m.catalog_title({}, { locale })}</title>
	<meta name="description" content={m.catalog_description({}, { locale })} />
</svelte:head>

<div
	class="flex min-h-dvh flex-col bg-transparent text-foreground"
	lang={locale}
	dir={getStoreDirection(locale)}
>
	<StoreHeader />

	<main id="main-content" class="flex-1">
		<!-- Search Stage -->
		<section class="store-container pt-[calc(var(--store-header-height)+2.25rem)] pb-4 sm:pt-[calc(var(--store-header-height)+3rem)] sm:pb-6">
			<TypewriterSearch
				bind:value={query}
				{locale}
				suggestions={typewriterSuggestions}
				paused={sheetOpen}
				onSubmitQuery={submitSearch}
			/>
		</section>

		<!-- Full Catalog with Fused Mulverse Realm Index -->
		<section
			id="store-apps"
			class="store-container scroll-mt-[calc(var(--store-header-height)+1rem)] pb-14 pt-2 sm:pt-4"
			aria-label={m.store_nav_apps({}, { locale })}
		>
			<CategoryDock
				{categories}
				{selectedCategory}
				{locale}
				onSelect={selectCategory}
			>
				{#snippet sortControl()}
					<Select
						type="single"
						items={sortItems}
						value={sortKey}
						onValueChange={(nextValue) => {
							if (
								nextValue === "featured" ||
								nextValue === "price-asc" ||
								nextValue === "name"
							) {
								sortKey = nextValue;
							}
						}}
					>
						<SelectTrigger
							aria-label={m.store_sort_label({}, { locale })}
							class="!h-9 min-w-[8.75rem] cursor-pointer !rounded-xl !border-0 bg-[var(--store-surface-elevated)] px-3 text-xs font-medium shadow-none hover:bg-[var(--store-surface-hover)]"
						>
							<SelectValue placeholder={sortLabel}>
								{sortLabel}
							</SelectValue>
						</SelectTrigger>
						<SelectContent align="end">
							{#each sortItems as item (item.value)}
								<SelectItem value={item.value} label={item.label} />
							{/each}
						</SelectContent>
					</Select>
				{/snippet}
			</CategoryDock>

			{#if filteredApps.length > 0}
				{#key selectedCategory}
					<div class="store-grid-animate grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-3.5 lg:grid-cols-3 2xl:grid-cols-4">
						{#each visibleApps as app (app.id)}
							{@const category = categoryLookup.get(app.categoryId)}
							<AppCard
								{app}
								categoryName={category ? localized(category.name) : app.categoryId}
								categoryAccent={category?.accent ?? "#4f6ef7"}
								{locale}
								onOpen={openApp}
							/>
						{/each}
					</div>
				{/key}

				{#if visibleApps.length < filteredApps.length}
					<div class="mt-9 flex flex-wrap items-center justify-center gap-2 text-center">
						<Button
							variant="secondary"
							onpointerenter={updateInkOrigin}
							class="mulverse-ink-pill h-10 cursor-pointer rounded-full border-0 bg-[var(--store-surface-elevated)] px-6 text-xs font-medium text-foreground shadow-none"
							onclick={() => {
								renderedCount = Math.min(
									renderedCount + pageSize,
									filteredApps.length,
								);
							}}
						>
							{m.store_load_more({}, { locale })}
						</Button>
						<Button
							variant="ghost"
							class="h-10 cursor-pointer rounded-full px-4 text-xs font-medium text-muted-foreground hover:text-foreground"
							onclick={() => {
								renderedCount = filteredApps.length;
							}}
						>
							{m.store_show_all({}, { locale })}
						</Button>
					</div>
				{/if}
			{:else}
				<div
					class="mx-auto max-w-xl rounded-2xl bg-[var(--store-surface-elevated)] px-6 py-10 text-center"
				>
					<h2 class="text-lg font-semibold text-foreground">
						{m.store_no_results_title({}, { locale })}
					</h2>
					<p class="mt-2 text-sm text-muted-foreground">
						{m.store_no_results_description({}, { locale })}
					</p>

					<div class="mt-5 flex flex-wrap items-center justify-center gap-2">
						{#each quickPicks.slice(0, 4) as app (app.id)}
							<button
								type="button"
								class="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-[var(--canvas)]/75 px-3 text-xs font-medium text-foreground/85 transition-colors hover:bg-[var(--store-surface-hover)] hover:text-foreground"
								onclick={(event) => openApp(app, event.currentTarget)}
							>
								<span dir="auto">{localized(app.name)}</span>
							</button>
						{/each}
					</div>

					<div class="mt-6">
						<Button
							variant="secondary"
							class="h-9 cursor-pointer rounded-full border-0 px-5 text-xs font-medium shadow-none"
							onclick={resetFilters}
						>
							{m.store_clear_filters({}, { locale })}
						</Button>
					</div>
				</div>
			{/if}

			{#if starterCatalog.isDemo !== false}
				<div
					class="mt-10 flex items-start gap-2.5 rounded-2xl bg-[var(--store-surface-subtle)] px-4 py-3 text-xs text-muted-foreground sm:items-center"
				>
					<Info class="mt-0.5 size-4 shrink-0 text-primary sm:mt-0" aria-hidden="true" />
					<p class="leading-5">
						<span class="font-semibold text-foreground">
							{m.store_demo_badge({}, { locale })}:
						</span>
						{" "}
						{m.store_demo_notice({}, { locale })}
					</p>
				</div>
			{/if}
		</section>
	</main>

	<StoreFooter
		{locale}
		{apps}
		showPlayground={false}
		paused={sheetOpen}
		onSelectApp={openApp}
	/>

	{#if DetailsSheet}
		<DetailsSheet
			app={selectedApp}
			{locale}
			bind:open={sheetOpen}
			{originSnapshot}
			onRequestOffer={openCheckout}
		/>
	{/if}
</div>
