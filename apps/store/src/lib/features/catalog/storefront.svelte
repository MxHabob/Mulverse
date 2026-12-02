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
import { Check, Info } from "@mulverse/ui/icons";
import { getApp, getText, starterCatalog } from "@mulverse/catalog";
import type { App } from "@mulverse/catalog";
import type { Component } from "svelte";
import { onMount, tick } from "svelte";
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

// GPU-composited sliding baseline laser indicator for Realms Dock
let categoryInnerEl = $state<HTMLDivElement | null>(null);
let indicatorStyle = $state("");
let indicatorReady = $state(false);

const selectedApp = $derived(
  selectedSlug ? getApp(selectedSlug) : undefined,
);
const activeCategory = $derived(
  selectedCategory ? categoryLookup.get(selectedCategory) : undefined,
);
const activeRealmAccent = $derived(activeCategory?.accent ?? "var(--primary)");
const activeRealmOrderIndex = $derived(
  activeCategory
    ? String(categories.findIndex((c) => c.id === activeCategory.id) + 1).padStart(2, "0")
    : "00",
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

function updateCategoryIndicator(): void {
  if (!categoryInnerEl) return;
  const activeBtn = categoryInnerEl.querySelector<HTMLButtonElement>(
    `button[data-cat-id="${selectedCategory}"]`,
  );
  if (!activeBtn) {
    indicatorReady = false;
    return;
  }
  const containerRect = categoryInnerEl.getBoundingClientRect();
  const btnRect = activeBtn.getBoundingClientRect();
  const left = btnRect.left - containerRect.left;
  indicatorStyle = `transform:translate3d(${left}px,0,0);width:${btnRect.width}px;`;
  indicatorReady = true;
}

$effect(() => {
  void selectedCategory;
  void locale;
  void tick().then(() => {
    updateCategoryIndicator();
  });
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
  const onResize = () => updateCategoryIndicator();

  window.addEventListener(STORE_LOCALE_CHANGE_EVENT, updateLocale);
  window.addEventListener("resize", onResize, { passive: true });
  void document.fonts?.ready.then(updateCategoryIndicator);
  updateCategoryIndicator();

  return () => {
    window.removeEventListener(STORE_LOCALE_CHANGE_EVENT, updateLocale);
    window.removeEventListener("resize", onResize);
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

function formatIndexCount(count: number): string {
  return String(count).padStart(2, "0");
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
		<!-- Editorial Access Universe Hero -->
		<section class="store-container pb-7 pt-8 sm:pb-10 sm:pt-12 lg:pb-12 lg:pt-14">
			<div class="grid grid-cols-1 items-end gap-6 lg:grid-cols-12 lg:gap-10">
				<div class="space-y-4 lg:col-span-7">
					<div class="flex flex-wrap items-center gap-2">
						<span
							class="inline-flex items-center gap-2 rounded-full border border-[var(--store-hairline-strong)] bg-[var(--store-surface-elevated)] px-3 py-1 text-xs font-medium text-foreground/90 shadow-[var(--store-specular)]"
						>
							<span class="size-1.5 rounded-full bg-primary" aria-hidden="true"></span>
							<span>{m.store_hero_eyebrow({}, { locale })}</span>
						</span>
						<span
							class="store-nums inline-flex items-center rounded-full border border-[var(--store-hairline)] bg-[var(--store-surface-subtle)] px-2.5 py-1 text-[11px] font-medium text-muted-foreground"
						>
							{m.store_results_found({ count: formatIndexCount(apps.length) }, { locale })}
						</span>
					</div>

					<h1 class="text-[clamp(2.15rem,6.6vw,4.35rem)] font-medium leading-[1.08] tracking-tight text-foreground rtl:tracking-normal">
						<span class="block">{m.store_heading_line_one({}, { locale })}</span>
						<span class="block font-bold">
							{m.store_heading_line_two({}, { locale })}<span class="text-primary">.</span>
						</span>
					</h1>
				</div>

				<div class="space-y-4 lg:col-span-5 lg:pb-1.5">
					<p class="max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
						{m.store_hero_lead({}, { locale })}
					</p>

					<ul class="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-foreground/85">
						<li class="inline-flex items-center gap-1.5">
							<Check class="size-3.5 text-[var(--store-verified)]" aria-hidden="true" />
							<span>{m.store_trust_clarity({}, { locale })}</span>
						</li>
						<li class="inline-flex items-center gap-1.5">
							<Check class="size-3.5 text-[var(--store-verified)]" aria-hidden="true" />
							<span>{m.store_trust_compare({}, { locale })}</span>
						</li>
						<li class="inline-flex items-center gap-1.5">
							<Check class="size-3.5 text-primary" aria-hidden="true" />
							<span class="store-nums">
								{m.store_trust_curated({ count: apps.length, realms: categories.length }, { locale })}
							</span>
						</li>
					</ul>
				</div>
			</div>

			<div class="mt-7 sm:mt-9">
				<TypewriterSearch
					bind:value={query}
					{locale}
					suggestions={typewriterSuggestions}
					{quickPicks}
					paused={sheetOpen}
					onPickApp={openApp}
					onSubmitQuery={submitSearch}
				/>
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

		<!-- Sticky Architectural Mulverse Realms Dock (Bespoke Icons + Sliding Laser Beam, zero colored-dot capsules) -->
		<div
			id="store-categories"
			class="sticky top-[var(--store-header-height)] z-30 scroll-mt-[var(--store-header-height)] border-b border-[var(--store-hairline)] bg-[color-mix(in_oklch,var(--store-surface)_92%,transparent)] shadow-[var(--store-specular)] backdrop-blur-md [contain:layout_style]"
		>
			<div class="store-container flex flex-col gap-2.5 py-2.5 xl:flex-row xl:items-center xl:justify-between xl:gap-4">
				<nav
					class="store-rail-fade scrollbar-none -mx-1 min-w-0 overflow-x-auto px-1 py-0.5 xl:overflow-visible"
					aria-label={m.store_category_label({}, { locale })}
				>
					<div
						bind:this={categoryInnerEl}
						class="relative inline-flex w-max items-stretch divide-x divide-[var(--store-hairline)] overflow-hidden rounded-xl border border-[var(--store-hairline-strong)] bg-[var(--store-surface-elevated)] shadow-[var(--store-specular)] rtl:divide-x-reverse"
					>
						{#if indicatorReady}
							<span
								class="pointer-events-none absolute bottom-0 left-0 z-20 h-[2.5px] rounded-full transition-[transform,width,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
								style={`${indicatorStyle}background-color:${activeRealmAccent};`}
								aria-hidden="true"
							></span>
						{/if}

						<button
							type="button"
							data-cat-id=""
							aria-pressed={selectedCategory === ""}
							onclick={(event) => selectCategory("", event)}
							class={`group/realm relative flex h-9.5 shrink-0 cursor-pointer items-center gap-1.5 px-3 text-xs font-medium transition-colors duration-200 focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary ${
								selectedCategory === ""
									? "bg-[color-mix(in_srgb,var(--primary)_9%,var(--store-surface-elevated))] text-foreground"
									: "text-muted-foreground hover:bg-[var(--store-surface-hover)] hover:text-foreground"
							}`}
						>
							<span class={`inline-flex transition-transform duration-200 group-hover/realm:scale-110 ${selectedCategory === "" ? "text-primary" : "text-muted-foreground group-hover/realm:text-foreground"}`}>
								<CategoryIcon categoryId="" size={14} />
							</span>
							<span class="whitespace-nowrap">{m.store_all_categories({}, { locale })}</span>
							<span class="store-nums font-mono text-[10px] opacity-65">
								{apps.length}
							</span>
						</button>

						{#each categories as category (category.id)}
							{@const isSelected = selectedCategory === category.id}
							{@const count = categoryCounts.get(category.id) ?? 0}
							<button
								type="button"
								data-cat-id={category.id}
								aria-pressed={isSelected}
								style={`--realm-accent:${category.accent}`}
								onclick={(event) => selectCategory(category.id, event)}
								class={`group/realm relative flex h-9.5 shrink-0 cursor-pointer items-center gap-1.5 px-2.5 text-xs font-medium transition-colors duration-200 focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary ${
									isSelected
										? "bg-[color-mix(in_srgb,var(--realm-accent)_10%,var(--store-surface-elevated))] text-foreground"
										: "text-muted-foreground hover:bg-[var(--store-surface-hover)] hover:text-foreground"
								}`}
							>
								<span
									class="inline-flex transition-[color,transform] duration-200 group-hover/realm:scale-110 group-hover/realm:text-[var(--realm-accent)]"
									style={isSelected ? `color:${category.accent}` : undefined}
								>
									<CategoryIcon categoryId={category.id} size={14} />
								</span>
								<span class="whitespace-nowrap">{localized(category.name)}</span>
								<span class="store-nums font-mono text-[10px] opacity-60">
									{count}
								</span>
							</button>
						{/each}
					</div>
				</nav>

				<div class="flex shrink-0 items-center justify-between gap-3 border-t border-[var(--store-hairline)] pt-2 xl:border-t-0 xl:pt-0">
					<p class="store-nums text-xs font-medium text-muted-foreground" aria-live="polite">
						{m.store_results_found({ count: filteredApps.length }, { locale })}
					</p>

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
							class="!h-9 min-w-[8.75rem] cursor-pointer !rounded-xl border-[var(--store-hairline-strong)] bg-[var(--store-surface-elevated)] px-3 text-xs font-medium shadow-none"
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
			</div>
		</div>

		<!-- Main Architectural Catalog Matrix -->
		<section
			id="store-apps"
			class="store-container scroll-mt-36 pb-16 pt-6 sm:pt-8"
			aria-label={m.store_heading({}, { locale })}
		>
			{#if activeCategory}
				<div
					style={`--realm-accent:${activeCategory.accent}`}
					class="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--store-hairline-strong)] bg-[var(--store-surface-elevated)] px-5 py-4 shadow-[var(--store-specular)]"
				>
					<div class="flex items-center gap-3.5">
						<span
							class="grid size-10 shrink-0 place-items-center rounded-xl border border-[color-mix(in_oklch,var(--realm-accent)_35%,transparent)] bg-[color-mix(in_oklch,var(--realm-accent)_12%,transparent)]"
							style={`color:${activeCategory.accent}`}
						>
							<CategoryIcon categoryId={activeCategory.id} size={20} />
						</span>
						<div class="space-y-0.5">
							<div class="flex items-center gap-2">
								<span class="store-nums font-mono text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
									{m.store_realm_badge({ index: activeRealmOrderIndex }, { locale })}
								</span>
								<h2 class="text-base font-bold tracking-tight sm:text-lg">
									{localized(activeCategory.name)}
								</h2>
							</div>
							{#if activeCategory.description}
								<p class="text-xs text-muted-foreground sm:text-sm">
									{localized(activeCategory.description)}
								</p>
							{/if}
						</div>
					</div>
					<Button
						variant="outline"
						size="sm"
						class="h-8 cursor-pointer rounded-xl border-[var(--store-hairline-strong)] bg-[var(--store-surface)] px-3.5 text-xs font-medium shadow-none hover:border-foreground/35"
						onclick={() => (selectedCategory = "")}
					>
						{m.store_return_all_realms({}, { locale })} ({apps.length})
					</Button>
				</div>
			{/if}

			{#if filteredApps.length > 0}
				<div
					class="grid grid-cols-1 border-s border-t border-[var(--store-hairline)] shadow-[0_24px_64px_-40px_oklch(0_0_0/0.35)] sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4"
				>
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
					<div class="mt-8 flex flex-col items-center gap-3 text-center">
						<p class="store-nums text-xs text-muted-foreground">
							{m.store_showing_progress(
								{ shown: visibleApps.length, total: filteredApps.length },
								{ locale },
							)}
						</p>
						<div class="flex flex-wrap items-center justify-center gap-2">
							<Button
								variant="outline"
								onpointerenter={updateInkOrigin}
								class="mulverse-ink-pill h-10 cursor-pointer rounded-full border-[var(--store-hairline-strong)] bg-[var(--store-surface-elevated)] px-6 text-xs font-medium shadow-none"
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
					class="mx-auto max-w-xl border border-[var(--store-hairline-strong)] bg-[var(--store-surface-elevated)] px-6 py-10 text-center shadow-[var(--store-specular)]"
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
								class="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--store-hairline-strong)] bg-[var(--store-surface)] px-3 text-xs font-medium text-foreground/85 transition-colors hover:border-primary hover:text-foreground"
								onclick={(event) => openApp(app, event.currentTarget)}
							>
								<span dir="auto">{localized(app.name)}</span>
							</button>
						{/each}
					</div>

					<div class="mt-6">
						<Button
							variant="outline"
							class="h-9 cursor-pointer rounded-full border-[var(--store-hairline-strong)] px-5 text-xs font-medium shadow-none"
							onclick={resetFilters}
						>
							{m.store_clear_filters({}, { locale })}
						</Button>
					</div>
				</div>
			{/if}

			{#if starterCatalog.isDemo !== false}
				<div
					class="mt-10 flex items-start gap-2.5 border border-[var(--store-hairline)] bg-[var(--store-surface-subtle)]/80 px-4 py-3 text-xs text-muted-foreground sm:items-center"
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

	<StoreFooter {locale} />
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
