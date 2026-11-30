<script lang="ts">
import { afterNavigate, goto } from "$app/navigation";
import { page } from "$app/state";
import { Badge } from "@mulverse/ui/components/ui/badge";
import { Button } from "@mulverse/ui/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@mulverse/ui/components/ui/card";
import { Input } from "@mulverse/ui/components/ui/input";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@mulverse/ui/components/ui/sheet";
import {
  filterApps,
  getLogo,
  getText,
  starterCatalog,
} from "@mulverse/catalog";
import type { App, AppStatus } from "@mulverse/catalog";
import { formatStoreDuration, formatStorePrice } from "#lib/catalog-format.js";
import { onMount } from "svelte";
import LocaleSwitcher from "#lib/components/locale-switcher.svelte";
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

let locale = $state<StoreLocale>(getStoreLocale());
let query = $state("");
let selectedCategory = $state("");
let selectedSlug = $state(page.url.searchParams.get("app"));
let sheetOpen = $state(isKnownProductSlug(page.url.searchParams.get("app")));

const selectedApp = $derived(apps.find((app) => app.slug === selectedSlug));
const visibleApps = $derived(
  filterApps(apps, {
    categoryId: selectedCategory || undefined,
    query,
  }),
);

function isKnownProductSlug(slug: string | null): boolean {
  return slug !== null && apps.some((app) => app.slug === slug);
}

function localized(value: Parameters<typeof getText>[0]): string {
  return getText(value, locale);
}

function logoDataUri(appSlug: string): string {
  const logo = getLogo(appSlug, locale);
  if (!logo) throw new Error(`Missing logo for app "${appSlug}".`);
  return logo.dataUri;
}

function statusLabel(status: AppStatus): string {
  if (status === "active") return m.store_available();
  if (status === "coming-soon") return m.store_coming_soon();
  return m.store_unavailable();
}

function clearAppFromUrl(): void {
  if (!page.url.searchParams.has("app")) return;
  const url = new URL(page.url.href);
  url.searchParams.delete("app");
  void goto(`${url.pathname}${url.search}${url.hash}`, {
    replaceState: true,
  });
}

$effect(() => {
  const slug = selectedSlug;
  if (sheetOpen && slug && isKnownProductSlug(slug)) {
    if (page.url.searchParams.get("app") !== slug) {
      const url = new URL(page.url.href);
      url.searchParams.set("app", slug);
      void goto(`${url.pathname}${url.search}${url.hash}`);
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
	<title>{m.store_title()}</title>
	<meta name="description" content={m.store_description()} />
</svelte:head>

<div class="min-h-screen bg-background text-foreground" lang={locale} dir={getStoreDirection(locale)}>
	<header class="border-b border-border/70">
		<div class="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
			<a href="/" class="text-lg font-semibold tracking-tight">{m.store_title()}</a>
			<LocaleSwitcher />
		</div>
	</header>

	<main class="mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6 sm:pt-14 lg:px-8">
		<section class="max-w-3xl">
			<p class="text-sm font-medium text-primary">{m.store_eyebrow()}</p>
			<h1 class="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">{m.store_heading()}</h1>
			<p class="mt-4 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
				{m.store_intro()}
			</p>
		</section>

		<section class="mt-9 space-y-5" aria-label={m.store_heading()}>
			<div class="max-w-xl">
				<label class="sr-only" for="catalog-search">{m.store_search_label()}</label>
				<Input
					id="catalog-search"
					bind:value={query}
					type="search"
					aria-label={m.store_search_label()}
					placeholder={m.store_search_placeholder()}
					class="h-11"
				/>
			</div>

			<nav class="flex flex-wrap gap-2" aria-label={m.store_category_label()}>
				<Button
					variant={selectedCategory === '' ? 'default' : 'outline'}
					size="sm"
					aria-pressed={selectedCategory === ''}
					onclick={() => (selectedCategory = '')}
				>
					{m.store_all_categories()}
				</Button>
				{#each categories as category (category.id)}
					<Button
						variant={selectedCategory === category.id ? 'default' : 'outline'}
						size="sm"
						aria-pressed={selectedCategory === category.id}
						onclick={() => (selectedCategory = category.id)}
					>
						{localized(category.name)}
					</Button>
				{/each}
			</nav>

			<div class="flex items-center justify-between gap-3">
				<p class="text-sm text-muted-foreground">
					<span class="font-medium text-foreground">
						{new Intl.NumberFormat(locale).format(visibleApps.length)}
					</span>
					{m.store_results_label()}
				</p>
				<p class="hidden text-end text-xs text-muted-foreground sm:block">
					{m.store_catalog_notice()}
				</p>
			</div>

			{#if visibleApps.length}
				<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
					{#each visibleApps as app (app.id)}
						<button
							type="button"
							class="group block h-full w-full rounded-xl text-start outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
							aria-label={`${m.store_open_details()}: ${localized(app.name)}`}
							onclick={() => openApp(app)}
						>
							<Card class="h-full transition-colors group-hover:border-primary/50 group-focus-visible:border-primary">
								<CardContent class="flex h-full flex-col gap-4 p-5">
									<div class="flex items-start justify-between gap-3">
										<img
											src={logoDataUri(app.slug)}
											alt=""
											class="size-12 shrink-0 rounded-xl"
											width="48"
											height="48"
											loading="lazy"
											decoding="async"
										/>
										<Badge variant={app.status === 'active' ? 'default' : 'outline'}>
											{statusLabel(app.status)}
										</Badge>
									</div>
									<div class="flex-1">
										<CardTitle class="text-base">{localized(app.name)}</CardTitle>
										<CardDescription class="mt-2 line-clamp-2 leading-6">
											{localized(app.description)}
										</CardDescription>
									</div>
									<span class="text-sm font-medium text-primary">
										{m.store_open_details()} <span aria-hidden="true">→</span>
									</span>
								</CardContent>
							</Card>
						</button>
					{/each}
				</div>
			{:else}
				<Card>
					<CardHeader>
						<CardTitle>{m.store_no_results_title()}</CardTitle>
						<CardDescription>{m.store_no_results_description()}</CardDescription>
					</CardHeader>
					<CardContent>
						<Button
							variant="outline"
							onclick={() => {
								query = '';
								selectedCategory = '';
							}}
						>
							{m.store_clear_filters()}
						</Button>
					</CardContent>
				</Card>
			{/if}

			<p class="text-xs leading-5 text-muted-foreground sm:hidden">{m.store_catalog_notice()}</p>
		</section>
	</main>
</div>

<Sheet bind:open={sheetOpen}>
	<SheetContent side="end" class="max-w-xl p-0" showCloseButton={false}>
		{#if selectedApp}
			<SheetHeader class="flex-row items-start justify-between gap-4 border-b border-border px-5 py-5 pe-4">
				<div class="flex min-w-0 items-center gap-3">
					<img
						src={logoDataUri(selectedApp.slug)}
						alt=""
						class="size-12 shrink-0 rounded-xl"
						width="48"
						height="48"
					/>
					<div class="min-w-0">
						<SheetTitle class="text-start">{localized(selectedApp.name)}</SheetTitle>
						<SheetDescription class="mt-1 text-start">
							{localized(selectedApp.description)}
						</SheetDescription>
					</div>
				</div>
				<SheetClose
					class="shrink-0 rounded-md border border-border px-3 py-1.5 text-sm hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
					aria-label={m.store_close_details()}
				>
					{m.store_close_details()}
				</SheetClose>
			</SheetHeader>

			<div class="min-h-0 flex-1 space-y-6 overflow-y-auto p-5">
				<div class="flex flex-wrap items-center gap-2">
					<Badge variant={selectedApp.status === 'active' ? 'default' : 'outline'}>
						{statusLabel(selectedApp.status)}
					</Badge>
					<span class="text-sm text-muted-foreground">
						{m.store_category_label()}:
						{localized(
							categories.find((category) => category.id === selectedApp.categoryId)?.name ??
								selectedApp.categoryId
						)}
					</span>
				</div>

				<section aria-labelledby="store-offers-heading">
					<h2 id="store-offers-heading" class="text-lg font-semibold">
						{m.store_offers_heading()}
					</h2>
					{#if selectedApp.subscriptions.length}
						<div class="mt-3 space-y-3">
							{#each selectedApp.subscriptions.toSorted((left, right) => left.order - right.order) as subscription (subscription.id)}
								<Card size="sm">
									<CardContent class="space-y-4 p-4">
										<div class="flex items-start justify-between gap-4">
											<div>
												<h3 class="font-medium">{localized(subscription.name)}</h3>
												{#if subscription.description}
													<p class="mt-1 text-sm leading-6 text-muted-foreground">
														{localized(subscription.description)}
													</p>
												{/if}
											</div>
											<Badge variant={subscription.status === 'active' ? 'default' : 'outline'}>
												{subscription.status === 'active'
													? m.store_available()
													: subscription.status === 'coming-soon'
														? m.store_coming_soon()
														: m.store_unavailable()}
											</Badge>
										</div>
										{#if subscription.features?.length}
											<ul class="list-inside list-disc space-y-1 text-sm text-muted-foreground">
												{#each subscription.features as feature, index (`${subscription.id}-${index}`)}
													<li>{localized(feature)}</li>
												{/each}
											</ul>
										{/if}
										<div class="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
											<div class="flex flex-wrap gap-x-4 gap-y-1 text-sm">
												{#if formatStoreDuration(subscription.duration, locale)}
													<span>
														{m.checkout_duration()}:
														{formatStoreDuration(subscription.duration, locale)}
													</span>
												{/if}
												{#if formatStorePrice(subscription.price, locale)}
													<span class="font-semibold">
														{formatStorePrice(subscription.price, locale)}
													</span>
												{/if}
												{#if !formatStorePrice(subscription.price, locale)}
													<span class="text-muted-foreground">{m.store_offer_unavailable()}</span>
												{/if}
											</div>
											<Button
												size="sm"
												disabled={selectedApp.status !== 'active' ||
													subscription.status !== 'active' ||
													!formatStorePrice(subscription.price, locale)}
												onclick={() => openCheckout(selectedApp, subscription.id)}
											>
												{m.store_request_offer()}
											</Button>
										</div>
										{#if selectedApp.status !== 'active' || subscription.status !== 'active'}
											<p class="text-xs text-muted-foreground">{m.store_offer_unavailable()}</p>
										{/if}
									</CardContent>
								</Card>
							{/each}
						</div>
					{:else}
						<Card class="mt-3">
							<CardContent class="space-y-2 p-4">
								<h3 class="font-medium">{m.store_no_offers_title()}</h3>
								<p class="text-sm leading-6 text-muted-foreground">
									{m.store_no_offers_description()}
								</p>
							</CardContent>
						</Card>
					{/if}
				</section>

				<p class="border-t border-border pt-4 text-xs leading-5 text-muted-foreground">
					{m.store_catalog_notice()}
				</p>
			</div>
		{/if}
	</SheetContent>
</Sheet>
