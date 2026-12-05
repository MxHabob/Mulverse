<script lang="ts">
  import { afterNavigate, goto } from "$app/navigation";
  import { page } from "$app/state";
  import { getText } from "@mulverse/catalog";
  import type { App, Category } from "@mulverse/catalog";
  import { observeReducedMotion } from "@mulverse/ui";
  import { Button } from "@mulverse/ui/components/ui/button";
  import { Info } from "@mulverse/ui/icons";
  import type { Component } from "svelte";
  import { onMount } from "svelte";
  import { flip } from "svelte/animate";
  import { cubicOut } from "svelte/easing";
  import { fly } from "svelte/transition";
  import {
    filterAndSortStoreApps,
    findStoreApp,
    hasActiveSupplierDeal,
    quickPickSlugs,
    type StoreSortKey,
    type StoreTypeFilter,
  } from "#lib/catalog-helpers.js";
  import AppLogo from "#lib/components/app-logo.svelte";
  import CatalogUnavailableNotice from "#lib/components/catalog-unavailable-notice.svelte";
  import StoreFooter from "#lib/components/store-footer.svelte";
  import StoreHeader from "#lib/components/store-header.svelte";
  import IndexCell from "#lib/features/catalog/index-cell.svelte";
  import IndexCommand, {
    type CatalogViewMode,
  } from "#lib/features/catalog/index-command.svelte";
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
    logoRect: {
      left: number;
      top: number;
      width: number;
      height: number;
    } | null;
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
  const categoryLookup = $derived(
    new Map(categories.map((category) => [category.id, category])),
  );
  const quickPicks = $derived(
    quickPickSlugs
      .map((slug) => findStoreApp(apps, slug))
      .filter((entry): entry is App => entry !== undefined),
  );
  const typewriterSuggestions = $derived(
    [
      "chatgpt",
      "claude",
      "gemini",
      "cursor",
      "api-gpt",
      "canva",
      "netflix",
      "youtube",
      "capcut",
    ]
      .map((slug) => findStoreApp(apps, slug))
      .filter((entry): entry is App => entry !== undefined),
  );

  const pageSize = 20;

  let locale = $state<StoreLocale>(getStoreLocale());
  let query = $state("");
  let selectedCategory = $state("");
  let typeFilter = $state<StoreTypeFilter>("all");
  let sortKey = $state<StoreSortKey>("featured");
  let viewMode = $state<CatalogViewMode>("grid");
  let renderedCount = $state(pageSize);
  let selectedSlug = $state<string | undefined>(undefined);
  let sheetOpen = $state(false);
  let originSnapshot = $state<ModalOriginSnapshot | null>(null);
  let DetailsSheet = $state<DetailsSheetComponent | null>(null);
  let reducedMotion = $state(false);
  let detailsSheetPromise: Promise<void> | null = null;
  let previousFilterKey: string | undefined;

  const selectedApp = $derived(
    selectedSlug ? findStoreApp(apps, selectedSlug) : undefined,
  );
  const dealsCount = $derived(
    apps.filter((app) => hasActiveSupplierDeal(app, isPreviewMode)).length,
  );
  const filteredApps = $derived(
    filterAndSortStoreApps(apps, {
      categories,
      categoryId: selectedCategory || undefined,
      typeFilter,
      query,
      sort: sortKey,
      locale,
      includeSampleOffers: isPreviewMode,
    }),
  );
  const visibleApps = $derived(filteredApps.slice(0, renderedCount));

  const useAsymmetricLead = $derived(
    viewMode === "grid" &&
      !query.trim() &&
      !selectedCategory &&
      typeFilter === "all" &&
      sortKey === "featured" &&
      visibleApps.length >= 5,
  );

  function flipDuration(distance: number): number {
    if (reducedMotion) return 0;
    return Math.min(420, Math.max(220, Math.sqrt(distance) * 16));
  }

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

  function syncFromUrl(
    searchParams: Pick<URLSearchParams, "get">,
    resetMissing = false,
  ): void {
    const categoryParam = searchParams.get("category")?.trim();
    if (
      categoryParam &&
      (categoryParam === "deals" || categoryLookup.has(categoryParam))
    ) {
      selectedCategory = categoryParam;
    } else if (resetMissing) {
      selectedCategory = "";
    }

    const typeParam = searchParams.get("type")?.trim();
    if (
      typeParam === "all" ||
      typeParam === "subscriptions" ||
      typeParam === "api"
    ) {
      typeFilter = typeParam;
    } else if (resetMissing) {
      typeFilter = "all";
    }

    const queryParam = searchParams.get("q");
    if (queryParam !== null) {
      query = queryParam;
    } else if (resetMissing) {
      query = "";
    }

    const appSlug = searchParams.get("app")?.trim();
    if (appSlug && findStoreApp(apps, appSlug)) {
      originSnapshot = null;
      ensureDetailsSheetLoaded();
      selectedSlug = appSlug;
      sheetOpen = true;
    }
  }

  let previousQueryTrimmed = "";
  $effect(() => {
    const trimmed = query.trim();
    if (trimmed && trimmed !== previousQueryTrimmed) {
      if (selectedCategory !== "") {
        selectedCategory = "";
      }
      if (typeFilter !== "all") {
        typeFilter = "all";
      }
    }
    previousQueryTrimmed = trimmed;
  });

  $effect(() => {
    const nextFilterKey = `${selectedCategory}::${typeFilter}::${query.trim()}::${sortKey}`;
    if (
      previousFilterKey !== undefined &&
      previousFilterKey !== nextFilterKey
    ) {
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

  afterNavigate(({ from, to, type }) => {
    if (!to?.url) return;
    const isRouteLinkReset =
      type === "link" &&
      from?.url.pathname === "/catalog" &&
      to.url.pathname === "/catalog";
    syncFromUrl(to.url.searchParams, isRouteLinkReset);
  });

  onMount(() => {
    syncFromUrl(page.url.searchParams);
    const stopMotionObserver = observeReducedMotion((reduced) => {
      reducedMotion = reduced;
    });
    const updateLocale = () => {
      locale = getStoreLocale();
    };

    window.addEventListener(STORE_LOCALE_CHANGE_EVENT, updateLocale);

    return () => {
      stopMotionObserver();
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
    // Keep Type Filter harmonized with explicit category clicks so users never hit an empty contradiction
    if (categoryId === "api" && typeFilter === "subscriptions") {
      typeFilter = "all";
    } else if (
      categoryId &&
      categoryId !== "api" &&
      categoryId !== "deals" &&
      typeFilter === "api"
    ) {
      typeFilter = "all";
    }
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

  function selectTypeFilter(nextType: StoreTypeFilter): void {
    typeFilter = nextType;
    if (nextType === "api" && selectedCategory && selectedCategory !== "api") {
      selectedCategory = "";
    } else if (nextType === "subscriptions" && selectedCategory === "api") {
      selectedCategory = "";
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
    typeFilter = "all";
    sortKey = "featured";
  }
</script>

<svelte:head>
  <title>{m.catalog_title({}, { locale })}</title>
  <meta name="description" content={m.catalog_description({}, { locale })} />
  <meta property="og:title" content={m.catalog_title({}, { locale })} />
  <meta property="og:description" content={m.catalog_description({}, { locale })} />
</svelte:head>

<div
  class="flex min-h-dvh flex-col bg-transparent text-foreground"
  lang={locale}
  dir={getStoreDirection(locale)}
>
  <StoreHeader />

  <main id="main-content" class="flex-1">
    <h1 class="sr-only">{m.catalog_title({}, { locale })}</h1>
    <!-- Open Architectural Atlas Command Deck -->
    <IndexCommand
      bind:query
      {selectedCategory}
      {typeFilter}
      {sortKey}
      {viewMode}
      {categories}
      {dealsCount}
      suggestions={typewriterSuggestions}
      {locale}
      paused={sheetOpen}
      onSelectCategory={selectCategory}
      onSelectTypeFilter={selectTypeFilter}
      onSelectSort={(next) => (sortKey = next)}
      onSelectViewMode={(next) => (viewMode = next)}
      onResetFilters={resetFilters}
      onSubmitQuery={submitSearch}
    />

    <!-- Living Architectural Atlas Specimen Matrix (Grid or Comparison Ledger) -->
    <section
      id="store-apps"
      class="store-container scroll-mt-[calc(var(--store-header-height)+1rem)] pb-18 pt-5 sm:pt-7"
      aria-label={m.store_nav_apps({}, { locale })}
    >
      {#if filteredApps.length > 0}
        {#key viewMode}
          <div class="overflow-hidden border-t border-[var(--store-hairline)]">
            {#if viewMode === "list"}
              <div class="atlas-matrix store-grid-animate flex flex-col">
                {#each visibleApps as app (app.id)}
                  {@const category = categoryLookup.get(app.categoryId)}
                  <div
                    class="atlas-slot"
                    animate:flip={{ duration: flipDuration, easing: cubicOut }}
                    in:fly={{
                      y: reducedMotion ? 0 : 8,
                      duration: reducedMotion ? 0 : 220,
                      easing: cubicOut,
                    }}
                  >
                    <IndexCell
                      {app}
                      categoryName={category
                        ? localized(category.name)
                        : app.categoryId}
                      categoryAccent={category?.accent ?? "#4f6ef7"}
                      {categories}
                      {isPreviewMode}
                      {locale}
                      mode="list"
                      onOpen={openApp}
                    />
                  </div>
                {/each}
              </div>
            {:else}
              <div
                class="atlas-matrix store-grid-animate -me-px grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6"
              >
                {#each visibleApps as app, idx (app.id)}
                  {@const category = categoryLookup.get(app.categoryId)}
                  {@const isLead = useAsymmetricLead && idx < 2}
                  <div
                    class={`atlas-slot ${
                      isLead
                        ? "sm:col-span-2 lg:col-span-3"
                        : "sm:col-span-1 lg:col-span-2"
                    }`}
                    animate:flip={{ duration: flipDuration, easing: cubicOut }}
                    in:fly={{
                      y: reducedMotion ? 0 : 10,
                      duration: reducedMotion ? 0 : 240,
                      easing: cubicOut,
                    }}
                  >
                    <IndexCell
                      {app}
                      categoryName={category
                        ? localized(category.name)
                        : app.categoryId}
                      categoryAccent={category?.accent ?? "#4f6ef7"}
                      {categories}
                      {isPreviewMode}
                      {locale}
                      mode="grid"
                      featured={isLead}
                      onOpen={openApp}
                    />
                  </div>
                {/each}
              </div>
            {/if}
          </div>
        {/key}

        {#if visibleApps.length < filteredApps.length}
          <div
            class="mt-10 flex flex-wrap items-center justify-center gap-3 text-center"
          >
            <Button
              variant="secondary"
              onpointerenter={updateInkOrigin}
              class="mulverse-ink-pill h-11 cursor-pointer rounded-full border-0 bg-[var(--store-surface-elevated)] px-7 text-[13.5px] font-medium text-foreground shadow-none"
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
              class="h-11 cursor-pointer rounded-full px-5 text-[13.5px] font-medium text-foreground/68 hover:text-foreground"
              onclick={() => {
                renderedCount = filteredApps.length;
              }}
            >
              {m.store_show_all({}, { locale })}
            </Button>
          </div>
        {/if}
      {:else if isCatalogUnavailable}
        <CatalogUnavailableNotice {locale} />
      {:else}
        <div
          class="mx-auto max-w-2xl border-y border-[var(--store-hairline)] px-4 py-14 text-center"
        >
          <h2 class="text-xl font-semibold tracking-[-0.015em] text-foreground rtl:tracking-normal">
            {m.store_no_results_title({}, { locale })}
          </h2>
          <p class="mt-2.5 text-[14.5px] leading-relaxed text-foreground/68">
            {m.store_no_results_description({}, { locale })}
          </p>

          <div class="mt-7 flex flex-wrap items-center justify-center gap-2.5">
            {#each quickPicks.slice(0, 4) as app (app.id)}
              <button
                type="button"
                class="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[var(--store-surface-elevated)] px-3.5 py-2 text-[13.5px] font-medium text-foreground/85 transition-colors hover:bg-[var(--store-surface-hover)] hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                onclick={(event) => openApp(app, event.currentTarget)}
              >
                <AppLogo {app} {locale} size={20} framed={false} decorative />
                <span dir="auto">{localized(app.name)}</span>
              </button>
            {/each}
          </div>

          <div class="mt-8">
            <Button
              variant="secondary"
              onpointerenter={updateInkOrigin}
              class="mulverse-ink-pill h-10 cursor-pointer rounded-full border-0 bg-[var(--store-surface-elevated)] px-6 text-[13.5px] font-medium text-foreground shadow-none"
              onclick={resetFilters}
            >
              {m.store_clear_filters({}, { locale })}
            </Button>
          </div>
        </div>
      {/if}

      {#if !isPreviewMode && apps.every((app) => app.subscriptions.every((s) => s.dataOrigin !== "confirmed"))}
        <div
          class="mt-12 flex items-start gap-2.5 border-t border-[var(--store-hairline)] pt-5 text-[13px] text-foreground/65 sm:items-center"
        >
          <Info
            class="mt-0.5 size-4 shrink-0 text-foreground/55 sm:mt-0"
            aria-hidden="true"
          />
          <p class="leading-relaxed">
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
      {categories}
      {isPreviewMode}
      {locale}
      bind:open={sheetOpen}
      {originSnapshot}
      onRequestOffer={openCheckout}
    />
  {/if}
</div>

<style>
  /* Connected Atlas Focus: subtle sibling calm on fine-pointer hover */
  @media (hover: hover) and (pointer: fine) {
    .atlas-matrix:hover .atlas-slot:not(:hover):not(:focus-within) {
      opacity: 0.86;
    }
  }

  .atlas-slot {
    transition: opacity 240ms ease;
  }

  @media (prefers-reduced-motion: reduce) {
    .atlas-slot {
      transition: none;
    }
  }
</style>
