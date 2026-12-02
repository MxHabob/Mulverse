<script lang="ts">
import type { Category } from "@mulverse/catalog";
import { getText } from "@mulverse/catalog";
import type { Snippet } from "svelte";
import { onMount, tick } from "svelte";
import CategoryIcon from "#lib/components/category-icon.svelte";
import type { StoreLocale } from "#lib/i18n.js";
import { m } from "#lib/paraglide/messages.js";

type Props = {
  categories: readonly Category[];
  categoryCounts: Map<string, number>;
  totalApps: number;
  filteredCount: number;
  selectedCategory: string;
  locale: StoreLocale;
  onSelect: (categoryId: string, event?: MouseEvent) => void;
  sortControl?: Snippet;
};

let {
  categories,
  categoryCounts,
  totalApps,
  filteredCount,
  selectedCategory,
  locale,
  onSelect,
  sortControl,
}: Props = $props();

type RealmStation = {
  id: string;
  code: string;
  label: string;
  description: string | undefined;
  count: number;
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
    code: "00",
    label: m.store_all_categories({}, { locale }),
    description: undefined,
    count: totalApps,
    accent: "var(--primary)",
    motion: "orbit",
  },
  ...categories.map((category, idx) => ({
    id: category.id,
    code: String(idx + 1).padStart(2, "0"),
    label: getText(category.name, locale),
    description: category.description
      ? getText(category.description, locale)
      : undefined,
    count: categoryCounts.get(category.id) ?? 0,
    accent: category.accent,
    motion: motionByCategory[category.id] ?? "orbit",
  })),
]);

const activeStation = $derived(
  stations.find((station) => station.id === selectedCategory) ?? stations[0],
);

const totalRealmsCode = $derived(String(categories.length).padStart(2, "0"));

let railEl = $state<HTMLDivElement | null>(null);
let cursorBox = $state({ x: 0, width: 0, visible: false });
let hoverBox = $state({ x: 0, width: 0, visible: false });
let animateRail = $state(false);
let selectionPulse = $state(0);

function measureStation(categoryId: string): { x: number; width: number } | null {
  if (!railEl) return null;
  const escapedId = categoryId.replace(/"/g, '\\"');
  const button = railEl.querySelector<HTMLButtonElement>(
    `button[data-cat-id="${escapedId}"]`,
  );
  if (!button) return null;
  const railRect = railEl.getBoundingClientRect();
  const btnRect = button.getBoundingClientRect();
  return {
    x: btnRect.left - railRect.left,
    width: btnRect.width,
  };
}

function syncRailCursor(): void {
  const next = measureStation(selectedCategory);
  if (!next) return;
  cursorBox = { x: next.x, width: next.width, visible: true };
}

function handleHoverEnter(categoryId: string, event: PointerEvent): void {
  if (event.pointerType !== "mouse" || categoryId === selectedCategory) {
    hoverBox = { ...hoverBox, visible: false };
    return;
  }
  const next = measureStation(categoryId);
  if (!next) return;
  hoverBox = { x: next.x, width: next.width, visible: true };
}

function handleRailLeave(): void {
  hoverBox = { ...hoverBox, visible: false };
}

function triggerSelect(categoryId: string, event?: MouseEvent): void {
  hoverBox = { ...hoverBox, visible: false };
  selectionPulse += 1;
  onSelect(categoryId, event);
}

function handleKeydown(event: KeyboardEvent, index: number): void {
  const isRtl =
    typeof document !== "undefined" && document.documentElement.dir === "rtl";
  const nextKey = isRtl ? "ArrowLeft" : "ArrowRight";
  const prevKey = isRtl ? "ArrowRight" : "ArrowLeft";

  let nextIndex = -1;
  if (event.key === nextKey) {
    nextIndex = (index + 1) % stations.length;
  } else if (event.key === prevKey) {
    nextIndex = (index - 1 + stations.length) % stations.length;
  } else if (event.key === "Home") {
    nextIndex = 0;
  } else if (event.key === "End") {
    nextIndex = stations.length - 1;
  }

  if (nextIndex === -1) return;
  event.preventDefault();
  const nextStation = stations[nextIndex];
  if (!nextStation || !railEl) return;
  const buttons = railEl.querySelectorAll<HTMLButtonElement>("button[data-cat-id]");
  const nextBtn = buttons[nextIndex];
  nextBtn?.focus();
  triggerSelect(nextStation.id);
  nextBtn?.scrollIntoView({
    behavior: "smooth",
    inline: "center",
    block: "nearest",
  });
}

$effect(() => {
  selectedCategory;
  locale;
  void tick().then(syncRailCursor);
});

onMount(() => {
  syncRailCursor();
  let readyFrame2 = 0;
  const readyFrame = requestAnimationFrame(() => {
    syncRailCursor();
    readyFrame2 = requestAnimationFrame(() => {
      animateRail = true;
    });
  });

  const resizeObserver = new ResizeObserver(() => {
    syncRailCursor();
    if (hoverBox.visible) {
      hoverBox = { ...hoverBox, visible: false };
    }
  });
  if (railEl) resizeObserver.observe(railEl);

  let disposed = false;
  void document.fonts?.ready.then(() => {
    if (!disposed) syncRailCursor();
  });

  return () => {
    disposed = true;
    cancelAnimationFrame(readyFrame);
    if (readyFrame2) cancelAnimationFrame(readyFrame2);
    resizeObserver.disconnect();
  };
});
</script>

<!-- Mulverse Realm Index — Architecturally Fused with the Catalog Threshold -->
<div
	id="store-categories"
	class="realm-index mb-6 scroll-mt-[calc(var(--store-header-height)+1.25rem)] sm:mb-8"
	style={`--active-realm:${activeStation?.accent ?? "var(--primary)"};`}
>
	<!-- Editorial Threshold Header (Typography + Coordinate + Sort Control) -->
	<div class="flex flex-wrap items-end justify-between gap-4 pb-4 sm:pb-5">
		{#key `${activeStation?.id ?? ""}-${locale}`}
			<div class="realm-stage-enter min-w-0 space-y-1.5">
				<div class="flex items-center gap-2.5 text-[11px] font-medium tracking-[0.06em] text-muted-foreground">
					<span class="store-nums font-mono text-foreground/45" dir="ltr">
						{activeStation?.code ?? "00"} / {totalRealmsCode}
					</span>
					<span class="h-px w-5 bg-[var(--store-hairline-strong)]" aria-hidden="true"></span>
					<span class="realm-accent-ink inline-flex items-center gap-1.5">
						<span
							class="realm-glyph-stage inline-flex"
							data-motion={activeStation?.motion ?? "orbit"}
							data-active="true"
						>
							<CategoryIcon categoryId={activeStation?.id ?? ""} size={15} />
						</span>
						<span class="store-nums font-mono text-[11px] text-muted-foreground" aria-live="polite">
							{m.store_results_found({ count: filteredCount }, { locale })}
						</span>
					</span>
					{#if selectedCategory !== ""}
						<span class="text-foreground/20" aria-hidden="true">/</span>
						<button
							type="button"
							class="cursor-pointer text-[11px] font-medium text-muted-foreground underline decoration-foreground/20 underline-offset-4 transition-colors hover:text-foreground hover:decoration-foreground/50"
							onclick={() => triggerSelect("")}
						>
							{m.store_return_all_realms({}, { locale })}
						</button>
					{/if}
				</div>

				<div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
					<h2 class="text-[1.45rem] font-semibold leading-[1.15] tracking-[-0.025em] text-foreground rtl:tracking-normal sm:text-[1.85rem]">
						{selectedCategory === ""
							? m.store_nav_apps({}, { locale })
							: activeStation?.label}
					</h2>
					{#if activeStation?.description}
						<p class="text-xs leading-relaxed text-muted-foreground sm:text-[13.5px]">
							{activeStation.description}
						</p>
					{/if}
				</div>
			</div>
		{/key}

		{#if sortControl}
			<div class="shrink-0">
				{@render sortControl()}
			</div>
		{/if}
	</div>

	<!-- Open Geometric Coordinate Rail (No boxes, no segmented container, no solid sliding block) -->
	<nav
		class="scrollbar-none -mx-1 overflow-x-auto px-1 lg:mx-0 lg:overflow-visible lg:px-0"
		aria-label={m.store_category_label({}, { locale })}
	>
		<div
			bind:this={railEl}
			role="presentation"
			onpointerleave={handleRailLeave}
			class="realm-rail relative flex w-max min-w-full snap-x snap-mandatory items-end justify-between gap-5 border-b border-[var(--store-hairline)] pb-px sm:gap-6 lg:w-full lg:gap-2"
		>
			<!-- Whisper Geometric Hover Guide on Baseline -->
			<span
				class="realm-rail-hover pointer-events-none absolute -bottom-px left-0 h-[1.5px] bg-foreground/25"
				data-visible={hoverBox.visible ? "true" : "false"}
				style={`transform:translate3d(${hoverBox.x}px,0,0);width:${hoverBox.width}px;`}
				aria-hidden="true"
			></span>

			<!-- Active Geometric Path Indicator + Architectural Vertex -->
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
					data-motion={station.motion}
					aria-pressed={isSelected}
					style={`--realm-accent:${station.accent};`}
					onpointerenter={(event) => handleHoverEnter(station.id, event)}
					onkeydown={(event) => handleKeydown(event, index)}
					onclick={(event) => triggerSelect(station.id, event)}
					class={`realm-station group/realm relative flex shrink-0 snap-center cursor-pointer flex-col items-start gap-1.5 bg-transparent px-1 pb-3 pt-2 text-start select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:px-1.5 ${
						isSelected
							? "text-foreground"
							: "text-foreground/55 hover:text-foreground/90"
					}`}
				>
					<!-- Micro Index Coordinate + Count -->
					<span class="flex items-center gap-1.5 font-mono text-[9.5px] leading-none tracking-[0.04em]" dir="ltr">
						<span
							class={`transition-colors duration-250 ${
								isSelected
									? "realm-station-ink font-semibold"
									: "text-foreground/30 group-hover/realm:text-foreground/55"
							}`}
						>
							{station.code}
						</span>
						<span class="text-foreground/15" aria-hidden="true">·</span>
						<span
							class={`store-nums transition-colors duration-250 ${
								isSelected
									? "text-foreground/70"
									: "text-foreground/30 group-hover/realm:text-foreground/55"
							}`}
						>
							{station.count}
						</span>
					</span>

					<!-- Icon + Editorial Typographic Label -->
					<span class="flex items-center gap-2">
						{#key isSelected ? `pulse-${station.id}-${selectionPulse}` : station.id}
							<span
								class={`realm-glyph inline-flex shrink-0 items-center justify-center transition-colors duration-250 ${
									isSelected
										? "realm-station-ink"
										: "text-foreground/45 group-hover/realm:text-[var(--realm-soft-ink)]"
								}`}
								data-motion={station.motion}
								data-active={isSelected ? "true" : "false"}
							>
								<CategoryIcon categoryId={station.id} size={18} />
							</span>
						{/key}
						<span
							class={`whitespace-nowrap text-[13px] leading-none tracking-[-0.01em] transition-colors duration-200 rtl:tracking-normal sm:text-[13.5px] ${
								isSelected ? "font-semibold" : "font-normal"
							}`}
						>
							{station.label}
						</span>
					</span>
				</button>
			{/each}
		</div>
	</nav>
</div>

<style>
	.realm-index {
		--active-soft-ink: color-mix(in oklch, var(--active-realm, var(--primary)) 72%, var(--foreground));
		contain: layout style;
	}

	:global(.dark) .realm-index {
		--active-soft-ink: color-mix(in oklch, var(--active-realm, var(--primary)) 68%, white);
	}

	.realm-station {
		--realm-soft-ink: color-mix(in oklch, var(--realm-accent, var(--primary)) 72%, var(--foreground));
	}

	:global(.dark) .realm-station {
		--realm-soft-ink: color-mix(in oklch, var(--realm-accent, var(--primary)) 68%, white);
	}

	.realm-accent-ink {
		color: var(--active-soft-ink);
	}

	.realm-station-ink {
		color: var(--realm-soft-ink);
	}

	/* Editorial Realm Stage Reveal */
	@keyframes realm-stage-in {
		from {
			opacity: 0;
			transform: translateY(7px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	.realm-stage-enter {
		animation: realm-stage-in 280ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	/* Geometric Rail Beam & Vertex */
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

	/* Bespoke Domain-Expressive Micro-Motions (played on hover & selection) */
	@keyframes motion-orbit {
		0% {
			transform: rotate(0deg) scale(1);
		}
		45% {
			transform: rotate(-16deg) scale(1.1);
		}
		78% {
			transform: rotate(5deg) scale(1.02);
		}
		100% {
			transform: rotate(0deg) scale(1);
		}
	}

	@keyframes motion-spark {
		0% {
			transform: scale(0.86) rotate(-18deg);
		}
		50% {
			transform: scale(1.18) rotate(10deg);
		}
		100% {
			transform: scale(1) rotate(0deg);
		}
	}

	@keyframes motion-keyturn {
		0% {
			transform: rotate(0deg) translateX(0);
		}
		42% {
			transform: rotate(-32deg) translateX(1px);
		}
		75% {
			transform: rotate(8deg);
		}
		100% {
			transform: rotate(0deg);
		}
	}

	@keyframes motion-clap {
		0% {
			transform: rotate(0deg) translateY(0);
		}
		38% {
			transform: rotate(-15deg) translateY(-2px);
		}
		68% {
			transform: rotate(4deg) translateY(0.5px);
		}
		100% {
			transform: rotate(0deg) translateY(0);
		}
	}

	@keyframes motion-beat {
		0% {
			transform: scale(1);
		}
		30% {
			transform: scale(1.14, 0.92) translateY(-1.5px);
		}
		62% {
			transform: scale(0.95, 1.08) translateY(0.5px);
		}
		100% {
			transform: scale(1);
		}
	}

	@keyframes motion-sketch {
		0% {
			transform: translate(0, 0) rotate(0deg);
		}
		40% {
			transform: translate(-2px, -2px) rotate(-13deg);
		}
		75% {
			transform: translate(2px, 1px) rotate(6deg);
		}
		100% {
			transform: translate(0, 0) rotate(0deg);
		}
	}

	@keyframes motion-stack {
		0% {
			transform: translateY(0) scaleY(1);
		}
		42% {
			transform: translateY(-3px) scaleY(1.09);
		}
		74% {
			transform: translateY(0.5px) scaleY(0.96);
		}
		100% {
			transform: translateY(0) scaleY(1);
		}
	}

	@keyframes motion-cap {
		0% {
			transform: translateY(0) rotate(0deg);
		}
		42% {
			transform: translateY(-3px) rotate(-9deg);
		}
		76% {
			transform: translateY(0) rotate(4deg);
		}
		100% {
			transform: translateY(0) rotate(0deg);
		}
	}

	@keyframes motion-lock {
		0% {
			transform: scale(1);
		}
		35% {
			transform: scale(0.88);
		}
		70% {
			transform: scale(1.12);
		}
		100% {
			transform: scale(1);
		}
	}

	.realm-glyph,
	.realm-glyph-stage {
		transform-origin: center;
	}

	.realm-station:hover .realm-glyph[data-motion="orbit"],
	.realm-glyph[data-active="true"][data-motion="orbit"],
	.realm-glyph-stage[data-motion="orbit"] {
		animation: motion-orbit 480ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.realm-station:hover .realm-glyph[data-motion="spark"],
	.realm-glyph[data-active="true"][data-motion="spark"],
	.realm-glyph-stage[data-motion="spark"] {
		animation: motion-spark 460ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.realm-station:hover .realm-glyph[data-motion="keyturn"],
	.realm-glyph[data-active="true"][data-motion="keyturn"],
	.realm-glyph-stage[data-motion="keyturn"] {
		animation: motion-keyturn 460ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.realm-station:hover .realm-glyph[data-motion="clap"],
	.realm-glyph[data-active="true"][data-motion="clap"],
	.realm-glyph-stage[data-motion="clap"] {
		animation: motion-clap 440ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.realm-station:hover .realm-glyph[data-motion="beat"],
	.realm-glyph[data-active="true"][data-motion="beat"],
	.realm-glyph-stage[data-motion="beat"] {
		animation: motion-beat 460ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.realm-station:hover .realm-glyph[data-motion="sketch"],
	.realm-glyph[data-active="true"][data-motion="sketch"],
	.realm-glyph-stage[data-motion="sketch"] {
		animation: motion-sketch 480ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.realm-station:hover .realm-glyph[data-motion="stack"],
	.realm-glyph[data-active="true"][data-motion="stack"],
	.realm-glyph-stage[data-motion="stack"] {
		animation: motion-stack 440ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.realm-station:hover .realm-glyph[data-motion="cap"],
	.realm-glyph[data-active="true"][data-motion="cap"],
	.realm-glyph-stage[data-motion="cap"] {
		animation: motion-cap 460ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.realm-station:hover .realm-glyph[data-motion="lock"],
	.realm-glyph[data-active="true"][data-motion="lock"],
	.realm-glyph-stage[data-motion="lock"] {
		animation: motion-lock 420ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	@media (prefers-reduced-motion: reduce) {
		.realm-stage-enter,
		.realm-rail-hover,
		.realm-rail-beam,
		.realm-rail-vertex,
		.realm-glyph,
		.realm-glyph-stage {
			animation: none !important;
			transition: none !important;
		}
	}
</style>
