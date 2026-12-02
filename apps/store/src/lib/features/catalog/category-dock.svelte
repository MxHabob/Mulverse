<script lang="ts">
import type { Category } from "@mulverse/catalog";
import { getText } from "@mulverse/catalog";
import { onMount, tick } from "svelte";
import CategoryIcon from "#lib/components/category-icon.svelte";
import type { StoreLocale } from "#lib/i18n.js";
import { m } from "#lib/paraglide/messages.js";

type Props = {
  categories: readonly Category[];
  categoryCounts: Map<string, number>;
  totalApps: number;
  selectedCategory: string;
  locale: StoreLocale;
  onSelect: (categoryId: string, event?: MouseEvent) => void;
};

let {
  categories,
  categoryCounts,
  totalApps,
  selectedCategory,
  locale,
  onSelect,
}: Props = $props();

type DockItem = {
  id: string;
  label: string;
  count: number;
  accent: string;
};

const items = $derived<DockItem[]>([
  {
    id: "",
    label: m.store_all_categories({}, { locale }),
    count: totalApps,
    accent: "var(--primary)",
  },
  ...categories.map((category) => ({
    id: category.id,
    label: getText(category.name, locale),
    count: categoryCounts.get(category.id) ?? 0,
    accent: category.accent,
  })),
]);

const activeAccent = $derived(
  items.find((item) => item.id === selectedCategory)?.accent ??
    "var(--primary)",
);

let trackEl = $state<HTMLDivElement | null>(null);
let activeBox = $state({ x: 0, width: 0, visible: false });
let hoverBox = $state({ x: 0, width: 0, visible: false });
let animateGlide = $state(false);

function measureButton(categoryId: string): { x: number; width: number } | null {
  if (!trackEl) return null;
  const escapedId = categoryId.replace(/"/g, '\\"');
  const button = trackEl.querySelector<HTMLButtonElement>(
    `button[data-cat-id="${escapedId}"]`,
  );
  if (!button) return null;
  const trackRect = trackEl.getBoundingClientRect();
  const btnRect = button.getBoundingClientRect();
  return {
    x: btnRect.left - trackRect.left,
    width: btnRect.width,
  };
}

function syncActiveIndicator(): void {
  const next = measureButton(selectedCategory);
  if (!next) return;
  activeBox = { x: next.x, width: next.width, visible: true };
}

function handleHoverEnter(categoryId: string, event: PointerEvent): void {
  if (event.pointerType !== "mouse" || categoryId === selectedCategory) {
    hoverBox = { ...hoverBox, visible: false };
    return;
  }
  const next = measureButton(categoryId);
  if (!next) return;
  hoverBox = { x: next.x, width: next.width, visible: true };
}

function handleTrackLeave(): void {
  hoverBox = { ...hoverBox, visible: false };
}

function handleKeydown(event: KeyboardEvent, index: number): void {
  const isRtl =
    typeof document !== "undefined" && document.documentElement.dir === "rtl";
  const nextKey = isRtl ? "ArrowLeft" : "ArrowRight";
  const prevKey = isRtl ? "ArrowRight" : "ArrowLeft";

  let nextIndex = -1;
  if (event.key === nextKey) {
    nextIndex = (index + 1) % items.length;
  } else if (event.key === prevKey) {
    nextIndex = (index - 1 + items.length) % items.length;
  } else if (event.key === "Home") {
    nextIndex = 0;
  } else if (event.key === "End") {
    nextIndex = items.length - 1;
  }

  if (nextIndex === -1) return;
  event.preventDefault();
  const nextItem = items[nextIndex];
  if (!nextItem || !trackEl) return;
  const buttons = trackEl.querySelectorAll<HTMLButtonElement>("button[data-cat-id]");
  const nextBtn = buttons[nextIndex];
  nextBtn?.focus();
  onSelect(nextItem.id);
  nextBtn?.scrollIntoView({
    behavior: "smooth",
    inline: "center",
    block: "nearest",
  });
}

$effect(() => {
  selectedCategory;
  locale;
  void tick().then(syncActiveIndicator);
});

onMount(() => {
  syncActiveIndicator();
  let readyFrame2 = 0;
  const readyFrame = requestAnimationFrame(() => {
    syncActiveIndicator();
    readyFrame2 = requestAnimationFrame(() => {
      animateGlide = true;
    });
  });

  const resizeObserver = new ResizeObserver(() => {
    syncActiveIndicator();
    if (hoverBox.visible) {
      hoverBox = { ...hoverBox, visible: false };
    }
  });
  if (trackEl) resizeObserver.observe(trackEl);

  let disposed = false;
  void document.fonts?.ready.then(() => {
    if (!disposed) syncActiveIndicator();
  });

  return () => {
    disposed = true;
    cancelAnimationFrame(readyFrame);
    if (readyFrame2) cancelAnimationFrame(readyFrame2);
    resizeObserver.disconnect();
  };
});
</script>

<!-- Mulverse Kinetic Architectural Category Dock -->
<section
	id="store-categories"
	class="store-container scroll-mt-[calc(var(--store-header-height)+1rem)] pt-5 sm:pt-7"
	aria-label={m.store_category_label({}, { locale })}
>
	<div class="category-dock-shell rounded-[18px] bg-[var(--store-surface-elevated)] p-1.5">
		<nav
			class="scrollbar-none overflow-x-auto lg:overflow-visible"
			aria-label={m.store_category_label({}, { locale })}
		>
			<div
				bind:this={trackEl}
				role="presentation"
				onpointerleave={handleTrackLeave}
				class="relative flex w-max min-w-full snap-x snap-mandatory items-stretch gap-0.5 lg:w-full"
			>
				<!-- Whisper Hover Ghost (mouse only) -->
				<span
					class="dock-hover-ghost pointer-events-none absolute inset-y-0 left-0 z-0 rounded-[13px]"
					data-visible={hoverBox.visible ? "true" : "false"}
					style={`transform:translate3d(${hoverBox.x}px,0,0);width:${hoverBox.width}px;`}
					aria-hidden="true"
				></span>

				<!-- Signature Gliding Mulverse Ink Block -->
				<span
					class="dock-active-ink pointer-events-none absolute inset-y-0 left-0 z-0 overflow-hidden rounded-[13px] bg-foreground"
					data-visible={activeBox.visible ? "true" : "false"}
					data-glide={animateGlide ? "true" : "false"}
					style={`transform:translate3d(${activeBox.x}px,0,0);width:${activeBox.width}px;--active-accent:${activeAccent};`}
					aria-hidden="true"
				>
					<span class="dock-active-filament"></span>
				</span>

				{#each items as item, index (item.id || "__all__")}
					{@const isSelected = selectedCategory === item.id}
					<button
						type="button"
						data-cat-id={item.id}
						data-active={isSelected ? "true" : "false"}
						aria-pressed={isSelected}
						style={`--realm-accent:${item.accent};`}
						onpointerenter={(event) => handleHoverEnter(item.id, event)}
						onkeydown={(event) => handleKeydown(event, index)}
						onclick={(event) => {
							hoverBox = { ...hoverBox, visible: false };
							onSelect(item.id, event);
						}}
						class={`dock-station group/station relative z-[1] flex shrink-0 snap-center cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[13px] px-3.5 py-2.5 text-center select-none focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring sm:px-4 sm:py-3 lg:min-w-0 lg:flex-1 lg:px-2 ${
							isSelected
								? "text-background"
								: "text-foreground/65 hover:text-foreground"
						}`}
					>
						<span class="relative inline-flex items-start justify-center">
							<span
								class={`dock-icon-wrap inline-flex items-center justify-center transition-transform duration-300 ease-out ${
									isSelected
										? "dock-icon-active text-background"
										: "group-hover/station:-translate-y-0.5 group-hover/station:scale-110"
								}`}
							>
								<CategoryIcon categoryId={item.id} size={22} />
							</span>
							<span
								class={`store-nums -mt-0.5 ms-1 font-mono text-[10px] font-medium leading-none tracking-tight transition-opacity duration-200 ${
									isSelected
										? "text-background/70"
										: "text-muted-foreground/75 group-hover/station:text-foreground/70"
								}`}
							>
								{item.count}
							</span>
						</span>

						<span
							class={`whitespace-nowrap text-[11.5px] leading-none tracking-[-0.01em] transition-transform duration-200 sm:text-[12px] ${
								isSelected
									? "font-semibold text-background"
									: "font-medium group-hover/station:-translate-y-[1px]"
							}`}
						>
							{item.label}
						</span>
					</button>
				{/each}
			</div>
		</nav>
	</div>
</section>

<style>
	.category-dock-shell {
		contain: layout style;
	}

	.dock-hover-ghost {
		opacity: 0;
		background: color-mix(in srgb, var(--foreground) 6%, transparent);
		will-change: transform, width, opacity;
		transition:
			transform 260ms cubic-bezier(0.22, 1, 0.36, 1),
			width 260ms cubic-bezier(0.22, 1, 0.36, 1),
			opacity 160ms ease;
	}

	.dock-hover-ghost[data-visible="true"] {
		opacity: 1;
	}

	.dock-active-ink {
		opacity: 0;
		will-change: transform, width;
		box-shadow: 0 12px 26px -14px color-mix(in srgb, var(--foreground) 48%, transparent);
	}

	.dock-active-ink[data-visible="true"] {
		opacity: 1;
	}

	.dock-active-ink[data-glide="true"] {
		transition:
			transform 420ms cubic-bezier(0.22, 1, 0.36, 1),
			width 420ms cubic-bezier(0.22, 1, 0.36, 1),
			opacity 180ms ease;
	}

	.dock-active-filament {
		position: absolute;
		bottom: 4px;
		left: 50%;
		width: 24px;
		height: 2.5px;
		border-radius: 9999px;
		transform: translateX(-50%);
		background-color: var(--active-accent, var(--primary));
		box-shadow: 0 0 12px color-mix(in srgb, var(--active-accent, var(--primary)) 75%, transparent);
		transition:
			background-color 280ms ease,
			box-shadow 280ms ease;
	}

	/* Inactive hover illuminates icon in its authentic realm color */
	.dock-station[data-active="false"]:hover .dock-icon-wrap {
		color: var(--realm-accent, var(--primary));
	}

	/* Active selection pops the icon crisply inside the inverted Mulverse ink block */
	@keyframes dock-icon-pop {
		0% {
			transform: scale(0.84) rotate(-8deg);
		}
		60% {
			transform: scale(1.12) rotate(3deg);
		}
		100% {
			transform: scale(1.04) rotate(0deg);
		}
	}

	.dock-icon-active {
		transform: scale(1.04);
		animation: dock-icon-pop 380ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.dock-station {
		transition: color 220ms ease;
	}

	@media (prefers-reduced-motion: reduce) {
		.dock-hover-ghost,
		.dock-active-ink,
		.dock-active-filament,
		.dock-icon-wrap,
		.dock-station {
			transition: none !important;
			animation: none !important;
		}
	}
</style>
