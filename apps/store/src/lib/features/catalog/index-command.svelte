<script lang="ts">
import type { App, Category } from "@mulverse/catalog";
import { getText } from "@mulverse/catalog";
import { observeReducedMotion } from "@mulverse/ui";
import { Search, X } from "@mulverse/ui/icons";
import { onMount, tick } from "svelte";
import type { StoreSortKey, StoreTypeFilter } from "#lib/catalog-helpers.js";
import AppLogo from "#lib/components/app-logo.svelte";
import CategoryIcon from "#lib/components/category-icon.svelte";
import type { StoreLocale } from "#lib/i18n.js";
import { pulseMascot, setMascotMood } from "#lib/mascot.svelte.js";
import { m } from "#lib/paraglide/messages.js";

export type CatalogViewMode = "grid" | "list";

type Props = {
  query?: string;
  selectedCategory: string;
  typeFilter: StoreTypeFilter;
  sortKey: StoreSortKey;
  viewMode: CatalogViewMode;
  categories: readonly Category[];
  suggestions: readonly App[];
  locale: StoreLocale;
  paused?: boolean;
  onSelectCategory: (categoryId: string, event?: MouseEvent) => void;
  onSelectTypeFilter: (typeFilter: StoreTypeFilter) => void;
  onSelectSort: (sortKey: StoreSortKey) => void;
  onSelectViewMode: (viewMode: CatalogViewMode) => void;
  onResetFilters: () => void;
  onSubmitQuery?: (originEl?: HTMLElement | null) => void;
};

let {
  query = $bindable(""),
  selectedCategory,
  typeFilter,
  sortKey,
  viewMode,
  categories,
  suggestions,
  locale,
  paused = false,
  onSelectCategory,
  onSelectTypeFilter,
  onSelectSort,
  onSelectViewMode,
  onResetFilters,
  onSubmitQuery,
}: Props = $props();

type RealmStation = {
  id: string;
  label: string;
  accent: string;
  motion: string;
};

const motionByCategory: Record<string, string> = {
  "": "orbit",
  ai: "spark",
  api: "keyturn",
  entertainment: "clap",
  music: "beat",
  design: "sketch",
  productivity: "stack",
  learning: "cap",
  security: "lock",
};

const stations = $derived<RealmStation[]>([
  {
    id: "",
    label: m.store_all_categories({}, { locale }),
    accent: "var(--primary)",
    motion: "orbit",
  },
  ...categories.map((category) => ({
    id: category.id,
    label: getText(category.name, locale),
    accent: category.accent,
    motion: motionByCategory[category.id] ?? "orbit",
  })),
]);

const activeStation = $derived(
  stations.find((station) => station.id === selectedCategory) ?? stations[0],
);

const sortItems = $derived<Array<{ value: StoreSortKey; label: string }>>([
  { value: "featured", label: m.store_sort_featured({}, { locale }) },
  { value: "price-asc", label: m.store_sort_price_asc({}, { locale }) },
  { value: "name", label: m.store_sort_name({}, { locale }) },
]);

const typeItems = $derived<Array<{ value: StoreTypeFilter; label: string }>>([
  { value: "all", label: m.catalog_type_all({}, { locale }) },
  {
    value: "subscriptions",
    label: m.catalog_type_subscriptions({}, { locale }),
  },
  { value: "api", label: m.catalog_type_api({}, { locale }) },
]);

const hasActiveFilter = $derived(
  Boolean(
    query.trim() ||
      selectedCategory ||
      typeFilter !== "all" ||
      sortKey !== "featured",
  ),
);

// Search typewriter state
let searchWrapEl = $state<HTMLDivElement | null>(null);
let inputEl = $state<HTMLInputElement | null>(null);
let isFocused = $state(false);
let reducedMotion = $state(false);
let tabHidden = $state(false);
let typedName = $state("");
let activeSuggestionIndex = $state(0);
let charIndex = 0;
let deleting = false;

const suggestionNames = $derived(
  suggestions.map((app) => getText(app.name, locale)),
);
const currentSuggestion = $derived(
  suggestions.length > 0
    ? suggestions[activeSuggestionIndex % suggestions.length]
    : undefined,
);
const showTypewriter = $derived(
  !query && !isFocused && !reducedMotion && suggestionNames.length > 0,
);
const shouldAnimateTypewriter = $derived(
  showTypewriter && !tabHidden && !paused,
);

// Realm geometric coordinate rail state
let railEl = $state<HTMLDivElement | null>(null);
let cursorBox = $state({ x: 0, width: 0, visible: false });
let hoverBox = $state({ x: 0, width: 0, visible: false });
let animateRail = $state(false);
let selectionPulse = $state(0);

// Custom kinetic Sort underline state
let sortTrackEl = $state<HTMLDivElement | null>(null);
let sortBeam = $state({ x: 0, width: 0, visible: false });
let animateSort = $state(false);

function measureElement(
  container: HTMLElement | null,
  selector: string,
): { x: number; width: number } | null {
  if (!container) return null;
  const el = container.querySelector<HTMLElement>(selector);
  if (!el) return null;
  const cRect = container.getBoundingClientRect();
  const eRect = el.getBoundingClientRect();
  return { x: eRect.left - cRect.left, width: eRect.width };
}

function syncRailCursor(): void {
  const escapedId = selectedCategory.replace(/"/g, '\\"');
  const next = measureElement(railEl, `button[data-cat-id="${escapedId}"]`);
  if (!next) return;
  cursorBox = { x: next.x, width: next.width, visible: true };
}

function syncSortBeam(): void {
  const next = measureElement(
    sortTrackEl,
    `button[data-sort-key="${sortKey}"]`,
  );
  if (!next) return;
  sortBeam = { x: next.x, width: next.width, visible: true };
}

function handleHoverEnter(categoryId: string, event: PointerEvent): void {
  if (event.pointerType !== "mouse" || categoryId === selectedCategory) {
    hoverBox = { ...hoverBox, visible: false };
    return;
  }
  const escapedId = categoryId.replace(/"/g, '\\"');
  const next = measureElement(railEl, `button[data-cat-id="${escapedId}"]`);
  if (!next) return;
  hoverBox = { x: next.x, width: next.width, visible: true };
}

function handleRailLeave(): void {
  hoverBox = { ...hoverBox, visible: false };
}

function triggerCategory(categoryId: string, event?: MouseEvent): void {
  hoverBox = { ...hoverBox, visible: false };
  selectionPulse += 1;
  onSelectCategory(categoryId, event);
}

function triggerSort(nextSort: StoreSortKey): void {
  if (nextSort === sortKey) return;
  pulseMascot(260);
  onSelectSort(nextSort);
}

function triggerType(nextType: StoreTypeFilter): void {
  if (nextType === typeFilter) return;
  pulseMascot(260);
  onSelectTypeFilter(nextType);
}

function clearSearch(): void {
  query = "";
  inputEl?.focus();
}

function handleRealmKeydown(event: KeyboardEvent, index: number): void {
  const isRtl =
    typeof document !== "undefined" && document.documentElement.dir === "rtl";
  const nextKey = isRtl ? "ArrowLeft" : "ArrowRight";
  const prevKey = isRtl ? "ArrowRight" : "ArrowLeft";

  let nextIndex = -1;
  if (event.key === nextKey) nextIndex = (index + 1) % stations.length;
  else if (event.key === prevKey)
    nextIndex = (index - 1 + stations.length) % stations.length;
  else if (event.key === "Home") nextIndex = 0;
  else if (event.key === "End") nextIndex = stations.length - 1;

  if (nextIndex === -1) return;
  event.preventDefault();
  const nextStation = stations[nextIndex];
  if (!nextStation || !railEl) return;
  const buttons =
    railEl.querySelectorAll<HTMLButtonElement>("button[data-cat-id]");
  const nextBtn = buttons[nextIndex];
  nextBtn?.focus();
  triggerCategory(nextStation.id);
  nextBtn?.scrollIntoView({
    behavior: "smooth",
    inline: "center",
    block: "nearest",
  });
}

$effect(() => {
  if (isFocused || query.trim().length > 0) {
    setMascotMood("curious");
  } else {
    setMascotMood("idle");
  }
});

$effect(() => {
  const names = suggestionNames;
  if (!shouldAnimateTypewriter || names.length === 0) {
    if (!showTypewriter) {
      typedName = "";
      charIndex = 0;
      deleting = false;
    }
    return;
  }

  let active = true;
  let timer = 0;

  const step = () => {
    if (!active) return;
    const target = names[activeSuggestionIndex % names.length] ?? "";
    if (!deleting) {
      charIndex = Math.min(target.length, charIndex + 1);
      typedName = target.slice(0, charIndex);
      if (charIndex >= target.length) {
        deleting = true;
        timer = window.setTimeout(step, 1500);
      } else {
        timer = window.setTimeout(step, 74);
      }
      return;
    }

    charIndex = Math.max(0, charIndex - 1);
    typedName = target.slice(0, charIndex);
    if (charIndex === 0) {
      deleting = false;
      activeSuggestionIndex = (activeSuggestionIndex + 1) % names.length;
      timer = window.setTimeout(step, 320);
    } else {
      timer = window.setTimeout(step, 38);
    }
  };

  timer = window.setTimeout(step, 240);
  return () => {
    active = false;
    window.clearTimeout(timer);
  };
});

$effect(() => {
  selectedCategory;
  locale;
  void tick().then(syncRailCursor);
});

$effect(() => {
  sortKey;
  locale;
  void tick().then(syncSortBeam);
});

onMount(() => {
  const stopMotionObserver = observeReducedMotion((reduced) => {
    reducedMotion = reduced;
  });

  const syncVisibility = () => {
    tabHidden = document.hidden;
  };
  syncVisibility();
  document.addEventListener("visibilitychange", syncVisibility);

  const handleGlobalKeydown = (event: KeyboardEvent): void => {
    if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) {
      return;
    }
    const target = event.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT" ||
        target.isContentEditable)
    ) {
      return;
    }
    event.preventDefault();
    inputEl?.focus();
  };
  window.addEventListener("keydown", handleGlobalKeydown);

  syncRailCursor();
  syncSortBeam();
  let frame2 = 0;
  const frame1 = requestAnimationFrame(() => {
    syncRailCursor();
    syncSortBeam();
    frame2 = requestAnimationFrame(() => {
      animateRail = true;
      animateSort = true;
    });
  });

  const resizeObserver = new ResizeObserver(() => {
    syncRailCursor();
    syncSortBeam();
    if (hoverBox.visible) hoverBox = { ...hoverBox, visible: false };
  });
  if (railEl) resizeObserver.observe(railEl);
  if (sortTrackEl) resizeObserver.observe(sortTrackEl);

  let disposed = false;
  void document.fonts?.ready.then(() => {
    if (!disposed) {
      syncRailCursor();
      syncSortBeam();
    }
  });

  return () => {
    disposed = true;
    stopMotionObserver();
    document.removeEventListener("visibilitychange", syncVisibility);
    window.removeEventListener("keydown", handleGlobalKeydown);
    cancelAnimationFrame(frame1);
    if (frame2) cancelAnimationFrame(frame2);
    resizeObserver.disconnect();
  };
});
</script>

<!-- Mulverse Digital Index — Command-First Architectural Header -->
<header
	id="store-categories"
	class="index-command store-container scroll-mt-[calc(var(--store-header-height)+1rem)] pt-[calc(var(--store-header-height)+2.5rem)] pb-2 sm:pt-[calc(var(--store-header-height)+3.5rem)]"
	style={`--active-realm:${activeStation?.accent ?? "var(--primary)"};`}
>
	<!-- 1. Primary Entry Point: Open Architectural Search Command Line -->
	<div
		bind:this={searchWrapEl}
		class="index-search-stage group relative flex items-center border-b border-[var(--store-hairline-strong)] pb-3.5 transition-colors duration-250 focus-within:border-foreground sm:pb-4.5"
	>
		<label class="sr-only" for="catalog-index-search">
			{m.store_search_label({}, { locale })}
		</label>

		<Search
			class="pointer-events-none size-5 shrink-0 text-foreground/45 transition-colors duration-200 group-focus-within:text-foreground sm:size-6"
			aria-hidden="true"
		/>

		<div class="relative flex min-w-0 flex-1 items-center">
			<input
				bind:this={inputEl}
				id="catalog-index-search"
				bind:value={query}
				type="search"
				autocomplete="off"
				spellcheck="false"
				aria-label={m.store_search_label({}, { locale })}
				placeholder={showTypewriter ? "" : m.store_search_placeholder({}, { locale })}
				onfocus={() => (isFocused = true)}
				onblur={() => (isFocused = false)}
				onkeydown={(event) => {
					if (event.key === "Enter" && query.trim()) {
						event.preventDefault();
						onSubmitQuery?.(searchWrapEl);
					}
				}}
				class="w-full min-w-0 bg-transparent px-3.5 text-lg font-medium tracking-[-0.015em] text-foreground outline-none placeholder:font-normal placeholder:text-foreground/35 rtl:tracking-normal sm:px-5 sm:text-[1.65rem] [&::-webkit-search-cancel-button]:hidden"
			/>

			{#if showTypewriter}
				<span
					class="pointer-events-none absolute inset-x-3.5 flex items-center gap-2.5 overflow-hidden whitespace-nowrap text-lg text-foreground/40 transition-opacity duration-150 group-focus-within:opacity-0 sm:inset-x-5 sm:text-[1.65rem]"
					aria-hidden="true"
				>
					<span class="font-normal">{m.store_search_prefix({}, { locale })}</span>
					{#if currentSuggestion && typedName.length > 0}
						<span class="inline-flex shrink-0 items-center transition-opacity duration-150">
							<AppLogo
								app={currentSuggestion}
								{locale}
								size={26}
								framed={false}
								decorative
							/>
						</span>
					{/if}
					<span class="font-medium text-foreground/85" dir="auto">{typedName}</span>
					<span
						class="store-caret inline-block h-6 w-[2px] bg-[var(--active-soft-ink)] sm:h-7"
						style={shouldAnimateTypewriter ? undefined : "animation-play-state:paused"}
					></span>
				</span>
			{/if}
		</div>

		<div class="flex shrink-0 items-center gap-2">
			{#if query}
				<button
					type="button"
					class="grid size-9 cursor-pointer place-items-center rounded-full text-foreground/55 transition-colors hover:bg-[var(--store-surface-elevated)] hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
					aria-label={m.store_search_clear({}, { locale })}
					onclick={clearSearch}
				>
					<X class="size-4.5" aria-hidden="true" />
				</button>
			{:else}
				<kbd
					class="hidden items-center justify-center rounded-md border border-[var(--store-hairline-strong)] px-2 py-0.5 font-mono text-[11px] font-medium text-foreground/45 sm:inline-flex"
					title={m.store_search_shortcut({}, { locale })}
				>
					/
				</kbd>
			{/if}
		</div>
	</div>

	<!-- 2. Open Geometric Realm Coordinate Rail -->
	<nav
		class="scrollbar-none -mx-1 mt-4 overflow-x-auto px-1 sm:mt-5 lg:mx-0 lg:overflow-visible lg:px-0"
		aria-label={m.store_category_label({}, { locale })}
	>
		<div
			bind:this={railEl}
			role="presentation"
			onpointerleave={handleRailLeave}
			class="relative flex w-max min-w-full snap-x snap-mandatory items-center justify-between gap-5 border-b border-[var(--store-hairline)] pb-px sm:gap-6 lg:w-full lg:gap-2"
		>
			<span
				class="realm-rail-hover pointer-events-none absolute -bottom-px left-0 h-[1.5px] bg-foreground/25"
				data-visible={hoverBox.visible ? "true" : "false"}
				style={`transform:translate3d(${hoverBox.x}px,0,0);width:${hoverBox.width}px;`}
				aria-hidden="true"
			></span>

			<span
				class="realm-rail-beam pointer-events-none absolute -bottom-px left-0 h-[2px]"
				data-visible={cursorBox.visible ? "true" : "false"}
				data-glide={animateRail ? "true" : "false"}
				style={`transform:translate3d(${cursorBox.x}px,0,0);width:${cursorBox.width}px;`}
				aria-hidden="true"
			>
				<span class="realm-rail-vertex"></span>
			</span>

			{#each stations as station, index (station.id || "__all__")}
				{@const isSelected = selectedCategory === station.id}
				<button
					type="button"
					data-cat-id={station.id}
					data-active={isSelected ? "true" : "false"}
					aria-pressed={isSelected}
					style={`--realm-accent:${station.accent};`}
					onpointerenter={(event) => handleHoverEnter(station.id, event)}
					onkeydown={(event) => handleRealmKeydown(event, index)}
					onclick={(event) => triggerCategory(station.id, event)}
					class={`realm-station group/realm relative flex shrink-0 snap-center cursor-pointer items-center gap-2 bg-transparent px-1 pb-3 pt-1.5 text-start select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:px-1.5 ${
						isSelected
							? "text-foreground"
							: "text-foreground/50 hover:text-foreground/90"
					}`}
				>
					{#key isSelected ? `pulse-${station.id}-${selectionPulse}` : station.id}
						<span
							class={`realm-glyph inline-flex shrink-0 items-center justify-center transition-colors duration-250 ${
								isSelected
									? "realm-station-ink"
									: "text-foreground/40 group-hover/realm:text-[var(--realm-soft-ink)]"
							}`}
							data-motion={station.motion}
							data-active={isSelected ? "true" : "false"}
						>
							<CategoryIcon categoryId={station.id} size={17} />
						</span>
					{/key}
					<span
						class={`whitespace-nowrap text-[13px] leading-none tracking-[-0.01em] transition-colors duration-200 rtl:tracking-normal sm:text-[13.5px] ${
							isSelected ? "font-semibold" : "font-normal"
						}`}
					>
						{station.label}
					</span>
				</button>
			{/each}
		</div>
	</nav>

	<!-- 3. Precision Control Band: Start-aligned Sort (Right in AR, Left in EN) + Type Scope (Subscriptions vs API) + View Density -->
	<div class="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 sm:mt-5">
		<!-- Start: Custom Kinetic Inline Sort Control -->
		<div
			class="flex items-center gap-4"
			role="group"
			aria-label={m.store_sort_label({}, { locale })}
		>
			<div
				bind:this={sortTrackEl}
				class="relative inline-flex items-center gap-4 sm:gap-5"
			>
				<span
					class="sort-beam pointer-events-none absolute -bottom-1 left-0 h-[1.5px] bg-foreground"
					data-visible={sortBeam.visible ? "true" : "false"}
					data-glide={animateSort ? "true" : "false"}
					style={`transform:translate3d(${sortBeam.x}px,0,0);width:${sortBeam.width}px;`}
					aria-hidden="true"
				></span>

				{#each sortItems as item (item.value)}
					{@const isCurrentSort = sortKey === item.value}
					<button
						type="button"
						data-sort-key={item.value}
						aria-pressed={isCurrentSort}
						onclick={() => triggerSort(item.value)}
						class={`cursor-pointer bg-transparent py-1 text-xs leading-none transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring sm:text-[13px] ${
							isCurrentSort
								? "font-semibold text-foreground"
								: "font-normal text-foreground/45 hover:text-foreground/85"
						}`}
					>
						{item.label}
					</button>
				{/each}
			</div>
		</div>

		<!-- End: Clear Product Format Distinction (All · Subscriptions · API Credits) + Density Switcher + Reset -->
		<div class="flex flex-wrap items-center gap-3.5 sm:gap-5">
			<div
				class="inline-flex items-center gap-1"
				role="group"
				aria-label={m.catalog_type_filter_label({}, { locale })}
			>
				{#each typeItems as item, idx (item.value)}
					{@const isCurrentType = typeFilter === item.value}
					{#if idx > 0}
						<span class="px-0.5 text-foreground/15" aria-hidden="true">/</span>
					{/if}
					<button
						type="button"
						aria-pressed={isCurrentType}
						onclick={() => triggerType(item.value)}
						class={`cursor-pointer rounded-md px-1.5 py-1 text-xs leading-none transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:text-[12.5px] ${
							isCurrentType
								? item.value === "api"
									? "font-semibold text-[var(--store-api)]"
									: "font-semibold text-foreground"
								: "font-normal text-foreground/45 hover:text-foreground/85"
						}`}
					>
						{item.label}
					</button>
				{/each}
			</div>

			<!-- Desktop Grid / Comparison List Density Toggle -->
			<div class="hidden items-center gap-1 border-s border-[var(--store-hairline)] ps-4 sm:inline-flex">
				<button
					type="button"
					aria-pressed={viewMode === "grid"}
					aria-label={m.catalog_view_grid({}, { locale })}
					title={m.catalog_view_grid({}, { locale })}
					onclick={() => onSelectViewMode("grid")}
					class={`grid size-7 cursor-pointer place-items-center rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-ring ${
						viewMode === "grid"
							? "text-foreground"
							: "text-foreground/35 hover:text-foreground/75"
					}`}
				>
					<svg class="size-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
						<rect x="2" y="2" width="5" height="5" rx="0.75" />
						<rect x="9" y="2" width="5" height="5" rx="0.75" />
						<rect x="2" y="9" width="5" height="5" rx="0.75" />
						<rect x="9" y="9" width="5" height="5" rx="0.75" />
					</svg>
				</button>
				<button
					type="button"
					aria-pressed={viewMode === "list"}
					aria-label={m.catalog_view_list({}, { locale })}
					title={m.catalog_view_list({}, { locale })}
					onclick={() => onSelectViewMode("list")}
					class={`grid size-7 cursor-pointer place-items-center rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-ring ${
						viewMode === "list"
							? "text-foreground"
							: "text-foreground/35 hover:text-foreground/75"
					}`}
				>
					<svg class="size-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">
						<line x1="2.5" y1="4" x2="13.5" y2="4" />
						<line x1="2.5" y1="8" x2="13.5" y2="8" />
						<line x1="2.5" y1="12" x2="13.5" y2="12" />
					</svg>
				</button>
			</div>

			{#if hasActiveFilter}
				<button
					type="button"
					onclick={() => {
						pulseMascot(260);
						onResetFilters();
					}}
					class="cursor-pointer text-xs font-medium text-foreground/55 underline decoration-foreground/20 underline-offset-4 transition-colors hover:text-foreground hover:decoration-foreground/60"
				>
					{m.store_clear_filters({}, { locale })}
				</button>
			{/if}
		</div>
	</div>
</header>

<style>
	.index-command {
		--active-soft-ink: color-mix(in oklch, var(--active-realm, var(--primary)) 72%, var(--foreground));
		contain: layout style;
	}

	:global(.dark) .index-command {
		--active-soft-ink: color-mix(in oklch, var(--active-realm, var(--primary)) 68%, white);
	}

	.realm-station {
		--realm-soft-ink: color-mix(in oklch, var(--realm-accent, var(--primary)) 72%, var(--foreground));
	}

	:global(.dark) .realm-station {
		--realm-soft-ink: color-mix(in oklch, var(--realm-accent, var(--primary)) 68%, white);
	}

	.realm-station-ink {
		color: var(--realm-soft-ink);
	}

	.realm-rail-hover {
		opacity: 0;
		will-change: transform, width, opacity;
		transition:
			transform 260ms cubic-bezier(0.22, 1, 0.36, 1),
			width 260ms cubic-bezier(0.22, 1, 0.36, 1),
			opacity 180ms ease;
	}

	.realm-rail-hover[data-visible="true"] {
		opacity: 1;
	}

	.realm-rail-beam {
		opacity: 0;
		background-color: var(--active-soft-ink);
		will-change: transform, width;
	}

	.realm-rail-beam[data-visible="true"] {
		opacity: 1;
	}

	.realm-rail-beam[data-glide="true"] {
		transition:
			transform 420ms cubic-bezier(0.22, 1, 0.36, 1),
			width 420ms cubic-bezier(0.22, 1, 0.36, 1),
			background-color 280ms ease,
			opacity 180ms ease;
	}

	.realm-rail-vertex {
		position: absolute;
		top: 50%;
		left: 50%;
		width: 5px;
		height: 5px;
		background-color: var(--active-soft-ink);
		transform: translate(-50%, -50%) rotate(45deg);
		transition: background-color 280ms ease;
	}

	.sort-beam {
		opacity: 0;
		will-change: transform, width;
	}

	.sort-beam[data-visible="true"] {
		opacity: 1;
	}

	.sort-beam[data-glide="true"] {
		transition:
			transform 320ms cubic-bezier(0.22, 1, 0.36, 1),
			width 320ms cubic-bezier(0.22, 1, 0.36, 1),
			opacity 160ms ease;
	}

	@keyframes motion-orbit {
		0% { transform: rotate(0deg) scale(1); }
		45% { transform: rotate(-16deg) scale(1.1); }
		78% { transform: rotate(5deg) scale(1.02); }
		100% { transform: rotate(0deg) scale(1); }
	}
	@keyframes motion-spark {
		0% { transform: scale(0.86) rotate(-18deg); }
		50% { transform: scale(1.18) rotate(10deg); }
		100% { transform: scale(1) rotate(0deg); }
	}
	@keyframes motion-keyturn {
		0% { transform: rotate(0deg) translateX(0); }
		42% { transform: rotate(-32deg) translateX(1px); }
		75% { transform: rotate(8deg); }
		100% { transform: rotate(0deg); }
	}
	@keyframes motion-clap {
		0% { transform: rotate(0deg) translateY(0); }
		38% { transform: rotate(-15deg) translateY(-2px); }
		68% { transform: rotate(4deg) translateY(0.5px); }
		100% { transform: rotate(0deg) translateY(0); }
	}
	@keyframes motion-beat {
		0% { transform: scale(1); }
		30% { transform: scale(1.14, 0.92) translateY(-1.5px); }
		62% { transform: scale(0.95, 1.08) translateY(0.5px); }
		100% { transform: scale(1); }
	}
	@keyframes motion-sketch {
		0% { transform: translate(0, 0) rotate(0deg); }
		40% { transform: translate(-2px, -2px) rotate(-13deg); }
		75% { transform: translate(2px, 1px) rotate(6deg); }
		100% { transform: translate(0, 0) rotate(0deg); }
	}
	@keyframes motion-stack {
		0% { transform: translateY(0) scaleY(1); }
		42% { transform: translateY(-3px) scaleY(1.09); }
		74% { transform: translateY(0.5px) scaleY(0.96); }
		100% { transform: translateY(0) scaleY(1); }
	}
	@keyframes motion-cap {
		0% { transform: translateY(0) rotate(0deg); }
		42% { transform: translateY(-3px) rotate(-9deg); }
		76% { transform: translateY(0) rotate(4deg); }
		100% { transform: translateY(0) rotate(0deg); }
	}
	@keyframes motion-lock {
		0% { transform: scale(1); }
		35% { transform: scale(0.88); }
		70% { transform: scale(1.12); }
		100% { transform: scale(1); }
	}

	.realm-glyph {
		transform-origin: center;
	}

	.realm-station:hover .realm-glyph[data-motion="orbit"],
	.realm-glyph[data-active="true"][data-motion="orbit"] {
		animation: motion-orbit 480ms cubic-bezier(0.22, 1, 0.36, 1);
	}
	.realm-station:hover .realm-glyph[data-motion="spark"],
	.realm-glyph[data-active="true"][data-motion="spark"] {
		animation: motion-spark 460ms cubic-bezier(0.22, 1, 0.36, 1);
	}
	.realm-station:hover .realm-glyph[data-motion="keyturn"],
	.realm-glyph[data-active="true"][data-motion="keyturn"] {
		animation: motion-keyturn 460ms cubic-bezier(0.22, 1, 0.36, 1);
	}
	.realm-station:hover .realm-glyph[data-motion="clap"],
	.realm-glyph[data-active="true"][data-motion="clap"] {
		animation: motion-clap 440ms cubic-bezier(0.22, 1, 0.36, 1);
	}
	.realm-station:hover .realm-glyph[data-motion="beat"],
	.realm-glyph[data-active="true"][data-motion="beat"] {
		animation: motion-beat 460ms cubic-bezier(0.22, 1, 0.36, 1);
	}
	.realm-station:hover .realm-glyph[data-motion="sketch"],
	.realm-glyph[data-active="true"][data-motion="sketch"] {
		animation: motion-sketch 480ms cubic-bezier(0.22, 1, 0.36, 1);
	}
	.realm-station:hover .realm-glyph[data-motion="stack"],
	.realm-glyph[data-active="true"][data-motion="stack"] {
		animation: motion-stack 440ms cubic-bezier(0.22, 1, 0.36, 1);
	}
	.realm-station:hover .realm-glyph[data-motion="cap"],
	.realm-glyph[data-active="true"][data-motion="cap"] {
		animation: motion-cap 460ms cubic-bezier(0.22, 1, 0.36, 1);
	}
	.realm-station:hover .realm-glyph[data-motion="lock"],
	.realm-glyph[data-active="true"][data-motion="lock"] {
		animation: motion-lock 420ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	@media (prefers-reduced-motion: reduce) {
		.realm-rail-hover,
		.realm-rail-beam,
		.realm-rail-vertex,
		.sort-beam,
		.realm-glyph {
			animation: none !important;
			transition: none !important;
		}
	}
</style>
