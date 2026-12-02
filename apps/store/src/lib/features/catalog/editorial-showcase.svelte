<script lang="ts">
import type { App, Category } from "@mulverse/catalog";
import { getText } from "@mulverse/catalog";
import { ArrowRight } from "@mulverse/ui/icons";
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
import { pulseMascot, setMascotMood } from "#lib/mascot.svelte.js";
import { m } from "#lib/paraglide/messages.js";

type Props = {
  apps: readonly App[];
  categories: readonly Category[];
  locale: StoreLocale;
  onSelectApp: (app: App, originEl?: HTMLElement | null) => void;
};

let { apps, categories, locale, onSelectApp }: Props = $props();

const categoryLookup = $derived(
  new Map(categories.map((category) => [category.id, category])),
);

let activeSlug = $state<string | undefined>(undefined);
const activeApp = $derived(
  apps.find((app) => app.slug === activeSlug) ?? apps[0],
);
const activeCategory = $derived(
  activeApp ? categoryLookup.get(activeApp.categoryId) : undefined,
);
const activeMetrics = $derived(
  activeApp ? getAppMetrics(activeApp) : undefined,
);
const activePrice = $derived(
  formatStorePrice(activeMetrics?.startingOffer?.price, locale),
);
const activeDuration = $derived(
  formatStoreDuration(activeMetrics?.startingOffer?.duration, locale),
);
const activeOrigin = $derived(
  activeApp ? resolveAppDataOrigin(activeApp) : "sample",
);
const activeOriginBadge = $derived(formatOriginBadge(activeOrigin, locale));

const activePreviewLabels = $derived.by(() => {
  if (!activeApp) return [] as string[];
  if (activeApp.offerGroups && activeApp.offerGroups.length > 0) {
    return activeApp.offerGroups
      .slice(0, 3)
      .map((group) => getText(group.label, locale));
  }
  if (activeMetrics?.creditMin && activeMetrics?.creditMax) {
    const min = formatStoreCreditAmount(activeMetrics.creditMin, locale);
    const max = formatStoreCreditAmount(activeMetrics.creditMax, locale);
    if (min && max) return [min === max ? min : `${min} – ${max}`];
  }
  return activeApp.subscriptions
    .filter((sub) => sub.status === "active")
    .slice(0, 3)
    .map((sub) => getText(sub.name, locale));
});

function localized(value: Parameters<typeof getText>[0]): string {
  return getText(value, locale);
}

function previewApp(app: App): void {
  activeSlug = app.slug;
  setMascotMood("curious");
}

function handleRosterLeave(): void {
  setMascotMood("idle");
}

function updateInkOrigin(event: PointerEvent): void {
  const target = event.currentTarget;
  if (!(target instanceof HTMLElement)) return;
  const bounds = target.getBoundingClientRect();
  target.style.setProperty("--ink-x", `${event.clientX - bounds.left}px`);
  target.style.setProperty("--ink-y", `${event.clientY - bounds.top}px`);
}
</script>

<!-- Editorial Discovery Folio: Open Typographic Roster + Living Specimen Plinth -->
<section
	id="store-featured"
	class="store-container scroll-mt-[calc(var(--store-header-height)+1rem)] pb-14 pt-8 sm:pb-20 sm:pt-14"
	aria-labelledby="store-most-used-title"
>
	<!-- Serene Architectural Header -->
	<div class="mb-8 flex flex-wrap items-end justify-between gap-4 sm:mb-11">
		<div class="min-w-0 space-y-1.5">
			<h2
				id="store-most-used-title"
				class="text-[clamp(1.65rem,3.1vw,2.45rem)] font-semibold leading-[1.1] tracking-[-0.03em] text-foreground rtl:tracking-normal"
			>
				{m.store_most_used_heading({}, { locale })}
			</h2>
			<p class="max-w-xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
				{m.store_most_used_subtitle({}, { locale })}
			</p>
		</div>

		<a
			href="/catalog"
			onclick={() => pulseMascot(320)}
			class="group inline-flex shrink-0 items-center gap-2 text-xs font-medium text-foreground/75 no-underline transition-colors hover:text-foreground sm:text-sm"
		>
			<span class="underline decoration-foreground/20 underline-offset-4 transition-colors group-hover:decoration-foreground/60">
				{m.store_explore_full_catalog({}, { locale })}
			</span>
			<ArrowRight
				class="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
				aria-hidden="true"
			/>
		</a>
	</div>

	<!-- Asymmetric Split Folio (Desktop) / Refined Hairline Roster (Mobile) -->
	<div class="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12 xl:gap-16">
		<!-- Start Column: Open Editorial Hairline Roster (No boxes, pure typography + logos) -->
		<div
			class="lg:col-span-7"
			role="presentation"
			onpointerleave={handleRosterLeave}
		>
			<div class="border-t border-[var(--store-hairline)]">
				{#each apps as app (app.id)}
					{@const isFocused = activeApp?.id === app.id}
					{@const category = categoryLookup.get(app.categoryId)}
					{@const metrics = getAppMetrics(app)}
					{@const price = formatStorePrice(metrics.startingOffer?.price, locale)}
					{@const duration = formatStoreDuration(metrics.startingOffer?.duration, locale)}
					{@const categoryAccent = category?.accent ?? "var(--primary)"}
					<button
						type="button"
						data-focused={isFocused ? "true" : "false"}
						style={`--item-accent:${metrics.accentColor};--cat-accent:${categoryAccent};`}
						onpointerenter={() => previewApp(app)}
						onfocus={() => previewApp(app)}
						onclick={(event) => onSelectApp(app, event.currentTarget)}
						class="roster-row group/row relative flex w-full cursor-pointer items-center justify-between gap-4 border-b border-[var(--store-hairline)] bg-transparent py-4 text-start transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring sm:py-5"
					>
						<!-- Whisper Architectural Leading Marker -->
						<span
							class="roster-rail-mark pointer-events-none absolute inset-y-3 start-0 w-[2px] rounded-full"
							aria-hidden="true"
						></span>

						<div class="flex min-w-0 flex-1 items-center gap-3.5 ps-3 sm:gap-4 sm:ps-4">
							<div
								class="shrink-0 transition-transform duration-250 ease-out group-hover/row:scale-110 group-data-[focused=true]/row:scale-105"
							>
								<AppLogo {app} {locale} size={34} framed={false} decorative />
							</div>

							<div class="min-w-0 flex-1">
								<div class="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
									<span
										dir="auto"
										class="roster-title truncate text-[15.5px] font-medium tracking-[-0.015em] text-foreground transition-transform duration-250 ease-out rtl:tracking-normal sm:text-[1.2rem]"
									>
										{localized(app.name)}
									</span>
									{#if category}
										<span class="hidden items-center gap-1 text-[11.5px] text-muted-foreground/80 sm:inline-flex">
											<span class="roster-cat-icon inline-flex">
												<CategoryIcon categoryId={app.categoryId} size={12} />
											</span>
											<span>{localized(category.name)}</span>
										</span>
									{/if}
								</div>
								<p class="mt-0.5 line-clamp-1 text-xs text-muted-foreground/85 lg:hidden">
									{localized(app.description)}
								</p>
							</div>
						</div>

						<!-- End Price + Directional Cue -->
						<div class="flex shrink-0 items-center gap-3 sm:gap-4">
							{#if price}
								<div class="store-nums flex flex-col items-end whitespace-nowrap">
									<span dir="ltr" class="text-sm font-semibold text-foreground sm:text-[15px]">
										<bdi>{price}</bdi>
									</span>
									{#if duration}
										<span class="text-[10.5px] text-muted-foreground">
											/ {duration}
										</span>
									{/if}
								</div>
							{/if}

							<span
								class="grid size-8 place-items-center rounded-full text-foreground/45 transition-[color,transform,background-color] duration-200 group-hover/row:bg-[var(--store-surface-elevated)] group-hover/row:text-foreground group-data-[focused=true]/row:text-foreground"
								aria-hidden="true"
							>
								<ArrowRight
									class="size-4 transition-transform duration-200 group-hover/row:translate-x-0.5 rtl:rotate-180 rtl:group-hover/row:-translate-x-0.5"
								/>
							</span>
						</div>
					</button>
				{/each}
			</div>
		</div>

		<!-- End Column (Desktop): Sticky Living Specimen Plinth -->
		{#if activeApp && activeMetrics}
			<aside
				class="hidden lg:sticky lg:top-[calc(var(--store-header-height)+2rem)] lg:col-span-5 lg:block"
				aria-live="polite"
			>
				<div
					class="specimen-plinth relative overflow-hidden rounded-[24px] bg-[var(--store-surface-elevated)] p-8 xl:p-10"
					style={`--specimen-accent:${activeMetrics.accentColor};`}
				>
					<!-- Quiet Architectural Corner Registration Ticks -->
					<span class="specimen-tick specimen-tick-tl" aria-hidden="true"></span>
					<span class="specimen-tick specimen-tick-tr" aria-hidden="true"></span>
					<span class="specimen-tick specimen-tick-bl" aria-hidden="true"></span>
					<span class="specimen-tick specimen-tick-br" aria-hidden="true"></span>

					{#key `${activeApp.id}-${locale}`}
						<div class="specimen-enter relative z-[1] flex flex-col">
							<!-- Realm & Origin Line -->
							<div class="flex items-center justify-between gap-2 text-xs text-muted-foreground">
								{#if activeCategory}
									<span class="inline-flex items-center gap-1.5 font-medium">
										<span class="specimen-accent-ink inline-flex">
											<CategoryIcon categoryId={activeApp.categoryId} size={14} />
										</span>
										<span>{localized(activeCategory.name)}</span>
									</span>
								{/if}

								{#if activeOrigin === "reference"}
									<span class="font-mono text-[10.5px] text-foreground/55">
										{activeOriginBadge}
									</span>
								{/if}
							</div>

							<!-- Hero Transparent Specimen Mark -->
							<div class="my-9 flex items-center justify-center py-4">
								<AppLogo
									app={activeApp}
									{locale}
									size={84}
									framed={false}
									decorative
								/>
							</div>

							<!-- Editorial Identity -->
							<div class="space-y-2">
								<h3
									dir="auto"
									class="text-2xl font-semibold leading-tight tracking-[-0.025em] text-foreground rtl:tracking-normal xl:text-[1.75rem]"
								>
									{localized(activeApp.name)}
								</h3>
								<p class="text-sm leading-relaxed text-muted-foreground">
									{localized(activeApp.description)}
								</p>
							</div>

							<!-- Authentic Plan / Tier Preview (Real catalog options only) -->
							{#if activePreviewLabels.length > 0}
								<div class="mt-5 flex flex-wrap items-center gap-1.5">
									{#each activePreviewLabels as label (label)}
										<span
											dir="auto"
											class="rounded-full bg-[var(--canvas)]/70 px-3 py-1 text-[11.5px] font-medium text-foreground/80"
										>
											{label}
										</span>
									{/each}
								</div>
							{/if}

							<!-- Commercial Threshold & Direct Details Action -->
							<div class="mt-8 flex items-end justify-between gap-4 border-t border-[var(--store-hairline)] pt-6">
								<div>
									{#if activePrice}
										<span class="block text-[11px] font-medium text-muted-foreground">
											{m.store_starts_from({}, { locale })}
										</span>
										<div class="store-nums mt-0.5 flex items-baseline gap-1.5 whitespace-nowrap">
											<span dir="ltr" class="text-xl font-semibold text-foreground">
												<bdi>{activePrice}</bdi>
											</span>
											{#if activeDuration}
												<span class="text-xs text-muted-foreground">
													/ {activeDuration}
												</span>
											{/if}
										</div>
									{/if}
								</div>

								<button
									type="button"
									onpointerenter={updateInkOrigin}
									onclick={(event) => onSelectApp(activeApp, event.currentTarget)}
									class="mulverse-ink-pill group/cta inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-foreground px-5 text-xs font-medium text-background transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
								>
									<span>{m.store_inspect_plans({}, { locale })}</span>
									<ArrowRight
										class="size-3.5 transition-transform duration-200 group-hover/cta:translate-x-0.5 rtl:rotate-180 rtl:group-hover/cta:-translate-x-0.5"
										aria-hidden="true"
									/>
								</button>
							</div>
						</div>
					{/key}
				</div>
			</aside>
		{/if}
	</div>

	<!-- Architectural Catalog Portal Threshold -->
	<div class="mt-14 rounded-[24px] bg-[var(--store-surface-elevated)] px-6 py-9 sm:mt-20 sm:px-10 sm:py-12">
		<div class="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
			<div class="max-w-xl space-y-2.5">
				<h2 class="text-[clamp(1.6rem,3.4vw,2.65rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-foreground rtl:tracking-normal">
					{m.store_portal_title({}, { locale })}
				</h2>
				<p class="text-xs leading-relaxed text-muted-foreground sm:text-sm">
					{m.store_portal_description({}, { locale })}
				</p>
			</div>

			<a
				href="/catalog"
				onpointerenter={updateInkOrigin}
				onclick={() => pulseMascot(400)}
				class="mulverse-ink-pill group/portal inline-flex h-12 w-fit shrink-0 items-center gap-3 rounded-full bg-foreground px-7 text-sm font-medium text-background no-underline transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
			>
				<span>{m.store_explore_full_catalog({}, { locale })}</span>
				<ArrowRight
					class="size-4 transition-transform duration-200 group-hover/portal:translate-x-0.5 rtl:rotate-180 rtl:group-hover/portal:-translate-x-0.5"
					aria-hidden="true"
				/>
			</a>
		</div>

		<!-- Direct Open Realm Doors into /catalog?category=... (Zero counts, zero numbering) -->
		<div class="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-[var(--store-hairline)] pt-6">
			{#each categories as category (category.id)}
				<a
					href={`/catalog?category=${encodeURIComponent(category.id)}`}
					onclick={() => pulseMascot(280)}
					style={`--door-accent:${category.accent};`}
					class="portal-door group/door inline-flex items-center gap-1.5 text-xs font-medium text-foreground/65 no-underline transition-colors duration-200 hover:text-foreground sm:text-[13px]"
				>
					<span class="portal-door-icon inline-flex transition-transform duration-200 group-hover/door:-translate-y-0.5">
						<CategoryIcon categoryId={category.id} size={15} />
					</span>
					<span>{localized(category.name)}</span>
				</a>
			{/each}
		</div>
	</div>
</section>

<style>
	.roster-row {
		--row-soft-ink: color-mix(in oklch, var(--item-accent, var(--primary)) 72%, var(--foreground));
		--cat-soft-ink: color-mix(in oklch, var(--cat-accent, var(--primary)) 70%, var(--foreground));
	}

	:global(.dark) .roster-row {
		--row-soft-ink: color-mix(in oklch, var(--item-accent, var(--primary)) 68%, white);
		--cat-soft-ink: color-mix(in oklch, var(--cat-accent, var(--primary)) 66%, white);
	}

	.roster-rail-mark {
		background-color: var(--row-soft-ink);
		opacity: 0;
		transform: scaleY(0.25);
		transition:
			opacity 220ms ease,
			transform 280ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.roster-row[data-focused="true"] .roster-rail-mark,
	.roster-row:hover .roster-rail-mark {
		opacity: 1;
		transform: scaleY(1);
	}

	.roster-row[data-focused="true"] .roster-title,
	.roster-row:hover .roster-title {
		transform: translateX(4px);
	}

	:global([dir="rtl"]) .roster-row[data-focused="true"] .roster-title,
	:global([dir="rtl"]) .roster-row:hover .roster-title {
		transform: translateX(-4px);
	}

	.roster-cat-icon {
		color: var(--cat-soft-ink);
	}

	.specimen-plinth {
		--specimen-soft-ink: color-mix(in oklch, var(--specimen-accent, var(--primary)) 72%, var(--foreground));
	}

	:global(.dark) .specimen-plinth {
		--specimen-soft-ink: color-mix(in oklch, var(--specimen-accent, var(--primary)) 68%, white);
	}

	.specimen-accent-ink {
		color: var(--specimen-soft-ink);
	}

	.specimen-tick {
		position: absolute;
		width: 10px;
		height: 10px;
		pointer-events: none;
		border-color: var(--store-hairline-strong);
	}

	.specimen-tick-tl {
		top: 16px;
		left: 16px;
		border-top: 1px solid var(--store-hairline-strong);
		border-left: 1px solid var(--store-hairline-strong);
	}

	.specimen-tick-tr {
		top: 16px;
		right: 16px;
		border-top: 1px solid var(--store-hairline-strong);
		border-right: 1px solid var(--store-hairline-strong);
	}

	.specimen-tick-bl {
		bottom: 16px;
		left: 16px;
		border-bottom: 1px solid var(--store-hairline-strong);
		border-left: 1px solid var(--store-hairline-strong);
	}

	.specimen-tick-br {
		bottom: 16px;
		right: 16px;
		border-bottom: 1px solid var(--store-hairline-strong);
		border-right: 1px solid var(--store-hairline-strong);
	}

	@keyframes specimen-reveal {
		from {
			opacity: 0;
			transform: translateY(8px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	.specimen-enter {
		animation: specimen-reveal 260ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.portal-door {
		--door-soft-ink: color-mix(in oklch, var(--door-accent, var(--primary)) 72%, var(--foreground));
	}

	:global(.dark) .portal-door {
		--door-soft-ink: color-mix(in oklch, var(--door-accent, var(--primary)) 68%, white);
	}

	.portal-door:hover .portal-door-icon {
		color: var(--door-soft-ink);
	}

	@media (prefers-reduced-motion: reduce) {
		.roster-rail-mark,
		.roster-title,
		.specimen-enter,
		.portal-door-icon {
			animation: none !important;
			transition: none !important;
			transform: none !important;
		}
	}
</style>
