<script lang="ts">
import { prefersReducedMotion } from "@mulverse/ui";
import { ArrowRight } from "@mulverse/ui/icons";
import { Badge } from "@mulverse/ui/components/ui/badge";
import { getText } from "@mulverse/catalog";
import type { App } from "@mulverse/catalog";
import { onDestroy } from "svelte";
import {
  formatOriginBadge,
  formatStoreCreditAmount,
  formatStoreDuration,
  formatStorePrice,
  resolveAppDataOrigin,
} from "#lib/catalog-format.js";
import { getAppMetrics } from "#lib/catalog-helpers.js";
import AppLogo from "#lib/components/app-logo.svelte";
import CategoryIcon from "#lib/components/category-icon.svelte";
import type { StoreLocale } from "#lib/i18n.js";
import { m } from "#lib/paraglide/messages.js";

type Props = {
  app: App;
  categoryName: string;
  categoryAccent: string;
  locale: StoreLocale;
  onOpen: (app: App, originEl?: HTMLElement | null) => void;
};

let { app, categoryName, categoryAccent, locale, onOpen }: Props = $props();

const appName = $derived(getText(app.name, locale));
const appDescription = $derived(getText(app.description, locale));
const metrics = $derived(getAppMetrics(app));
const startingPrice = $derived(
  formatStorePrice(metrics.startingOffer?.price, locale),
);
const startingDuration = $derived(
  formatStoreDuration(metrics.startingOffer?.duration, locale),
);
const creditRangeLabel = $derived.by(() => {
  if (!metrics.creditMin || !metrics.creditMax) return undefined;
  const minText = formatStoreCreditAmount(metrics.creditMin, locale);
  const maxText = formatStoreCreditAmount(metrics.creditMax, locale);
  if (!minText || !maxText) return undefined;
  return minText === maxText ? minText : `${minText} – ${maxText}`;
});
const isNonActive = $derived(app.status !== "active");
const dataOrigin = $derived(resolveAppDataOrigin(app));
const originBadgeText = $derived(formatOriginBadge(dataOrigin, locale));
const offersCountText = $derived.by(() => {
  if (metrics.activeOfferCount <= 0) return undefined;
  return metrics.creditMin
    ? m.store_tiers_count({ count: metrics.activeOfferCount }, { locale })
    : m.store_plans_count({ count: metrics.activeOfferCount }, { locale });
});

let spotlightEl = $state<HTMLSpanElement | null>(null);
let cachedRect: DOMRect | null = null;
let pointerFrame = 0;
let pendingX = 0;
let pendingY = 0;

function handlePointerEnter(event: PointerEvent): void {
  if (event.pointerType !== "mouse" || prefersReducedMotion()) return;
  const target = event.currentTarget;
  if (!(target instanceof HTMLElement)) return;
  cachedRect = target.getBoundingClientRect();
  pendingX = event.clientX - cachedRect.left;
  pendingY = event.clientY - cachedRect.top;
  if (spotlightEl) {
    spotlightEl.style.transform = `translate3d(${pendingX - 150}px, ${pendingY - 150}px, 0)`;
  }
}

function handlePointerMove(event: PointerEvent): void {
  if (event.pointerType !== "mouse" || prefersReducedMotion() || !spotlightEl) {
    return;
  }
  if (!cachedRect) {
    const target = event.currentTarget;
    if (!(target instanceof HTMLElement)) return;
    cachedRect = target.getBoundingClientRect();
  }
  pendingX = event.clientX - cachedRect.left;
  pendingY = event.clientY - cachedRect.top;
  if (pointerFrame) return;
  pointerFrame = requestAnimationFrame(() => {
    pointerFrame = 0;
    if (spotlightEl) {
      spotlightEl.style.transform = `translate3d(${pendingX - 150}px, ${pendingY - 150}px, 0)`;
    }
  });
}

function handlePointerLeave(): void {
  cachedRect = null;
  if (pointerFrame) {
    cancelAnimationFrame(pointerFrame);
    pointerFrame = 0;
  }
}

onDestroy(() => {
  if (pointerFrame) cancelAnimationFrame(pointerFrame);
});
</script>

<button
	type="button"
	style={`--app-accent:${metrics.accentColor};--cat-accent:${categoryAccent}`}
	onpointerenter={handlePointerEnter}
	onpointermove={handlePointerMove}
	onpointerleave={handlePointerLeave}
	class="store-card-item store-card-spotlight group relative flex w-full cursor-pointer flex-row items-center gap-3.5 overflow-hidden border-e border-b border-[var(--store-hairline)] px-4 py-3.5 text-start outline-none transition-[background-color,border-color,transform] duration-200 hover:bg-[var(--store-surface-hover)] active:scale-[0.992] focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary sm:min-h-[15rem] sm:flex-col sm:items-stretch sm:justify-between sm:gap-4 sm:p-5 sm:active:scale-100"
	aria-label={`${m.store_open_details({}, { locale })} ${appName}`}
	onclick={(event) => onOpen(app, event.currentTarget)}
>
	<!-- GPU-composited pointer spotlight disc (translate3d only, zero repaint) -->
	<span
		bind:this={spotlightEl}
		class="store-spotlight-disc"
		aria-hidden="true"
	></span>

	<!-- Top illuminating hairline beam in app's authentic color -->
	<span
		class="pointer-events-none absolute inset-x-0 top-0 z-[2] h-[2px] origin-left scale-x-0 bg-[var(--app-accent)] transition-transform duration-300 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100 rtl:origin-right"
		aria-hidden="true"
	></span>

	<!-- Top / Start section: Transparent Logo + Category + Title + Description -->
	<div class="relative z-[1] flex min-w-0 flex-1 items-center gap-3.5 sm:flex-col sm:items-stretch sm:gap-4">
		<div class="flex shrink-0 items-center justify-between gap-2 sm:w-full">
			<div
				class="transition-transform duration-200 ease-out group-hover:-translate-y-0.5 group-hover:scale-[1.04]"
			>
				<AppLogo {app} {locale} size={46} framed={false} decorative />
			</div>

			<div class="hidden items-center gap-1.5 sm:flex">
				{#if isNonActive}
					<Badge
						variant="outline"
						class="rounded-full border-[var(--store-hairline-strong)] px-2 py-0.5 text-[10px] font-medium"
					>
						{app.status === "coming-soon"
							? m.store_coming_soon({}, { locale })
							: m.store_unavailable({}, { locale })}
					</Badge>
				{/if}
				{#if metrics.isApiCategory}
					<span
						class="inline-flex items-center rounded-full border border-[color-mix(in_oklch,#2eb8d6_38%,transparent)] bg-[color-mix(in_oklch,#2eb8d6_12%,transparent)] px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-foreground"
					>
						{m.store_api_badge({}, { locale })}
					</span>
				{/if}
				<span
					class="inline-flex max-w-[11.5rem] items-center gap-1.5 rounded-md border border-[var(--store-hairline)] bg-[var(--store-surface-subtle)] px-2 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors group-hover:border-[var(--store-hairline-strong)] group-hover:text-foreground/90"
				>
					<span style={`color:${categoryAccent}`} class="inline-flex items-center">
						<CategoryIcon categoryId={app.categoryId} size={12} />
					</span>
					<span class="truncate">{categoryName}</span>
				</span>
			</div>
		</div>

		<div class="min-w-0 flex-1 space-y-1 text-start">
			<div class="flex items-center gap-2">
				<h3 class="truncate text-start text-[15px] font-semibold tracking-tight text-foreground sm:text-base">
					<span dir="auto">{appName}</span>
				</h3>
				{#if creditRangeLabel}
					<span
						dir="ltr"
						class="store-nums hidden shrink-0 rounded-md border border-[var(--store-hairline)] bg-[var(--store-surface-subtle)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground sm:inline"
					>
						{creditRangeLabel}
					</span>
				{/if}
			</div>

			<p class="line-clamp-1 text-xs leading-5 text-muted-foreground sm:line-clamp-2 sm:text-[13px] sm:leading-[1.55]">
				{appDescription}
			</p>

			<div class="flex items-center gap-1.5 pt-0.5 sm:hidden">
				<span style={`color:${categoryAccent}`} class="inline-flex items-center">
					<CategoryIcon categoryId={app.categoryId} size={11} />
				</span>
				<span class="truncate text-[11px] text-muted-foreground">{categoryName}</span>
				{#if creditRangeLabel}
					<span class="text-[11px] text-muted-foreground/60">·</span>
					<span dir="ltr" class="store-nums font-mono text-[10px] text-muted-foreground">
						{creditRangeLabel}
					</span>
				{:else if offersCountText}
					<span class="text-[11px] text-muted-foreground/60">·</span>
					<span class="store-nums text-[11px] text-muted-foreground">
						{offersCountText}
					</span>
				{/if}
			</div>
		</div>
	</div>

	<!-- Commercial Footer / Mobile inline-end price & transparent data origin indicator -->
	<div
		class="relative z-[1] flex shrink-0 flex-col items-end justify-center gap-1 sm:w-full sm:flex-row sm:items-end sm:justify-between sm:border-t sm:border-[var(--store-hairline)] sm:pt-3.5"
	>
		<div class="flex flex-col items-end sm:items-start">
			{#if startingPrice}
				<div class="flex items-center gap-1.5">
					<span class="text-[10px] font-medium text-muted-foreground sm:text-[11px]">
						{m.store_starts_from({}, { locale })}
					</span>
					{#if dataOrigin === "reference"}
						<span class="hidden rounded border border-primary/30 bg-primary/8 px-1.5 py-px text-[9px] font-medium text-primary sm:inline-block">
							{originBadgeText}
						</span>
					{/if}
				</div>
				<div class="store-nums flex items-baseline gap-1 whitespace-nowrap">
					<span dir="ltr" class="text-sm font-semibold text-foreground sm:text-[15px]">
						<bdi>{startingPrice}</bdi>
					</span>
					{#if startingDuration}
						<span class="hidden text-[11px] text-muted-foreground sm:inline">
							/ {startingDuration}
						</span>
					{/if}
				</div>
			{:else}
				<span class="text-xs font-medium text-muted-foreground">
					{app.status === "coming-soon"
						? m.store_coming_soon({}, { locale })
						: m.store_unavailable({}, { locale })}
				</span>
			{/if}
		</div>

		<div class="flex items-center gap-2">
			{#if offersCountText}
				<span class="store-nums hidden text-[11px] text-muted-foreground sm:inline">
					{offersCountText}
				</span>
			{/if}
			<span
				class="grid size-7 place-items-center rounded-full border border-[var(--store-hairline-strong)] bg-[var(--store-surface)] text-foreground/80 transition-[background-color,border-color,color,transform] duration-200 group-hover:border-foreground group-hover:bg-foreground group-hover:text-background"
				aria-hidden="true"
			>
				<ArrowRight
					class="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
				/>
			</span>
		</div>
	</div>
</button>
