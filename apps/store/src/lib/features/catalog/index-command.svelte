<script lang="ts">
import { page } from "$app/state";
import type { App, Category } from "@mulverse/catalog";
import { getText } from "@mulverse/catalog";
import { observeReducedMotion } from "@mulverse/ui";
import { ArrowRight, X } from "@mulverse/ui/icons";
import { onMount, tick } from "svelte";
import type { StoreSortKey, StoreTypeFilter } from "#lib/catalog-helpers.js";
import AppLogo from "#lib/components/app-logo.svelte";
import {
  getStoreCurrency,
  setStoreCurrency,
  STORE_CURRENCY_OPTIONS,
} from "#lib/currency.svelte.js";
import AtlasGlyph from "#lib/features/catalog/atlas-glyph.svelte";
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
  dealsCount?: number;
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
  dealsCount = 0,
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
  description: string;
  badgeCount?: number;
};

const stations = $derived<RealmStation[]>([
  {
    id: "",
    label: m.store_all_categories({}, { locale }),
    description: "",
  },
  ...(dealsCount > 0
    ? [
        {
          id: "deals",
          label: locale === "ar" ? "العروض" : "Deals",
          description:
            locale === "ar"
              ? "العروض المؤقتة والتخفيضات الحصرية من الموردين وعروض الجملة — محدثة تلقائياً بسعرنا الصافي."
              : "Live temporary supplier promos, special discounts, and bulk deals — updated automatically.",
          badgeCount: dealsCount,
        },
      ]
    : []),
  ...categories.map((category) => ({
    id: category.id,
    label: getText(category.name, locale),
    description: category.description
      ? getText(category.description, locale)
      : "",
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

// Search aperture & typewriter state
let searchWrapEl = $state<HTMLDivElement | null>(null);
let inputEl = $state<HTMLInputElement | null>(null);
let isFocused = $state(false);
let isSearchHovered = $state(false);
let reducedMotion = $state(false);
let tabHidden = $state(false);
let typedName = $state("");
let isCaretSolid = $state(false);
let activeSuggestionIndex = $state(0);
let charIndex = 0;
let deleting = false;

// Smooth damped specular edge tracker (auto-stops RAF on settle)
let sheenTargetX = 0;
let sheenCurrentX = 0;
let sheenFrame = 0;
let sheenInitialized = false;

const suggestionNames = $derived(
  suggestions.map((app) => getText(app.name, locale)),
);
const currentSuggestion = $derived(
  suggestions.length > 0
    ? suggestions[activeSuggestionIndex % suggestions.length]
    : undefined,
);
const currentWordIsRtl = $derived(
  /[\u0600-\u06FF]/.test(
    suggestionNames[activeSuggestionIndex % Math.max(1, suggestionNames.length)] ??
      "",
  ),
);
const showTypewriter = $derived(
  !query && !isFocused && !reducedMotion && suggestionNames.length > 0,
);
const shouldAnimateTypewriter = $derived(
  showTypewriter && !tabHidden && !paused,
);
const isSearchActive = $derived(isFocused || query.trim().length > 0);

function getHumanTypeDelay(word: string, nextIndex: number): number {
  const prevChar = nextIndex > 0 ? word[nextIndex - 1] : "";
  const nextChar = word[nextIndex] ?? "";
  if (nextIndex === 0) return 105;
  if (prevChar === " ") return 138;
  const isShiftTransition =
    /[A-Z]/.test(nextChar) && prevChar !== "" && /[a-z]/.test(prevChar);
  if (isShiftTransition) return 114;
  const rhythm = ((nextChar.charCodeAt(0) * 17 + nextIndex * 29) % 34) - 10;
  return Math.max(52, 74 + rhythm);
}

function getHumanDeleteDelay(remaining: number, total: number): number {
  const deletedSoFar = total - remaining;
  if (deletedSoFar <= 1) return 104;
  if (deletedSoFar === 2) return 60;
  return 34;
}

// Realm geometric coordinate rail state
let railEl = $state<HTMLDivElement | null>(null);
let cursorBox = $state({ x: 0, width: 0, visible: false });
let hoverBox = $state({ x: 0, width: 0, visible: false });
let animateTracks = $state(false);
let selectionPulse = $state(0);

// Gliding hairline states for Sort, Type & Currency controls
let sortTrackEl = $state<HTMLDivElement | null>(null);
let sortPill = $state({ x: 0, width: 0, visible: false });

let typeTrackEl = $state<HTMLDivElement | null>(null);
let typePill = $state({ x: 0, width: 0, visible: false });

let currencyTrackEl = $state<HTMLDivElement | null>(null);
let currencyPill = $state({ x: 0, width: 0, visible: false });

const activeCurrency = $derived(
  getStoreCurrency(page.data.visitorCurrency as string | undefined),
);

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

function syncSortPill(): void {
  const next = measureElement(
    sortTrackEl,
    `button[data-sort-key="${sortKey}"]`,
  );
  if (!next) return;
  sortPill = { x: next.x, width: next.width, visible: true };
}

function syncTypePill(): void {
  const next = measureElement(
    typeTrackEl,
    `button[data-type-key="${typeFilter}"]`,
  );
  if (!next) return;
  typePill = { x: next.x, width: next.width, visible: true };
}

function syncCurrencyPill(): void {
  const next = measureElement(
    currencyTrackEl,
    `button[data-currency-key="${activeCurrency}"]`,
  );
  if (!next) return;
  currencyPill = { x: next.x, width: next.width, visible: true };
}

function syncAllTracks(): void {
  syncRailCursor();
  syncSortPill();
  syncTypePill();
  syncCurrencyPill();
}

function tickSheen(): void {
  sheenFrame = 0;
  if (!searchWrapEl) return;
  const delta = sheenTargetX - sheenCurrentX;
  if (Math.abs(delta) < 0.35) {
    sheenCurrentX = sheenTargetX;
    searchWrapEl.style.setProperty("--sx", `${sheenCurrentX.toFixed(1)}px`);
    return;
  }
  sheenCurrentX += delta * 0.18;
  searchWrapEl.style.setProperty("--sx", `${sheenCurrentX.toFixed(1)}px`);
  sheenFrame = requestAnimationFrame(tickSheen);
}

function handleSearchPointerMove(event: PointerEvent): void {
  if (event.pointerType !== "mouse" || !searchWrapEl || reducedMotion) return;
  const rect = searchWrapEl.getBoundingClientRect();
  sheenTargetX = event.clientX - rect.left;
  if (!sheenInitialized) {
    sheenCurrentX = sheenTargetX;
    sheenInitialized = true;
    searchWrapEl.style.setProperty("--sx", `${sheenCurrentX.toFixed(1)}px`);
  } else if (!sheenFrame) {
    sheenFrame = requestAnimationFrame(tickSheen);
  }
  isSearchHovered = true;
}

function handleSearchPointerLeave(): void {
  isSearchHovered = false;
  sheenInitialized = false;
  if (sheenFrame) {
    cancelAnimationFrame(sheenFrame);
    sheenFrame = 0;
  }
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
  pulseMascot(240);
  onSelectSort(nextSort);
}

function triggerType(nextType: StoreTypeFilter): void {
  if (nextType === typeFilter) return;
  pulseMascot(240);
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
  const buttons = railEl.querySelectorAll<HTMLButtonElement>(
    "button[data-cat-id]",
  );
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
      isCaretSolid = false;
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
      isCaretSolid = true;
      charIndex = Math.min(target.length, charIndex + 1);
      typedName = target.slice(0, charIndex);
      if (charIndex >= target.length) {
        deleting = true;
        isCaretSolid = false;
        timer = window.setTimeout(step, 1850);
      } else {
        timer = window.setTimeout(step, getHumanTypeDelay(target, charIndex));
      }
      return;
    }

    isCaretSolid = true;
    charIndex = Math.max(0, charIndex - 1);
    typedName = target.slice(0, charIndex);
    if (charIndex === 0) {
      deleting = false;
      isCaretSolid = false;
      activeSuggestionIndex = (activeSuggestionIndex + 1) % names.length;
      timer = window.setTimeout(step, 380);
    } else {
      timer = window.setTimeout(
        step,
        getHumanDeleteDelay(charIndex, target.length),
      );
    }
  };

  timer = window.setTimeout(step, 260);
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
  void tick().then(syncSortPill);
});

$effect(() => {
  typeFilter;
  locale;
  void tick().then(syncTypePill);
});

$effect(() => {
  activeCurrency;
  locale;
  void tick().then(syncCurrencyPill);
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

  syncAllTracks();
  let frame2 = 0;
  const frame1 = requestAnimationFrame(() => {
    syncAllTracks();
    frame2 = requestAnimationFrame(() => {
      animateTracks = true;
    });
  });

  const resizeObserver = new ResizeObserver(() => {
    syncAllTracks();
    if (hoverBox.visible) hoverBox = { ...hoverBox, visible: false };
  });
  if (railEl) resizeObserver.observe(railEl);
  if (sortTrackEl) resizeObserver.observe(sortTrackEl);
  if (typeTrackEl) resizeObserver.observe(typeTrackEl);
  if (currencyTrackEl) resizeObserver.observe(currencyTrackEl);

  let disposed = false;
  void document.fonts?.ready.then(() => {
    if (!disposed) syncAllTracks();
  });

  return () => {
    disposed = true;
    stopMotionObserver();
    document.removeEventListener("visibilitychange", syncVisibility);
    window.removeEventListener("keydown", handleGlobalKeydown);
    cancelAnimationFrame(frame1);
    if (frame2) cancelAnimationFrame(frame2);
    if (sheenFrame) cancelAnimationFrame(sheenFrame);
    resizeObserver.disconnect();
  };
});
</script>

<!-- Mulverse Living Digital Atlas — Precision Architectural Command Instrument -->
<header
	id="store-categories"
	class="atlas-command store-container scroll-mt-[calc(var(--store-header-height)+1rem)] pt-[calc(var(--store-header-height)+2rem)] pb-3 sm:pt-[calc(var(--store-header-height)+2.75rem)]"
>
	<!-- 1. Precision Optical Aperture Search Instrument (Pure Monochrome Geometry & Motion) -->
	<div
		bind:this={searchWrapEl}
		role="search"
		data-active={isSearchActive ? "true" : "false"}
		data-hovered={isSearchHovered ? "true" : "false"}
		onpointermove={handleSearchPointerMove}
		onpointerleave={handleSearchPointerLeave}
		class="atlas-aperture group relative flex items-center border-y border-[var(--store-hairline)] bg-transparent px-3.5 py-4 transition-[border-color] duration-300 sm:px-6 sm:py-5.5"
	>
		<!-- Pointer-Tracking Specular Hairlines on Top & Bottom Architectural Rules -->
		<span class="atlas-aperture-sheen atlas-aperture-sheen-top pointer-events-none absolute inset-x-0 -top-px h-px" aria-hidden="true"></span>
		<span class="atlas-aperture-sheen atlas-aperture-sheen-bot pointer-events-none absolute inset-x-0 -bottom-px h-px" aria-hidden="true"></span>

		<!-- Four Leica-Style Corner Caliper Registration Brackets (Tighten inward on focus/hover) -->
		<span class="atlas-bracket atlas-bracket-tl" aria-hidden="true"></span>
		<span class="atlas-bracket atlas-bracket-tr" aria-hidden="true"></span>
		<span class="atlas-bracket atlas-bracket-bl" aria-hidden="true"></span>
		<span class="atlas-bracket atlas-bracket-br" aria-hidden="true"></span>

		<!-- Precision Expanding Focus Caliper Beam + Anchor Vertex -->
		<span class="atlas-search-beam pointer-events-none absolute inset-x-0 -bottom-px h-[1.5px] bg-foreground" aria-hidden="true">
			<span class="atlas-search-beam-dot"></span>
		</span>

		<label class="sr-only" for="catalog-index-search">
			{m.store_search_label({}, { locale })}
		</label>

		<!-- Bespoke Mulverse Kinetic Optical Reticle-Lens Icon -->
		<button
			type="button"
			tabindex="-1"
			onclick={() => inputEl?.focus()}
			class="atlas-lens-trigger relative me-3 grid size-9 shrink-0 cursor-text place-items-center text-foreground/58 transition-colors duration-250 sm:me-4 sm:size-11"
			aria-hidden="true"
		>
			<svg
				class="atlas-lens-svg size-6 sm:size-7"
				viewBox="0 0 28 28"
				fill="none"
				stroke="currentColor"
			>
				<!-- Outer Compass Reticle Ring (rotates smoothly on hover/focus) -->
				<g class="atlas-lens-ring">
					<circle cx="12.5" cy="12.5" r="9.8" stroke-width="1" stroke-dasharray="3.2 4.2" opacity="0.45" />
					<line x1="12.5" y1="0.8" x2="12.5" y2="3.2" stroke-width="1.2" stroke-linecap="round" opacity="0.65" />
					<line x1="12.5" y1="21.8" x2="12.5" y2="24.2" stroke-width="1.2" stroke-linecap="round" opacity="0.65" />
					<line x1="0.8" y1="12.5" x2="3.2" y2="12.5" stroke-width="1.2" stroke-linecap="round" opacity="0.65" />
					<line x1="21.8" y1="12.5" x2="24.2" y2="12.5" stroke-width="1.2" stroke-linecap="round" opacity="0.65" />
				</g>
				<!-- Core Precision Optical Lens -->
				<circle class="atlas-lens-core" cx="12.5" cy="12.5" r="5.6" stroke-width="1.65" />
				<path class="atlas-lens-stem" d="M17.1 17.1L23.5 23.5" stroke-width="1.8" stroke-linecap="round" />
			</svg>
		</button>

		<!-- Input & Living Specimen Typewriter Stage -->
		<div class="relative flex min-w-0 flex-1 items-center">
			<input
				bind:this={inputEl}
				id="catalog-index-search"
				bind:value={query}
				type="search"
				autocomplete="off"
				spellcheck="false"
				aria-label={m.store_search_label({}, { locale })}
				placeholder={showTypewriter
					? ""
					: m.store_search_placeholder({}, { locale })}
				oninput={(event) => {
					if (event.currentTarget.value.trim().length > 0) {
						if (selectedCategory !== "") onSelectCategory("");
						if (typeFilter !== "all") onSelectTypeFilter("all");
					}
				}}
				onfocus={() => (isFocused = true)}
				onblur={() => (isFocused = false)}
				onkeydown={(event) => {
					if (event.key === "Enter" && query.trim()) {
						event.preventDefault();
						onSubmitQuery?.(searchWrapEl);
					} else if (event.key === "Escape") {
						if (query) {
							query = "";
						} else {
							inputEl?.blur();
						}
					}
				}}
				class="w-full min-w-0 bg-transparent py-1 text-[1.2rem] font-medium tracking-[-0.02em] text-foreground outline-none placeholder:font-normal placeholder:text-foreground/42 rtl:tracking-normal sm:text-[1.75rem] lg:text-[2.05rem] [&::-webkit-search-cancel-button]:hidden"
			/>

			{#if showTypewriter}
				<span
					class="pointer-events-none absolute inset-x-0 flex items-center gap-2.5 overflow-hidden whitespace-nowrap text-[1.2rem] text-foreground/48 transition-opacity duration-150 group-focus-within:opacity-0 sm:gap-3.5 sm:text-[1.75rem] lg:text-[2.05rem]"
					aria-hidden="true"
				>
					<span class="font-normal">
						{m.store_search_prefix({}, { locale })}
					</span>
					{#if currentSuggestion}
						{#key currentSuggestion.slug}
							<span
								class={`atlas-specimen-logo inline-flex shrink-0 items-center justify-center transition-opacity duration-200 ${
									typedName.length > 0 ? "opacity-100" : "opacity-0"
								}`}
							>
								<AppLogo
									app={currentSuggestion}
									{locale}
									size={30}
									framed={false}
									decorative
								/>
							</span>
						{/key}
					{/if}
					<!-- Word + Live Walking Cursor grouped in the word's natural script direction -->
					<span
						dir={currentWordIsRtl ? "rtl" : "ltr"}
						class="inline-flex items-center gap-[2px]"
					>
						<span class="font-semibold tracking-[-0.025em] text-foreground rtl:tracking-normal">{typedName}</span>
						<span
							data-solid={isCaretSolid ? "true" : "false"}
							class="atlas-serif-caret relative inline-block h-6 w-[1.75px] bg-foreground sm:h-8"
							style={shouldAnimateTypewriter
								? undefined
								: "animation-play-state:paused"}
						></span>
					</span>
				</span>
			{/if}
		</div>

		<!-- Trailing Architectural Action Console (Submit / Clear / Interactive Slash Keycap) -->
		<div class="ms-3 flex shrink-0 items-center gap-2 sm:ms-4">
			{#if query}
				<button
					type="button"
					onclick={() => onSubmitQuery?.(searchWrapEl)}
					aria-label={m.store_search_label({}, { locale })}
					class="group/go inline-flex h-8.5 cursor-pointer items-center gap-1.5 border border-foreground bg-foreground px-3 text-[12px] font-medium text-background transition-transform duration-180 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:h-9 sm:px-3.5"
				>
					<ArrowRight class="size-3.5 transition-transform duration-200 group-hover/go:translate-x-0.5 rtl:rotate-180 rtl:group-hover/go:-translate-x-0.5" aria-hidden="true" />
				</button>

				<span class="h-4.5 w-px bg-[var(--store-hairline-strong)]" aria-hidden="true"></span>

				<button
					type="button"
					class="group/clear grid size-8.5 cursor-pointer place-items-center border border-[var(--store-hairline-strong)] bg-transparent text-foreground/65 transition-colors hover:border-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring sm:size-9"
					aria-label={m.store_search_clear({}, { locale })}
					onclick={clearSearch}
				>
					<X class="size-4 transition-transform duration-240 group-hover/clear:rotate-90" aria-hidden="true" />
				</button>
			{:else}
				<button
					type="button"
					onclick={() => inputEl?.focus()}
					title={m.store_search_shortcut({}, { locale })}
					aria-label={m.store_search_shortcut({}, { locale })}
					class="atlas-keycap hidden h-8.5 min-w-8.5 cursor-pointer items-center justify-center border border-[var(--store-hairline-strong)] bg-transparent px-2 font-mono text-[12px] font-medium text-foreground/58 transition-all duration-200 hover:border-foreground hover:text-foreground active:scale-95 sm:inline-flex"
				>
					/
				</button>
			{/if}
		</div>
	</div>

	<!-- 2. Open Horizontal Living Realm Rail (Vernier Caliper Beam + Animated Glyphs, Zero Boxes) -->
	<nav
		class="scrollbar-none store-rail-fade -mx-1 mt-4 overflow-x-auto px-1 sm:mt-5 lg:mx-0 lg:overflow-visible lg:px-0"
		aria-label={m.store_category_label({}, { locale })}
	>
		<div
			bind:this={railEl}
			role="presentation"
			onpointerleave={handleRailLeave}
			class="relative flex w-max min-w-full snap-x snap-mandatory items-center justify-between gap-2 border-b border-[var(--store-hairline)] pb-2.5 pt-0.5 sm:gap-2.5 lg:w-full lg:gap-1"
		>
			<!-- Pointer Hover Tracker Line -->
			<span
				class="atlas-realm-hover pointer-events-none absolute -bottom-px left-0 h-px bg-foreground/35"
				data-visible={hoverBox.visible ? "true" : "false"}
				style={`transform:translate3d(${hoverBox.x}px,0,0);width:${hoverBox.width}px;`}
				aria-hidden="true"
			></span>

			<!-- Gliding Active Realm Precision Vernier Caliper Beam (Twin End-Ticks + Center Diamond) -->
			<span
				class="atlas-realm-beam pointer-events-none absolute -bottom-px left-0 h-[1.5px] bg-foreground"
				data-visible={cursorBox.visible ? "true" : "false"}
				data-glide={animateTracks ? "true" : "false"}
				style={`transform:translate3d(${cursorBox.x}px,0,0);width:${cursorBox.width}px;`}
				aria-hidden="true"
			>
				<span class="atlas-beam-tick atlas-beam-tick-s"></span>
				<span class="atlas-realm-vertex"></span>
				<span class="atlas-beam-tick atlas-beam-tick-e"></span>
			</span>

			{#each stations as station, index (station.id || "__all__")}
				{@const isSelected = selectedCategory === station.id}
				<button
					type="button"
					data-cat-id={station.id}
					data-active={isSelected ? "true" : "false"}
					aria-pressed={isSelected}
					onpointerenter={(event) => handleHoverEnter(station.id, event)}
					onkeydown={(event) => handleRealmKeydown(event, index)}
					onclick={(event) => triggerCategory(station.id, event)}
					class={`atlas-realm-btn group/realm relative z-[1] flex shrink-0 snap-center cursor-pointer items-center gap-2 bg-transparent px-2.5 py-2 text-start select-none transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:px-2 xl:px-3 ${
						isSelected
							? "text-foreground"
							: "text-foreground/56 hover:text-foreground"
					}`}
				>
					{#key isSelected ? `pulse-${station.id}-${selectionPulse}` : station.id}
						<span
							class={`inline-flex shrink-0 items-center justify-center transition-colors duration-250 ${
								station.id === "deals"
									? isSelected
										? "text-[var(--store-verified)]"
										: "text-[var(--store-verified)]/80 group-hover/realm:text-[var(--store-verified)]"
									: isSelected
										? "text-foreground"
										: "text-foreground/46 group-hover/realm:text-foreground"
							}`}
						>
							{#if station.id === "deals"}
								<svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
									<path d="M12 2.5L14.4 9.6L21.5 12L14.4 14.4L12 21.5L9.6 14.4L2.5 12L9.6 9.6L12 2.5Z" />
								</svg>
							{:else}
								<AtlasGlyph
									categoryId={station.id}
									size={18}
									active={isSelected}
								/>
							{/if}
						</span>
					{/key}
					<span
						class={`whitespace-nowrap text-[14px] leading-none tracking-[-0.01em] rtl:tracking-normal sm:text-[14.5px] ${
							isSelected ? "font-semibold" : "font-medium"
						}`}
					>
						{station.label}
					</span>
				</button>
			{/each}
		</div>
	</nav>

	<!-- Active Realm Editorial Whisper (smoothly expands only when a specific realm is active) -->
	<div
		class="atlas-realm-whisper grid transition-[grid-template-rows,opacity] duration-300 ease-out"
		data-open={activeStation.description ? "true" : "false"}
	>
		<div class="overflow-hidden">
			{#if activeStation.description}
				<p class="pt-3.5 text-[14px] leading-relaxed text-foreground/68 sm:text-[14.5px]">
					<span class="me-2 inline-block size-1.5 rotate-45 bg-foreground/75 align-middle" aria-hidden="true"></span>
					{activeStation.description}
				</p>
			{/if}
		</div>
	</div>

	<!-- 3. Precision Architectural Control Band: Sort · Type Scope · View Density · Reset -->
	<div
		class="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 sm:mt-5"
	>
		<!-- Start: Kinetic Hairline Sort Control -->
		<div
			bind:this={sortTrackEl}
			class="relative inline-flex items-center gap-4 border-b border-[var(--store-hairline)] pb-1.5"
			role="group"
			aria-label={m.store_sort_label({}, { locale })}
		>
			<span
				class="atlas-control-line pointer-events-none absolute -bottom-px left-0 h-[1.5px] bg-foreground"
				data-visible={sortPill.visible ? "true" : "false"}
				data-glide={animateTracks ? "true" : "false"}
				style={`transform:translate3d(${sortPill.x}px,0,0);width:${sortPill.width}px;`}
				aria-hidden="true"
			></span>

			{#each sortItems as item (item.value)}
				{@const isCurrentSort = sortKey === item.value}
				<button
					type="button"
					data-sort-key={item.value}
					aria-pressed={isCurrentSort}
					onclick={() => triggerSort(item.value)}
					class={`relative z-[1] cursor-pointer bg-transparent px-0.5 py-1 text-[13px] leading-none transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring sm:text-[13.5px] ${
						isCurrentSort
							? "font-semibold text-foreground"
							: "font-medium text-foreground/52 hover:text-foreground"
					}`}
				>
					{item.label}
				</button>
			{/each}
		</div>

		<!-- End: Product Format Scope + Precision Crosshair Density Switcher + Reset -->
		<div class="flex flex-wrap items-center gap-4 sm:gap-5">
			<!-- Type Scope (All · Subscriptions · API Credits) -->
			<div
				bind:this={typeTrackEl}
				class="relative inline-flex items-center gap-4 border-b border-[var(--store-hairline)] pb-1.5"
				role="group"
				aria-label={m.catalog_type_filter_label({}, { locale })}
			>
				<span
					class="atlas-control-line pointer-events-none absolute -bottom-px left-0 h-[1.5px] bg-foreground"
					data-visible={typePill.visible ? "true" : "false"}
					data-glide={animateTracks ? "true" : "false"}
					style={`transform:translate3d(${typePill.x}px,0,0);width:${typePill.width}px;`}
					aria-hidden="true"
				></span>

				{#each typeItems as item (item.value)}
					{@const isCurrentType = typeFilter === item.value}
					<button
						type="button"
						data-type-key={item.value}
						aria-pressed={isCurrentType}
						onclick={() => triggerType(item.value)}
						class={`relative z-[1] cursor-pointer bg-transparent px-0.5 py-1 text-[13px] leading-none transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring sm:text-[13.5px] ${
							isCurrentType
								? "font-semibold text-foreground"
								: "font-medium text-foreground/52 hover:text-foreground"
						}`}
					>
						{item.label}
					</button>
				{/each}
			</div>

			<!-- Currency Scope (YER · SAR · USD · Zero-Lag Gliding Hairline) -->
			<div
				bind:this={currencyTrackEl}
				class="relative inline-flex items-center gap-3.5 border-b border-[var(--store-hairline)] pb-1.5"
				role="group"
				aria-label={locale === "ar" ? "عملة العرض" : "Display currency"}
			>
				<span
					class="atlas-control-line pointer-events-none absolute -bottom-px left-0 h-[1.5px] bg-foreground"
					data-visible={currencyPill.visible ? "true" : "false"}
					data-glide={animateTracks ? "true" : "false"}
					style={`transform:translate3d(${currencyPill.x}px,0,0);width:${currencyPill.width}px;`}
					aria-hidden="true"
				></span>

				{#each STORE_CURRENCY_OPTIONS as item (item.code)}
					{@const isCurrentCurrency = activeCurrency === item.code}
					<button
						type="button"
						data-currency-key={item.code}
						aria-pressed={isCurrentCurrency}
						onclick={() => setStoreCurrency(item.code)}
						class={`store-nums relative z-[1] cursor-pointer bg-transparent px-0.5 py-1 text-[13px] leading-none whitespace-nowrap transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring sm:text-[13.5px] ${
							isCurrentCurrency
								? "font-semibold text-foreground"
								: "font-medium text-foreground/52 hover:text-foreground"
						}`}
					>
						{locale === "ar" ? item.stripLabelAr : item.stripLabelEn}
					</button>
				{/each}
			</div>

			<!-- Desktop Grid / Comparison List Switcher (Hairline Corner-Bracket Lock) -->
			<div class="hidden items-center gap-1.5 sm:inline-flex">
				<button
					type="button"
					aria-pressed={viewMode === "grid"}
					aria-label={m.catalog_view_grid({}, { locale })}
					title={m.catalog_view_grid({}, { locale })}
					data-active={viewMode === "grid" ? "true" : "false"}
					onclick={() => onSelectViewMode("grid")}
					class={`atlas-view-btn relative grid size-8 cursor-pointer place-items-center transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-ring ${
						viewMode === "grid"
							? "text-foreground"
							: "text-foreground/40 hover:text-foreground"
					}`}
				>
					<span class="atlas-view-tick atlas-view-tl" aria-hidden="true"></span>
					<span class="atlas-view-tick atlas-view-br" aria-hidden="true"></span>
					<svg class="size-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
						<rect x="2" y="2" width="5" height="5" rx="0.5" />
						<rect x="9" y="2" width="5" height="5" rx="0.5" />
						<rect x="2" y="9" width="5" height="5" rx="0.5" />
						<rect x="9" y="9" width="5" height="5" rx="0.5" />
					</svg>
				</button>
				<button
					type="button"
					aria-pressed={viewMode === "list"}
					aria-label={m.catalog_view_list({}, { locale })}
					title={m.catalog_view_list({}, { locale })}
					data-active={viewMode === "list" ? "true" : "false"}
					onclick={() => onSelectViewMode("list")}
					class={`atlas-view-btn relative grid size-8 cursor-pointer place-items-center transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-ring ${
						viewMode === "list"
							? "text-foreground"
							: "text-foreground/40 hover:text-foreground"
					}`}
				>
					<span class="atlas-view-tick atlas-view-tl" aria-hidden="true"></span>
					<span class="atlas-view-tick atlas-view-br" aria-hidden="true"></span>
					<svg class="size-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" aria-hidden="true">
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
						pulseMascot(240);
						onResetFilters();
					}}
					class="group/reset inline-flex cursor-pointer items-center gap-1.5 bg-transparent px-1 py-1 text-[13px] font-medium text-foreground/60 transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
				>
					<svg class="size-3.5 transition-transform duration-300 group-hover/reset:-rotate-90" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<path d="M3 7.5A5 5 0 1 1 4.4 11" />
						<path d="M3 4.2V7.5H6.3" />
					</svg>
					<span class="underline decoration-foreground/25 underline-offset-4 group-hover/reset:decoration-foreground/75">{m.store_clear_filters({}, { locale })}</span>
				</button>
			{/if}
		</div>
	</div>
</header>

<style>
	.atlas-command {
		contain: layout style;
	}

	/* ── 1. Precision Optical Aperture Search Instrument ── */
	.atlas-aperture:hover,
	.atlas-aperture[data-active="true"] {
		border-color: var(--store-hairline-strong);
	}

	/* Pointer-Tracking Monochrome Hairline Edge Sheen */
	.atlas-aperture-sheen {
		opacity: 0;
		background: radial-gradient(
			220px circle at var(--sx, 50%) 50%,
			color-mix(in oklch, var(--foreground) 62%, transparent),
			transparent 72%
		);
		transition: opacity 280ms ease;
	}

	.atlas-aperture[data-hovered="true"] .atlas-aperture-sheen,
	.atlas-aperture[data-active="true"] .atlas-aperture-sheen {
		opacity: 1;
	}

	/* Leica-Style Architectural Corner Registration Brackets */
	.atlas-bracket {
		position: absolute;
		width: 10px;
		height: 10px;
		pointer-events: none;
		border-color: color-mix(in oklch, var(--foreground) 34%, transparent);
		transition:
			transform 320ms cubic-bezier(0.22, 1, 0.36, 1),
			border-color 240ms ease,
			width 280ms cubic-bezier(0.22, 1, 0.36, 1),
			height 280ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.atlas-bracket-tl {
		top: -1px;
		left: -1px;
		border-top: 1.5px solid;
		border-left: 1.5px solid;
	}

	.atlas-bracket-tr {
		top: -1px;
		right: -1px;
		border-top: 1.5px solid;
		border-right: 1.5px solid;
	}

	.atlas-bracket-bl {
		bottom: -1px;
		left: -1px;
		border-bottom: 1.5px solid;
		border-left: 1.5px solid;
	}

	.atlas-bracket-br {
		bottom: -1px;
		right: -1px;
		border-bottom: 1.5px solid;
		border-right: 1.5px solid;
	}

	.atlas-aperture:hover .atlas-bracket,
	.atlas-aperture[data-active="true"] .atlas-bracket {
		border-color: var(--foreground);
		width: 13px;
		height: 13px;
	}

	/* Kinetic Optical Reticle-Lens Icon */
	.atlas-lens-ring,
	.atlas-lens-core,
	.atlas-lens-stem {
		transform-box: fill-box;
		transform-origin: center;
		transition:
			transform 420ms cubic-bezier(0.22, 1, 0.36, 1),
			opacity 240ms ease;
	}

	.atlas-aperture:hover .atlas-lens-trigger,
	.atlas-aperture[data-active="true"] .atlas-lens-trigger {
		color: var(--foreground);
	}

	.atlas-aperture:hover .atlas-lens-ring {
		transform: rotate(30deg);
		opacity: 0.8;
	}

	.atlas-aperture[data-active="true"] .atlas-lens-ring {
		transform: rotate(90deg) scale(1.06);
		opacity: 1;
	}

	.atlas-aperture[data-active="true"] .atlas-lens-core {
		transform: scale(0.92);
	}

	.atlas-aperture[data-active="true"] .atlas-lens-stem {
		transform: translate(0.6px, 0.6px);
	}

	/* Smooth Transparent Logo Entry (Zero brackets or plates) */
	.atlas-specimen-logo {
		animation: specimen-logo-in 260ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	@keyframes specimen-logo-in {
		from {
			opacity: 0;
			transform: scale(0.86);
		}
		to {
			opacity: 1;
			transform: scale(1);
		}
	}

	/* Human-Like Precision Caret: Solid while typing/deleting, smooth blink at rest */
	.atlas-serif-caret {
		animation: atlas-caret-pulse 1.05s cubic-bezier(0.4, 0, 0.2, 1) infinite;
	}

	.atlas-serif-caret[data-solid="true"] {
		animation: none;
		opacity: 1;
	}

	@keyframes atlas-caret-pulse {
		0%, 45% {
			opacity: 1;
		}
		55%, 95% {
			opacity: 0.08;
		}
		100% {
			opacity: 1;
		}
	}

	/* Expanding Caliper Focus Beam */
	.atlas-search-beam {
		transform-origin: left center;
		transform: scaleX(0);
		transition: transform 380ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	:global([dir="rtl"]) .atlas-search-beam {
		transform-origin: right center;
	}

	.atlas-aperture[data-active="true"] .atlas-search-beam {
		transform: scaleX(1);
	}

	.atlas-search-beam-dot {
		position: absolute;
		top: 50%;
		inset-inline-end: 0;
		width: 4.5px;
		height: 4.5px;
		background-color: var(--foreground);
		transform: translate(50%, -50%) rotate(45deg);
	}

	:global([dir="rtl"]) .atlas-search-beam-dot {
		transform: translate(-50%, -50%) rotate(45deg);
	}

	/* ── 2. Gliding Vernier Caliper Realm Rail ── */
	.atlas-realm-hover {
		opacity: 0;
		will-change: transform, width, opacity;
		transition:
			transform 240ms cubic-bezier(0.22, 1, 0.36, 1),
			width 240ms cubic-bezier(0.22, 1, 0.36, 1),
			opacity 160ms ease;
	}

	.atlas-realm-hover[data-visible="true"] {
		opacity: 1;
	}

	.atlas-realm-beam {
		opacity: 0;
		will-change: transform, width;
	}

	.atlas-realm-beam[data-visible="true"] {
		opacity: 1;
	}

	.atlas-realm-beam[data-glide="true"] {
		transition:
			transform 380ms cubic-bezier(0.22, 1, 0.36, 1),
			width 380ms cubic-bezier(0.22, 1, 0.36, 1),
			opacity 180ms ease;
	}

	.atlas-beam-tick {
		position: absolute;
		bottom: 0;
		width: 1px;
		height: 5px;
		background-color: var(--foreground);
	}

	.atlas-beam-tick-s {
		left: 0;
	}

	.atlas-beam-tick-e {
		right: 0;
	}

	.atlas-realm-vertex {
		position: absolute;
		top: 50%;
		left: 50%;
		width: 4.5px;
		height: 4.5px;
		background-color: var(--foreground);
		transform: translate(-50%, -50%) rotate(45deg);
	}

	/* Active Realm Editorial Whisper */
	.atlas-realm-whisper {
		grid-template-rows: 0fr;
		opacity: 0;
	}

	.atlas-realm-whisper[data-open="true"] {
		grid-template-rows: 1fr;
		opacity: 1;
	}

	/* ── 3. Kinetic Hairline Control Lines & View Switcher Crosshairs ── */
	.atlas-control-line {
		opacity: 0;
		will-change: transform, width;
	}

	.atlas-control-line[data-visible="true"] {
		opacity: 1;
	}

	.atlas-control-line[data-glide="true"] {
		transition:
			transform 300ms cubic-bezier(0.22, 1, 0.36, 1),
			width 300ms cubic-bezier(0.22, 1, 0.36, 1),
			opacity 150ms ease;
	}

	.atlas-view-tick {
		position: absolute;
		width: 5px;
		height: 5px;
		pointer-events: none;
		border-color: var(--foreground);
		opacity: 0;
		transform: scale(0.6);
		transition:
			opacity 200ms ease,
			transform 240ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.atlas-view-tl {
		top: 0;
		left: 0;
		border-top: 1.5px solid;
		border-left: 1.5px solid;
	}

	.atlas-view-br {
		right: 0;
		bottom: 0;
		border-right: 1.5px solid;
		border-bottom: 1.5px solid;
	}

	.atlas-view-btn[data-active="true"] .atlas-view-tick {
		opacity: 1;
		transform: scale(1);
	}

	@media (prefers-reduced-motion: reduce) {
		.atlas-aperture-sheen,
		.atlas-bracket,
		.atlas-lens-ring,
		.atlas-lens-core,
		.atlas-lens-stem,
		.atlas-specimen-logo,
		.atlas-serif-caret,
		.atlas-search-beam,
		.atlas-realm-hover,
		.atlas-realm-beam,
		.atlas-realm-vertex,
		.atlas-realm-whisper,
		.atlas-control-line,
		.atlas-view-tick {
			animation: none !important;
			transition: none !important;
		}
	}
</style>
