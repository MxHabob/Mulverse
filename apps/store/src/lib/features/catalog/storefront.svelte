<script lang="ts">
import { afterNavigate, goto } from "$app/navigation";
import { page } from "$app/state";
import { Button } from "@mulverse/ui/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@mulverse/ui/components/ui/select";
import { Info } from "@mulverse/ui/icons";
import { getApp, getText, starterCatalog } from "@mulverse/catalog";
import type { App } from "@mulverse/catalog";
import type { Component } from "svelte";
import { onMount } from "svelte";
import CategoryIcon from "#lib/components/category-icon.svelte";
import StoreFooter from "#lib/components/store-footer.svelte";
import StoreHeader from "#lib/components/store-header.svelte";
import {
  filterAndSortStoreApps,
  getCategoryCounts,
  getOrbitRows,
  quickPickSlugs,
  type StoreSortKey,
} from "#lib/catalog-helpers.js";
import AppCard from "#lib/features/catalog/app-card.svelte";
import LogoOrbits from "#lib/features/catalog/logo-orbits.svelte";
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

type DetailsSheetComponent = Component<{
  app: App | undefined;
  locale: StoreLocale;
  open?: boolean;
  originSnapshot?: ModalOriginSnapshot | null;
  onRequestOffer: (app: App, subscriptionId: string, quantity: number) => void;
}>;

const categories = [...starterCatalog.categories].sort(
  (left, right) => left.order - right.order,
);
const categoryLookup = new Map(
  categories.map((category) => [category.id, category]),
);
const apps = starterCatalog.apps;
const categoryCounts = getCategoryCounts(apps);
const orbitRows = getOrbitRows(apps);
const quickPicks = quickPickSlugs
  .map((slug) => getApp(slug))
  .filter((entry): entry is App => entry !== undefined);
const typewriterSuggestions = orbitRows.primary.slice(0, 8);
const pageSize = 18;

function resolveCanonicalSlug(slugOrAlias: string | null): string | null {
  if (!slugOrAlias) return null;
  return getApp(slugOrAlias)?.slug ?? null;
}

const initialSlug = resolveCanonicalSlug(page.url.searchParams.get("app"));

let locale = $state<StoreLocale>(getStoreLocale());
let query = $state("");
let selectedCategory = $state("");
let sortKey = $state<StoreSortKey>("featured");
let renderedCount = $state(pageSize);
let selectedSlug = $state(initialSlug);
let sheetOpen = $state(initialSlug !== null);
let originSnapshot = $state<ModalOriginSnapshot | null>(null);
let DetailsSheet = $state.raw<DetailsSheetComponent | null>(null);
let detailsSheetPromise: Promise<DetailsSheetComponent> | undefined;
let previousFilterKey: string | undefined;

const selectedApp = $derived(
  selectedSlug ? getApp(selectedSlug) : undefined,
);
const activeCategory = $derived(
  selectedCategory ? categoryLookup.get(selectedCategory) : undefined,
);
const isFiltering = $derived(Boolean(query.trim() || selectedCategory));
const filteredApps = $derived(
  filterAndSortStoreApps(apps, {
    categoryId: selectedCategory || undefined,
    query,
    sort: sortKey,
    locale,
  }),
);
const visibleApps = $derived(filteredApps.slice(0, renderedCount));

const sortItems = $derived([
  { value: "featured", label: m.store_sort_featured({}, { locale }) },
  { value: "price-asc", label: m.store_sort_price_asc({}, { locale }) },
  { value: "name", label: m.store_sort_name({}, { locale }) },
]);

const sortLabel = $derived(
  sortItems.find((item) => item.value === sortKey)?.label ??
    m.store_sort_featured({}, { locale }),
);

function ensureDetailsSheetLoaded(): void {
  if (DetailsSheet) return;
  if (!detailsSheetPromise) {
    detailsSheetPromise = import(
      "#lib/features/catalog/app-details-sheet.svelte"
    ).then((module) => {
      DetailsSheet = module.default;
      return module.default;
    });
  }
}

$effect(() => {
  if (sheetOpen) {
    ensureDetailsSheetLoaded();
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("mulverse:store-modal", { detail: sheetOpen }),
    );
  }
});

$effect(() => {
  const filterKey = `${selectedCategory}\u0000${query}\u0000${sortKey}`;
  if (filterKey !== previousFilterKey) {
    previousFilterKey = filterKey;
    renderedCount = pageSize;
  }
});

function localized(value: Parameters<typeof getText>[0]): string {
  return getText(value, locale);
}

function clearAppFromUrl(): void {
  if (!page.url.searchParams.has("app")) return;
  const url = new URL(page.url.href);
  url.searchParams.delete("app");
  void goto(`${url.pathname}${url.search}${url.hash}`, {
    reset: false,
    replace: true,
  });
}

$effect(() => {
  const slug = selectedSlug;
  if (sheetOpen && slug && getApp(slug)) {
    if (page.url.searchParams.get("app") !== slug) {
      const url = new URL(page.url.href);
      url.searchParams.set("app", slug);
      void goto(`${url.pathname}${url.search}${url.hash}`, {
        reset: false,
      });
    }
    return;
  }

  if (!sheetOpen) {
    originSnapshot = null;
    clearAppFromUrl();
  }
});

afterNavigate(() => {
  const canonical = resolveCanonicalSlug(page.url.searchParams.get("app"));
  if (canonical !== selectedSlug) {
    selectedSlug = canonical;
    sheetOpen = canonical !== null;
  }
});

onMount(() => {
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
	<title>{m.store_title({}, { locale })}</title>
	<meta name="description" content={m.store_description({}, { locale })} />
</svelte:head>

<div
	class="flex min-h-dvh flex-col bg-transparent text-foreground"
	lang={locale}
	dir={getStoreDirection(locale)}
>
	<StoreHeader onBrandClick={resetFilters} />

	<main id="main-content" class="flex-1">
		<!-- Minimalist Centered Editorial Hero with Subtle Geometric Square Grid -->
		<section class="store-hero-stage pb-8 pt-[calc(var(--store-header-height)+3.25rem)] sm:pb-11 sm:pt-[calc(var(--store-header-height)+4.5rem)] lg:pb-14 lg:pt-[calc(var(--store-header-height)+5.5rem)]">
			<div class="store-container relative z-[1] flex flex-col items-center text-center">
				<h1 class="text-[clamp(2.55rem,7.2vw,5.4rem)] font-medium leading-[1.06] tracking-[var(--tracking-display)] text-foreground rtl:tracking-normal">
					<span class="block">{m.store_heading_line_one({}, { locale })}</span>
					<span class="block font-bold">
						{m.store_heading_line_two({}, { locale })}<span class="text-primary">.</span>
					</span>
				</h1>

				<div class="mt-8 w-full sm:mt-10">
					<TypewriterSearch
						bind:value={query}
						{locale}
						suggestions={typewriterSuggestions}
						paused={sheetOpen}
						onSubmitQuery={submitSearch}
					/>
				</div>
			</div>
		</section>

		<!-- Interactive Dual Opposing Icon Constellation Orbits (pauses cleanly when filtering or modal open) -->
		<LogoOrbits
			primaryRow={orbitRows.primary}
			secondaryRow={orbitRows.secondary}
			{locale}
			collapsed={isFiltering}
			paused={sheetOpen}
			onSelect={openApp}
		/>

		<!-- Creative Mulverse Realms Explorer (Sculpted Duotone Icons — 9-Tile Bento on Desktop, Snap Carousel on Mobile) -->
		<section
			id="store-categories"
			class="store-container scroll-mt-[calc(var(--store-header-height)+1rem)] pt-5 sm:pt-7"
			aria-label={m.store_category_label({}, { locale })}
		>
			<nav
				class="store-rail-fade scrollbar-none -mx-2 overflow-x-auto px-2 pb-1 lg:mx-0 lg:overflow-visible lg:px-0 lg:pb-0"
				aria-label={m.store_category_label({}, { locale })}
			>
				<div class="flex snap-x snap-mandatory gap-2 sm:gap-2.5 lg:grid lg:grid-cols-9">
					<!-- All Realms Tile -->
					<button
						type="button"
						data-cat-id=""
						aria-pressed={selectedCategory === ""}
						style="--realm-accent: var(--primary)"
						onclick={(event) => selectCategory("", event)}
						class={`group/realm relative flex w-[6.6rem] shrink-0 snap-start cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl px-2 py-3 text-center transition-[background-color,transform] duration-200 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:w-[7.25rem] lg:w-auto lg:py-3.5 ${
							selectedCategory === ""
								? "bg-[color-mix(in_srgb,var(--primary)_11%,var(--store-surface-elevated))] text-foreground"
								: "bg-[var(--store-surface-elevated)] text-muted-foreground hover:bg-[var(--store-surface-hover)] hover:text-foreground"
						}`}
					>
						<span class="store-nums absolute end-2.5 top-2 font-mono text-[10px] font-medium opacity-55">
							{apps.length}
						</span>
						<span
							class={`grid size-11 place-items-center rounded-xl transition-[transform,background-color,color,box-shadow] duration-250 ease-out group-hover/realm:-translate-y-0.5 group-hover/realm:scale-105 ${
								selectedCategory === ""
									? "bg-primary text-primary-foreground shadow-[0_10px_24px_-8px_var(--primary)]"
									: "bg-[color-mix(in_oklch,var(--primary)_12%,transparent)] text-primary"
							}`}
						>
							<CategoryIcon categoryId="" size={22} />
						</span>
						<span class="flex min-h-[2rem] w-full items-center justify-center text-[11px] font-semibold leading-[1.25] sm:text-xs lg:block lg:min-h-0 lg:truncate">
							{m.store_all_categories({}, { locale })}
						</span>
						<span
							class={`h-[3px] rounded-full bg-primary transition-all duration-250 ${
								selectedCategory === "" ? "w-6 opacity-100" : "w-0 opacity-0"
							}`}
							aria-hidden="true"
						></span>
					</button>

					<!-- 8 Specialized Store Realms -->
					{#each categories as category (category.id)}
						{@const isSelected = selectedCategory === category.id}
						{@const count = categoryCounts.get(category.id) ?? 0}
						<button
							type="button"
							data-cat-id={category.id}
							aria-pressed={isSelected}
							style={`--realm-accent:${category.accent}`}
							onclick={(event) => selectCategory(category.id, event)}
							class={`group/realm relative flex w-[6.6rem] shrink-0 snap-start cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl px-2 py-3 text-center transition-[background-color,transform] duration-200 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:w-[7.25rem] lg:w-auto lg:py-3.5 ${
								isSelected
									? "bg-[color-mix(in_srgb,var(--realm-accent)_13%,var(--store-surface-elevated))] text-foreground"
									: "bg-[var(--store-surface-elevated)] text-muted-foreground hover:bg-[var(--store-surface-hover)] hover:text-foreground"
							}`}
						>
							<span class="store-nums absolute end-2.5 top-2 font-mono text-[10px] font-medium opacity-55">
								{count}
							</span>
							<span
								class={`grid size-11 place-items-center rounded-xl transition-[transform,background-color,color,box-shadow] duration-250 ease-out group-hover/realm:-translate-y-0.5 group-hover/realm:scale-105 ${
									isSelected
										? "text-white"
										: ""
								}`}
								style={isSelected
									? `background-color:${category.accent};box-shadow:0 10px 24px -8px ${category.accent};`
									: `background-color:color-mix(in oklch, ${category.accent} 14%, transparent);color:${category.accent};`}
							>
								<CategoryIcon categoryId={category.id} size={22} />
							</span>
							<span class="flex min-h-[2rem] w-full items-center justify-center text-[11px] font-semibold leading-[1.25] sm:text-xs lg:block lg:min-h-0 lg:truncate">
								{localized(category.name)}
							</span>
							<span
								class={`h-[3px] rounded-full transition-all duration-250 ${
									isSelected ? "w-6 opacity-100" : "w-0 opacity-0"
								}`}
								style={`background-color:${category.accent};`}
								aria-hidden="true"
							></span>
						</button>
					{/each}
				</div>
			</nav>
		</section>

		<!-- Main Borderless Tonal Catalog Grid -->
		<section
			id="store-apps"
			class="store-container scroll-mt-[calc(var(--store-header-height)+1rem)] pb-12 pt-6 sm:pt-8"
			aria-label={m.store_heading({}, { locale })}
		>
			<!-- Clean Editorial Catalog Header + Sort Controls -->
			<div class="mb-5 flex flex-wrap items-center justify-between gap-3">
				<div class="min-w-0 space-y-0.5">
					<div class="flex flex-wrap items-center gap-2.5">
						<h2 class="text-base font-bold tracking-tight text-foreground sm:text-lg">
							{activeCategory
								? localized(activeCategory.name)
								: m.store_nav_apps({}, { locale })}
						</h2>
						<span class="store-nums rounded-full bg-[var(--store-surface-elevated)] px-2.5 py-0.5 text-xs font-medium text-muted-foreground" aria-live="polite">
							{m.store_results_found({ count: filteredApps.length }, { locale })}
						</span>
						{#if activeCategory}
							<button
								type="button"
								class="cursor-pointer rounded-full px-2.5 py-0.5 text-xs font-medium text-primary transition-opacity hover:opacity-75"
								onclick={() => (selectedCategory = "")}
							>
								{m.store_return_all_realms({}, { locale })}
							</button>
						{/if}
					</div>
					{#if activeCategory?.description}
						<p class="text-xs text-muted-foreground sm:text-sm">
							{localized(activeCategory.description)}
						</p>
					{/if}
				</div>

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
			</div>

			{#if filteredApps.length > 0}
				<div class="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-3.5 lg:grid-cols-3 2xl:grid-cols-4">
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

				{#if visibleApps.length < filteredApps.length}
					<div class="mt-9 flex flex-col items-center gap-3 text-center">
						<p class="store-nums text-xs text-muted-foreground">
							{m.store_showing_progress(
								{ shown: visibleApps.length, total: filteredApps.length },
								{ locale },
							)}
						</p>
						<div class="flex flex-wrap items-center justify-center gap-2">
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
								{m.store_show_all({}, { locale })} ({filteredApps.length})
							</Button>
						</div>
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
		showPlayground
		paused={sheetOpen}
		onSelectApp={openApp}
	/>
</div>

{#if DetailsSheet}
	<DetailsSheet
		bind:open={sheetOpen}
		app={selectedApp}
		{locale}
		{originSnapshot}
		onRequestOffer={openCheckout}
	/>
{/if}
