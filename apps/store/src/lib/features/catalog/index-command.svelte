<script lang="ts">
import type { App, Category } from "@mulverse/catalog";
import { getText } from "@mulverse/catalog";
import { observeReducedMotion } from "@mulverse/ui";
import { Search, X } from "@mulverse/ui/icons";
import { onMount, tick } from "svelte";
import type { StoreSortKey, StoreTypeFilter } from "#lib/catalog-helpers.js";
import AppLogo from "#lib/components/app-logo.svelte";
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
  description: string;
  accent: string;
};

const stations = $derived<RealmStation[]>([
  {
    id: "",
    label: m.store_all_categories({}, { locale }),
    description: "",
    accent: "var(--primary)",
  },
  ...categories.map((category) => ({
    id: category.id,
    label: getText(category.name, locale),
    description: category.description
      ? getText(category.description, locale)
      : "",
    accent: category.accent,
  })),
]);

	const activeStation = $derived(
		stations.find((station) => station.id === selectedCategory) ??
			stations[0],
	);

	const sortItems = $derived<Array<{ value: StoreSortKey; label: string }>>([
		{ value: "featured", label: m.store_sort_featured({}, { locale }) },
		{ value: "price-asc", label: m.store_sort_price_asc({}, { locale }) },
		{ value: "name", label: m.store_sort_name({}, { locale }) },
	]);

	const typeItems = $derived<
		Array<{ value: StoreTypeFilter; label: string }>
	>([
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
const isSearchActive = $derived(isFocused || query.trim().length > 0);

// Realm geometric coordinate rail state
let railEl = $state<HTMLDivElement | null>(null);
let cursorBox = $state({ x: 0, width: 0, visible: false });
let hoverBox = $state({ x: 0, width: 0, visible: false });
let animateTracks = $state(false);
let selectionPulse = $state(0);

// Sliding pill states for Sort & Type controls
let sortTrackEl = $state<HTMLDivElement | null>(null);
let sortPill = $state({ x: 0, width: 0, visible: false });

let typeTrackEl = $state<HTMLDivElement | null>(null);
let typePill = $state({ x: 0, width: 0, visible: false });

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
		const next = measureElement(
			railEl,
			`button[data-cat-id="${escapedId}"]`,
		);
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

function syncAllTracks(): void {
  syncRailCursor();
  syncSortPill();
  syncTypePill();
}

	function handleHoverEnter(categoryId: string, event: PointerEvent): void {
		if (event.pointerType !== "mouse" || categoryId === selectedCategory) {
			hoverBox = { ...hoverBox, visible: false };
			return;
		}
		const escapedId = categoryId.replace(/"/g, '\\"');
		const next = measureElement(
			railEl,
			`button[data-cat-id="${escapedId}"]`,
		);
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
			typeof document !== "undefined" &&
			document.documentElement.dir === "rtl";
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
        timer = window.setTimeout(step, 1600);
      } else {
        timer = window.setTimeout(step, 70);
      }
      return;
    }

    charIndex = Math.max(0, charIndex - 1);
    typedName = target.slice(0, charIndex);
    if (charIndex === 0) {
      deleting = false;
      activeSuggestionIndex = (activeSuggestionIndex + 1) % names.length;
      timer = window.setTimeout(step, 300);
    } else {
      timer = window.setTimeout(step, 36);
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
  void tick().then(syncSortPill);
});

$effect(() => {
  typeFilter;
  locale;
  void tick().then(syncTypePill);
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
			if (
				event.key !== "/" ||
				event.metaKey ||
				event.ctrlKey ||
				event.altKey
			) {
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
			resizeObserver.disconnect();
		};
	});
</script>

<!-- Mulverse Living Digital Atlas — Open Architectural Command Deck -->
<header
	id="store-categories"
	class="atlas-command store-container scroll-mt-[calc(var(--store-header-height)+1rem)] pt-[calc(var(--store-header-height)+2.25rem)] pb-3 sm:pt-[calc(var(--store-header-height)+3rem)]"
	style={`--active-realm:${activeStation?.accent ?? "var(--primary)"};`}
>
	<!-- 1. Open Monumental Search Command Stage -->
	<div
		bind:this={searchWrapEl}
		data-active={isSearchActive ? "true" : "false"}
		class="atlas-search-stage group relative flex items-center border-b border-[var(--store-hairline-strong)] pb-4 transition-colors duration-250 sm:pb-5"
	>
		<!-- Precision Caliper Focus Beam (expands cleanly from inline-start edge) -->
		<span
			class="atlas-search-beam pointer-events-none absolute inset-x-0 -bottom-px h-[2px]"
			aria-hidden="true"
		></span>

		<label class="sr-only" for="catalog-index-search">
			{m.store_search_label({}, { locale })}
		</label>

		<span
			class="atlas-search-icon pointer-events-none inline-flex shrink-0 items-center justify-center text-foreground/60 transition-colors duration-250"
			aria-hidden="true"
		>
			<Search class="size-5.5 sm:size-6.5" strokeWidth={1.85} />
		</span>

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
				class="w-full min-w-0 bg-transparent px-3.5 text-[1.2rem] font-medium tracking-[-0.02em] text-foreground outline-none placeholder:font-normal placeholder:text-foreground/45 rtl:tracking-normal sm:px-5 sm:text-[1.7rem] lg:text-[1.95rem] [&::-webkit-search-cancel-button]:hidden"
			/>

			{#if showTypewriter}
				<span
					class="pointer-events-none absolute inset-x-3.5 flex items-center gap-2.5 overflow-hidden whitespace-nowrap text-[1.2rem] text-foreground/55 transition-opacity duration-150 group-focus-within:opacity-0 sm:inset-x-5 sm:gap-3 sm:text-[1.7rem] lg:text-[1.95rem]"
					aria-hidden="true"
				>
					<span class="font-normal">
						{m.store_search_prefix({}, { locale })}
					</span>
					{#if currentSuggestion && typedName.length > 0}
						<span class="inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-[var(--store-surface-elevated)] transition-opacity duration-150 sm:size-8.5">
							<AppLogo
								app={currentSuggestion}
								{locale}
								size={24}
								framed={false}
								decorative
							/>
						</span>
					{/if}
					<span class="font-semibold text-foreground" dir="auto">{typedName}</span>
					<span
						class="store-caret inline-block h-6 w-[2px] rounded-full bg-[var(--active-ink)] sm:h-8"
						style={shouldAnimateTypewriter
							? undefined
							: "animation-play-state:paused"}
					></span>
				</span>
			{/if}
		</div>

		<div class="flex shrink-0 items-center gap-2">
			{#if query}
				<button
					type="button"
					class="grid size-9.5 cursor-pointer place-items-center rounded-full bg-[var(--store-surface-elevated)] text-foreground/75 transition-colors hover:bg-[var(--store-surface-hover)] hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
					aria-label={m.store_search_clear({}, { locale })}
					onclick={clearSearch}
				>
					<X class="size-4.5" aria-hidden="true" />
				</button>
			{:else}
				<kbd
					class="hidden items-center justify-center rounded-md border border-[var(--store-hairline-strong)] bg-[var(--store-surface-elevated)] px-2.5 py-1 font-mono text-xs font-medium text-foreground/65 sm:inline-flex"
					title={m.store_search_shortcut({}, { locale })}
				>
					/
				</kbd>
			{/if}
		</div>
	</div>

	<!-- 2. Open Horizontal Living Realm Rail -->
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
			<!-- Subtle Active Realm Tonal Plate -->
			<span
				class="atlas-realm-plate pointer-events-none absolute top-0.5 bottom-2.5 left-0 rounded-lg"
				data-visible={cursorBox.visible ? "true" : "false"}
				data-glide={animateTracks ? "true" : "false"}
				style={`transform:translate3d(${cursorBox.x}px,0,0);width:${cursorBox.width}px;`}
				aria-hidden="true"
			></span>

			<!-- Pointer Hover Tracker Line -->
			<span
				class="atlas-realm-hover pointer-events-none absolute -bottom-px left-0 h-[1.5px] bg-foreground/30"
				data-visible={hoverBox.visible ? "true" : "false"}
				style={`transform:translate3d(${hoverBox.x}px,0,0);width:${hoverBox.width}px;`}
				aria-hidden="true"
			></span>

			<!-- Gliding Active Realm Precision Drafting Beam -->
			<span
				class="atlas-realm-beam pointer-events-none absolute -bottom-px left-0 h-[2px]"
				data-visible={cursorBox.visible ? "true" : "false"}
				data-glide={animateTracks ? "true" : "false"}
				style={`transform:translate3d(${cursorBox.x}px,0,0);width:${cursorBox.width}px;`}
				aria-hidden="true"
			>
				<span class="atlas-realm-vertex"></span>
			</span>

			{#each stations as station, index (station.id || "__all__")}
				{@const isSelected = selectedCategory === station.id}
				<button
					type="button"
					data-cat-id={station.id}
					data-active={isSelected ? "true" : "false"}
					aria-pressed={isSelected}
					style={`--realm-accent:${station.accent};`}
					onpointerenter={(event) =>
						handleHoverEnter(station.id, event)}
					onkeydown={(event) => handleRealmKeydown(event, index)}
					onclick={(event) => triggerCategory(station.id, event)}
					class={`atlas-realm-btn group/realm relative z-[1] flex shrink-0 snap-center cursor-pointer items-center gap-2 rounded-lg bg-transparent px-3 py-2 text-start select-none transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:px-2.5 xl:px-3.5 ${
						isSelected
							? "text-foreground"
							: "text-foreground/68 hover:text-foreground"
					}`}
				>
					{#key isSelected ? `pulse-${station.id}-${selectionPulse}` : station.id}
						<span
							class={`inline-flex shrink-0 items-center justify-center transition-colors duration-250 ${
								isSelected
									? "atlas-realm-ink"
									: "text-foreground/55 group-hover/realm:text-[var(--realm-ink)]"
							}`}
						>
							<AtlasGlyph
								categoryId={station.id}
								size={19}
								active={isSelected}
							/>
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
				<p class="pt-3.5 text-[14px] leading-relaxed text-foreground/70 sm:text-[14.5px]">
					<span class="me-2 inline-block size-1.5 rounded-full bg-[var(--active-ink)] align-middle" aria-hidden="true"></span>
					{activeStation.description}
				</p>
			{/if}
		</div>
	</div>

	<!-- 3. Precision Control Band: Sort · Type Scope · View Density · Reset -->
	<div
		class="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 sm:mt-5"
	>
		<!-- Start: Kinetic Gliding Sort Control -->
		<div
			bind:this={sortTrackEl}
			class="relative inline-flex items-center gap-0.5 rounded-full bg-[var(--store-surface-subtle)] p-1"
			role="group"
			aria-label={m.store_sort_label({}, { locale })}
		>
			<span
				class="atlas-control-pill pointer-events-none absolute top-1 bottom-1 left-0 rounded-full bg-[var(--canvas)] shadow-[0_1px_2px_oklch(0_0_0/6%)] dark:bg-[var(--store-surface-hover)] dark:shadow-none"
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
					class={`relative z-[1] cursor-pointer rounded-full bg-transparent px-3.5 py-1.5 text-[13px] leading-none transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:text-[13.5px] ${
						isCurrentSort
							? "font-semibold text-foreground"
							: "font-medium text-foreground/62 hover:text-foreground"
					}`}
				>
					{item.label}
				</button>
			{/each}
		</div>

		<!-- End: Product Format Scope + Density Switcher + Reset -->
		<div class="flex flex-wrap items-center gap-3 sm:gap-4">
			<!-- Type Scope (All · Subscriptions · API Credits) -->
			<div
				bind:this={typeTrackEl}
				class="relative inline-flex items-center gap-0.5 rounded-full bg-[var(--store-surface-subtle)] p-1"
				role="group"
				aria-label={m.catalog_type_filter_label({}, { locale })}
			>
				<span
					class={`atlas-control-pill pointer-events-none absolute top-1 bottom-1 left-0 rounded-full ${
						typeFilter === "api"
							? "bg-[var(--store-api-soft)]"
							: "bg-[var(--canvas)] shadow-[0_1px_2px_oklch(0_0_0/6%)] dark:bg-[var(--store-surface-hover)] dark:shadow-none"
					}`}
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
						class={`relative z-[1] cursor-pointer rounded-full bg-transparent px-3 py-1.5 text-[13px] leading-none transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:text-[13.5px] ${
							isCurrentType
								? item.value === "api"
									? "font-semibold text-[var(--store-api)]"
									: "font-semibold text-foreground"
								: "font-medium text-foreground/62 hover:text-foreground"
						}`}
					>
						{item.label}
					</button>
				{/each}
			</div>

			<!-- Desktop Grid / Comparison List Switcher -->
			<div class="hidden items-center gap-0.5 rounded-full bg-[var(--store-surface-subtle)] p-1 sm:inline-flex">
				<button
					type="button"
					aria-pressed={viewMode === "grid"}
					aria-label={m.catalog_view_grid({}, { locale })}
					title={m.catalog_view_grid({}, { locale })}
					onclick={() => onSelectViewMode("grid")}
					class={`grid size-8 cursor-pointer place-items-center rounded-full transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-ring ${
						viewMode === "grid"
							? "bg-[var(--canvas)] text-foreground shadow-[0_1px_2px_oklch(0_0_0/6%)] dark:bg-[var(--store-surface-hover)] dark:shadow-none"
							: "text-foreground/52 hover:text-foreground"
					}`}
				>
					<svg class="size-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.55" aria-hidden="true">
						<rect x="2" y="2" width="5" height="5" rx="1" />
						<rect x="9" y="2" width="5" height="5" rx="1" />
						<rect x="2" y="9" width="5" height="5" rx="1" />
						<rect x="9" y="9" width="5" height="5" rx="1" />
					</svg>
				</button>
				<button
					type="button"
					aria-pressed={viewMode === "list"}
					aria-label={m.catalog_view_list({}, { locale })}
					title={m.catalog_view_list({}, { locale })}
					onclick={() => onSelectViewMode("list")}
					class={`grid size-8 cursor-pointer place-items-center rounded-full transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-ring ${
						viewMode === "list"
							? "bg-[var(--canvas)] text-foreground shadow-[0_1px_2px_oklch(0_0_0/6%)] dark:bg-[var(--store-surface-hover)] dark:shadow-none"
							: "text-foreground/52 hover:text-foreground"
					}`}
				>
					<svg class="size-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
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
					class="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium text-foreground/72 transition-colors hover:bg-[var(--store-surface-elevated)] hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
				>
					<svg class="size-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<path d="M3 7.5A5 5 0 1 1 4.4 11" />
						<path d="M3 4.2V7.5H6.3" />
					</svg>
					<span>{m.store_clear_filters({}, { locale })}</span>
				</button>
			{/if}
		</div>
	</div>
</header>

<style>
	.atlas-command {
		--active-ink: color-mix(in oklch, var(--active-realm, var(--primary)) 64%, var(--foreground));
		--active-wash: color-mix(in oklch, var(--active-realm, var(--primary)) 9%, var(--store-surface-elevated));
		contain: layout style;
	}

	:global(.dark) .atlas-command {
		--active-ink: color-mix(in oklch, var(--active-realm, var(--primary)) 76%, white);
		--active-wash: color-mix(in oklch, var(--active-realm, var(--primary)) 14%, var(--store-surface-elevated));
	}

	.atlas-realm-btn {
		--realm-ink: color-mix(in oklch, var(--realm-accent, var(--primary)) 64%, var(--foreground));
	}

	:global(.dark) .atlas-realm-btn {
		--realm-ink: color-mix(in oklch, var(--realm-accent, var(--primary)) 76%, white);
	}

	.atlas-realm-ink {
		color: var(--realm-ink);
	}

	/* Search Caliper Focus Beam */
	.atlas-search-beam {
		background-color: var(--active-ink);
		transform-origin: left center;
		transform: scaleX(0);
		transition:
			transform 360ms cubic-bezier(0.22, 1, 0.36, 1),
			background-color 280ms ease;
	}

	:global([dir="rtl"]) .atlas-search-beam {
		transform-origin: right center;
	}

	.atlas-search-stage[data-active="true"] .atlas-search-beam {
		transform: scaleX(1);
	}

	.atlas-search-stage[data-active="true"] .atlas-search-icon {
		color: var(--active-ink);
	}

	/* Gliding Realm Plate + Beam */
	.atlas-realm-plate {
		opacity: 0;
		background-color: var(--active-wash);
		will-change: transform, width;
	}

	.atlas-realm-plate[data-visible="true"] {
		opacity: 1;
	}

	.atlas-realm-plate[data-glide="true"] {
		transition:
			transform 380ms cubic-bezier(0.22, 1, 0.36, 1),
			width 380ms cubic-bezier(0.22, 1, 0.36, 1),
			background-color 260ms ease,
			opacity 180ms ease;
	}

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
		background-color: var(--active-ink);
		will-change: transform, width;
	}

	.atlas-realm-beam[data-visible="true"] {
		opacity: 1;
	}

	.atlas-realm-beam[data-glide="true"] {
		transition:
			transform 400ms cubic-bezier(0.22, 1, 0.36, 1),
			width 400ms cubic-bezier(0.22, 1, 0.36, 1),
			background-color 280ms ease,
			opacity 180ms ease;
	}

	.atlas-realm-vertex {
		position: absolute;
		top: 50%;
		left: 50%;
		width: 5px;
		height: 5px;
		background-color: var(--active-ink);
		transform: translate(-50%, -50%) rotate(45deg);
		transition: background-color 280ms ease;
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

	/* Kinetic Control Pills (Sort & Type) */
	.atlas-control-pill {
		opacity: 0;
		will-change: transform, width;
	}

	.atlas-control-pill[data-visible="true"] {
		opacity: 1;
	}

	.atlas-control-pill[data-glide="true"] {
		transition:
			transform 300ms cubic-bezier(0.22, 1, 0.36, 1),
			width 300ms cubic-bezier(0.22, 1, 0.36, 1),
			background-color 220ms ease,
			opacity 150ms ease;
	}

	@media (prefers-reduced-motion: reduce) {
		.atlas-search-beam,
		.atlas-realm-plate,
		.atlas-realm-hover,
		.atlas-realm-beam,
		.atlas-realm-vertex,
		.atlas-realm-whisper,
		.atlas-control-pill {
			animation: none !important;
			transition: none !important;
		}
	}
</style>
