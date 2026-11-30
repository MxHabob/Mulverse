<script lang="ts">
import { afterNavigate, goto } from "$app/navigation";
import { page } from "$app/state";
import { Button } from "@mulverse/ui/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@mulverse/ui/components/ui/card";
import { Input } from "@mulverse/ui/components/ui/input";
import { filterApps, getText, starterCatalog } from "@mulverse/catalog";
import type { App } from "@mulverse/catalog";
import { onMount } from "svelte";
import StoreHeader from "#lib/components/store-header.svelte";
import AppDetailsSheet from "#lib/features/catalog/app-details-sheet.svelte";
import AppCard from "#lib/features/catalog/app-card.svelte";
import {
  getStoreDirection,
  getStoreLocale,
  STORE_LOCALE_CHANGE_EVENT,
  type StoreLocale,
} from "#lib/i18n.js";
import { m } from "#lib/paraglide/messages.js";

const categories = [...starterCatalog.categories].sort(
  (left, right) => left.order - right.order,
);
const apps = starterCatalog.apps;
const pageSize = 12;

let locale = $state<StoreLocale>(getStoreLocale());
let query = $state("");
let selectedCategory = $state("");
let renderedCount = $state(pageSize);
let selectedSlug = $state(page.url.searchParams.get("app"));
let sheetOpen = $state(isKnownProductSlug(page.url.searchParams.get("app")));
let previousFilterKey: string | undefined;

const selectedApp = $derived(apps.find((app) => app.slug === selectedSlug));
const filteredApps = $derived(
  filterApps(apps, {
    categoryId: selectedCategory || undefined,
    query,
  }),
);
const visibleApps = $derived(filteredApps.slice(0, renderedCount));

$effect(() => {
  const filterKey = `${selectedCategory}\u0000${query}`;
  if (filterKey !== previousFilterKey) {
    previousFilterKey = filterKey;
    renderedCount = pageSize;
  }
});

function observeInfiniteScroll(node: Element): { destroy: () => void } {
  if (typeof IntersectionObserver === "undefined") {
    return { destroy: () => {} };
  }

  let loaded = false;
  const observer = new IntersectionObserver(
    (entries) => {
      if (loaded || !entries.some((entry) => entry.isIntersecting)) return;
      loaded = true;
      renderedCount = Math.min(renderedCount + pageSize, filteredApps.length);
    },
    { rootMargin: "240px" },
  );
  observer.observe(node);
  return { destroy: () => observer.disconnect() };
}

function isKnownProductSlug(slug: string | null): boolean {
  return slug !== null && apps.some((app) => app.slug === slug);
}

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
  if (sheetOpen && slug && isKnownProductSlug(slug)) {
    if (page.url.searchParams.get("app") !== slug) {
      const url = new URL(page.url.href);
      url.searchParams.set("app", slug);
      void goto(`${url.pathname}${url.search}${url.hash}`, {
        reset: false,
      });
    }
    return;
  }

  if (!sheetOpen) clearAppFromUrl();
});

afterNavigate(() => {
  const slug = page.url.searchParams.get("app");
  if (slug !== selectedSlug) {
    selectedSlug = slug;
    sheetOpen = isKnownProductSlug(slug);
  }
});

onMount(() => {
  const updateLocale = () => {
    locale = getStoreLocale();
  };
  window.addEventListener(STORE_LOCALE_CHANGE_EVENT, updateLocale);
  return () =>
    window.removeEventListener(STORE_LOCALE_CHANGE_EVENT, updateLocale);
});

function openApp(app: App): void {
  selectedSlug = app.slug;
  sheetOpen = true;
}

function openCheckout(app: App, subscriptionId: string): void {
  const url = new URL("/checkout", page.url.href);
  url.searchParams.set("app", app.slug);
  url.searchParams.set("offer", subscriptionId);
  void goto(`${url.pathname}${url.search}`);
}
</script>

<svelte:head>
	<title>{m.store_title({}, { locale })}</title>
	<meta name="description" content={m.store_description({}, { locale })} />
</svelte:head>

<div class="min-h-screen bg-transparent text-foreground" lang={locale} dir={getStoreDirection(locale)}>
	<StoreHeader />

	<main id="main-content" class="store-page-main pb-16">
		<section class="mx-auto max-w-3xl text-center !p-0">
			<h1 class="text-3xl font-semibold tracking-tight sm:text-5xl">{m.store_heading({}, { locale })}</h1>
		</section>

		<div class="relative mx-auto mt-6 w-full max-w-sm">
			<label class="sr-only" for="catalog-search">{m.store_search_label({}, { locale })}</label>
			<svg
				class="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="1.75"
				stroke-linecap="round"
				aria-hidden="true"
			>
				<circle cx="10.8" cy="10.8" r="6.8" />
				<path d="m16 16 4 4" />
			</svg>
			<Input
				id="catalog-search"
				bind:value={query}
				type="search"
				aria-label={m.store_search_label({}, { locale })}
				placeholder={m.store_search_placeholder({}, { locale })}
				class="h-10 border-border/70 bg-background/80 ps-10"
			/>
		</div>

		<nav
			id="store-categories"
			class="scrollbar-none mt-6 flex justify-start gap-2 overflow-x-auto pb-1 sm:justify-center"
			aria-label={m.store_category_label({}, { locale })}
		>
					<Button
						variant={selectedCategory === '' ? 'default' : 'outline'}
						size="sm"
						class="shrink-0"
						aria-pressed={selectedCategory === ''}
						onclick={() => (selectedCategory = '')}
					>
						{m.store_all_categories({}, { locale })}
					</Button>
					{#each categories as category (category.id)}
						<Button
							variant={selectedCategory === category.id ? 'default' : 'outline'}
							size="sm"
							class="shrink-0"
							aria-pressed={selectedCategory === category.id}
							onclick={() => (selectedCategory = category.id)}
						>
							{localized(category.name)}
						</Button>
					{/each}
		</nav>
		<p class="mt-3 text-center text-xs leading-5 text-muted-foreground">
			{m.store_demo_notice({}, { locale })}
		</p>

		<section id="store-apps" class="mt-6 scroll-mt-28 !p-0" aria-label={m.store_heading({}, { locale })}>
			{#if filteredApps.length}
				<div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
					{#each visibleApps as app (app.id)}
						{@const category = categories.find((entry) => entry.id === app.categoryId)}
						<AppCard
							{app}
							categoryName={category ? localized(category.name) : app.categoryId}
							{locale}
							onOpen={openApp}
						/>
					{/each}
				</div>
				{#if visibleApps.length < filteredApps.length}
					{#key visibleApps.length}
						<div
							class="h-px"
							aria-hidden="true"
							use:observeInfiniteScroll
						></div>
					{/key}
				{/if}
			{:else}
				<Card class="mx-auto max-w-xl rounded-md border-border/70 bg-background/80 shadow-none">
					<CardHeader class="text-center">
						<CardTitle>{m.store_no_results_title({}, { locale })}</CardTitle>
						<CardDescription>{m.store_no_results_description({}, { locale })}</CardDescription>
					</CardHeader>
					<CardContent class="text-center">
						<Button
							variant="outline"
							onclick={() => {
								query = "";
								selectedCategory = "";
							}}
						>
							{m.store_clear_filters({}, { locale })}
						</Button>
					</CardContent>
				</Card>
			{/if}
		</section>
	</main>
</div>

<AppDetailsSheet
	bind:open={sheetOpen}
	app={selectedApp}
	{locale}
	onRequestOffer={openCheckout}
/>
