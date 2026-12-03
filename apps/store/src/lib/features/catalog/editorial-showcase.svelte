<script lang="ts">
import type { App, Category } from "@mulverse/catalog";
import { getText } from "@mulverse/catalog";
import { ArrowRight, BadgeCheck } from "@mulverse/ui/icons";
import {
  formatOriginBadge,
  formatStoreCreditAmount,
  formatStoreDuration,
  formatStorePrice,
  formatStoreWarranty,
  resolveAppDataOrigin,
} from "#lib/catalog-format.js";
import { getAppMetrics } from "#lib/catalog-helpers.js";
import AppLogo from "#lib/components/app-logo.svelte";
import AtlasGlyph from "#lib/features/catalog/atlas-glyph.svelte";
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
let plinthEl = $state<HTMLDivElement | null>(null);

const activeApp = $derived(
  apps.find((app) => app.slug === activeSlug) ?? apps[0],
);
const activeCategory = $derived(
  activeApp ? categoryLookup.get(activeApp.categoryId) : undefined,
);
const activeMetrics = $derived(
  activeApp ? getAppMetrics(activeApp) : undefined,
);
const activeAccent = $derived(
  activeMetrics?.isApiCategory
    ? "var(--store-api)"
    : (activeMetrics?.accentColor ?? activeCategory?.accent ?? "#4f6ef7"),
);
const activePrice = $derived(
  formatStorePrice(activeMetrics?.startingOffer?.price, locale),
);
const activeDuration = $derived(
  formatStoreDuration(activeMetrics?.startingOffer?.duration, locale),
);
const activeWarranty = $derived(
  formatStoreWarranty(activeMetrics?.bestWarranty, locale),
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

<!-- Editorial Discovery Folio: Architectural Roster + Living Specimen Plinth + Atlas Gateway -->
<section
	id="store-featured"
	class="store-container scroll-mt-[calc(var(--store-header-height)+1rem)] pb-14 pt-10 sm:pb-20 sm:pt-16"
	aria-labelledby="store-most-used-title"
>
	<!-- Editorial Section Masthead -->
	<div class="mb-7 flex flex-wrap items-end justify-between gap-4 sm:mb-10">
		<div class="space-y-1.5">
			<h2
				id="store-most-used-title"
				class="text-[clamp(1.7rem,3.2vw,2.5rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-foreground rtl:tracking-normal"
			>
				{m.store_most_used_heading({}, { locale })}
			</h2>
			<p class="text-[14px] text-foreground/65 sm:text-[15px]">
				{m.store_most_used_subtitle({}, { locale })}
			</p>
		</div>

		<a
			href="/catalog"
			onclick={() => pulseMascot(320)}
			class="group inline-flex shrink-0 items-center gap-2 text-[13.5px] font-medium text-foreground/78 no-underline transition-colors hover:text-foreground sm:text-[14.5px]"
		>
			<span class="underline decoration-foreground/25 underline-offset-4 transition-colors group-hover:decoration-foreground/70">
				{m.store_explore_full_catalog({}, { locale })}
			</span>
			<ArrowRight
				class="size-4 transition-transform duration-200 group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
				aria-hidden="true"
			/>
		</a>
	</div>

	<!-- Asymmetric Split Folio (Desktop) / Architectural Roster (Mobile) -->
	<div class="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12 xl:gap-14">
		<!-- Start Column: Architectural Hairline Roster (Transparent logos, unified Atlas typography) -->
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
					{@const rowAccent = metrics.isApiCategory ? "var(--store-api)" : metrics.accentColor}
					{@const price = formatStorePrice(metrics.startingOffer?.price, locale)}
					{@const duration = formatStoreDuration(metrics.startingOffer?.duration, locale)}
					{@const categoryAccent = category?.accent ?? "var(--primary)"}
					<button
						type="button"
						data-focused={isFocused ? "true" : "false"}
						style={`--item-accent:${rowAccent};--cat-accent:${categoryAccent};`}
						onpointerenter={() => previewApp(app)}
						onfocus={() => previewApp(app)}
						onclick={(event) => onSelectApp(app, event.currentTarget)}
						class="roster-row group/row relative flex w-full cursor-pointer items-center justify-between gap-4 border-b border-[var(--store-hairline)] px-2 py-4 text-start transition-[background-color] duration-200 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring sm:px-3 sm:py-4.5"
					>
						<!-- Architectural Leading Drafting Beam -->
						<span
							class="roster-rail-mark pointer-events-none absolute inset-y-0 start-0 w-[2.5px]"
							aria-hidden="true"
						></span>

						<div class="flex min-w-0 flex-1 items-center gap-3.5 ps-2.5 sm:gap-4 sm:ps-3">
							<div
								class="shrink-0 transition-transform duration-260 ease-out group-hover/row:-translate-y-0.5 group-hover/row:scale-[1.08] group-data-[focused=true]/row:scale-[1.04]"
							>
								<AppLogo {app} {locale} size={42} framed={false} decorative />
							</div>

							<div class="min-w-0 flex-1">
								<div class="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
									<span
										dir="auto"
										class="roster-title truncate text-[16px] font-semibold tracking-[-0.015em] text-foreground transition-transform duration-250 ease-out rtl:tracking-normal sm:text-[1.22rem]"
									>
										{localized(app.name)}
									</span>
									{#if category}
										<span class="hidden items-center gap-1.5 text-[12.5px] font-medium text-foreground/62 sm:inline-flex">
											<span class="roster-cat-icon inline-flex shrink-0">
												<AtlasGlyph categoryId={app.categoryId} size={13} />
											</span>
											<span>{localized(category.name)}</span>
										</span>
									{/if}
								</div>
								<p class="mt-0.5 line-clamp-1 text-[13px] text-foreground/68 lg:hidden">
									{localized(app.description)}
								</p>
							</div>
						</div>

						<!-- End Price + Kinetic Launch Cue -->
						<div class="flex shrink-0 items-center gap-3 sm:gap-4">
							{#if price}
								<div class="store-nums flex flex-col items-end whitespace-nowrap">
									<span dir="ltr" class="text-[15px] font-semibold tracking-[-0.015em] text-foreground sm:text-[16px]">
										<bdi>{price}</bdi>
									</span>
									{#if duration}
										<span class="text-[12px] text-foreground/60">
											/ {duration}
										</span>
									{/if}
								</div>
							{/if}

							<span
								class="roster-arrow-cue grid size-8 place-items-center rounded-full"
								aria-hidden="true"
							>
								<ArrowRight
									class="size-4 transition-transform duration-220 group-hover/row:translate-x-0.5 rtl:rotate-180 rtl:group-hover/row:-translate-x-0.5"
								/>
							</span>
						</div>
					</button>
				{/each}
			</div>
		</div>

		<!-- End Column (Desktop): Sticky Living Specimen Plinth (Mirrors Product Portal grammar) -->
		{#if activeApp && activeMetrics}
			<aside
				class="hidden lg:sticky lg:top-[calc(var(--store-header-height)+2rem)] lg:col-span-5 lg:block"
				aria-live="polite"
			>
				<div
					bind:this={plinthEl}
					class="specimen-plinth relative overflow-hidden border border-[var(--store-hairline)] p-8 xl:p-9"
					style={`--specimen-accent:${activeAccent};`}
				>
					<!-- Calibrated Top Horizon Beam -->
					<span class="specimen-horizon pointer-events-none absolute inset-x-0 top-0 h-[2.5px]" aria-hidden="true"></span>

					<!-- Precision Corner Registration Marks -->
					<span class="specimen-tick specimen-tick-tl" aria-hidden="true"></span>
					<span class="specimen-tick specimen-tick-tr" aria-hidden="true"></span>
					<span class="specimen-tick specimen-tick-bl" aria-hidden="true"></span>
					<span class="specimen-tick specimen-tick-br" aria-hidden="true"></span>

					{#key `${activeApp.id}-${locale}`}
						<div class="specimen-enter relative z-[1] flex flex-col">
							<!-- Realm & Origin Line -->
							<div class="flex items-center justify-between gap-2 text-[12.5px] font-medium text-foreground/72">
								{#if activeCategory}
									<span class="inline-flex items-center gap-1.5">
										<span class="specimen-accent-ink inline-flex">
											<AtlasGlyph categoryId={activeApp.categoryId} size={15} active />
										</span>
										<span>{localized(activeCategory.name)}</span>
									</span>
								{/if}

								{#if activeOrigin === "reference"}
									<span class="font-mono text-[11px] font-medium text-foreground/58">
										{activeOriginBadge}
									</span>
								{/if}
							</div>

							<!-- Hero Transparent Specimen Mark (Shared-element launch anchor to Product Portal) -->
							<div class="my-8 flex items-center justify-center py-3">
								<AppLogo
									app={activeApp}
									{locale}
									size={82}
									framed={false}
									decorative
								/>
							</div>

							<!-- Editorial Identity -->
							<div class="space-y-2">
								<h3
									dir="auto"
									class="text-[1.6rem] font-bold leading-tight tracking-[-0.025em] text-foreground rtl:tracking-normal xl:text-[1.8rem]"
								>
									{localized(activeApp.name)}
								</h3>
								<p class="text-[14px] leading-[1.65] text-foreground/72">
									{localized(activeApp.description)}
								</p>
							</div>

							<!-- Authentic Plan / Tier Tokens (Real catalog options only) -->
							{#if activePreviewLabels.length > 0}
								<div class="mt-5 flex flex-wrap items-center gap-1.5">
									{#each activePreviewLabels as label (label)}
										<span
											dir="auto"
											class="rounded-md bg-[var(--store-surface-subtle)] px-2.5 py-1 text-[12px] font-medium text-foreground/80"
										>
											{label}
										</span>
									{/each}
								</div>
							{/if}

							<!-- Commercial Threshold & Seamless Launch to Product Portal -->
							<div class="mt-7 flex items-end justify-between gap-4 border-t border-[var(--store-hairline)] pt-5">
								<div>
									{#if activePrice}
										<div class="flex items-center gap-2">
											<span class="text-[11.5px] font-medium text-foreground/58">
												{m.store_starts_from({}, { locale })}
											</span>
											{#if activeWarranty}
												<span class="inline-flex items-center gap-1 text-[11.5px] font-medium text-[var(--store-verified)]">
													<BadgeCheck class="size-3.5 shrink-0" aria-hidden="true" />
													<span>{activeWarranty}</span>
												</span>
											{/if}
										</div>
										<div class="store-nums mt-0.5 flex items-baseline gap-1.5 whitespace-nowrap">
											<span dir="ltr" class="text-[1.35rem] font-bold tracking-[-0.02em] text-foreground">
												<bdi>{activePrice}</bdi>
											</span>
											{#if activeDuration}
												<span class="text-[12.5px] text-foreground/64">
													/ {activeDuration}
												</span>
											{/if}
										</div>
									{/if}
								</div>

								<button
									type="button"
									onpointerenter={updateInkOrigin}
									onclick={() => onSelectApp(activeApp, plinthEl)}
									class="mulverse-ink-pill group/cta inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-foreground px-5.5 text-[13.5px] font-semibold text-background transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
								>
									<span>{m.store_inspect_plans({}, { locale })}</span>
									<ArrowRight
										class="size-4 transition-transform duration-200 group-hover/cta:translate-x-0.5 rtl:rotate-180 rtl:group-hover/cta:-translate-x-0.5"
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
						<AtlasGlyph categoryId={category.id} size={15} />
					</span>
					<span>{localized(category.name)}</span>
				</a>
			{/each}
		</div>
	</div>
</section>

<style>
	.roster-row {
		--row-ink: color-mix(in oklch, var(--item-accent, var(--primary)) 64%, var(--foreground));
		--row-wash: color-mix(in oklch, var(--item-accent, var(--primary)) 4%, var(--canvas));
		--row-tint: color-mix(in oklch, var(--item-accent, var(--primary)) 14%, var(--store-surface-elevated));
		--cat-ink: color-mix(in oklch, var(--cat-accent, var(--primary)) 64%, var(--foreground));
		background-color: transparent;
	}

	:global(.dark) .roster-row {
		--row-ink: color-mix(in oklch, var(--item-accent, var(--primary)) 78%, white);
		--row-wash: color-mix(in oklch, var(--item-accent, var(--primary)) 7.5%, var(--canvas));
		--row-tint: color-mix(in oklch, var(--item-accent, var(--primary)) 20%, var(--store-surface-elevated));
		--cat-ink: color-mix(in oklch, var(--cat-accent, var(--primary)) 76%, white);
	}

	.roster-row[data-focused="true"],
	.roster-row:hover {
		background-color: var(--row-wash);
	}

	.roster-rail-mark {
		background-color: var(--row-ink);
		transform-origin: top center;
		transform: scaleY(0);
		transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.roster-row[data-focused="true"] .roster-rail-mark,
	.roster-row:hover .roster-rail-mark {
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
		color: var(--cat-ink);
	}

	.roster-arrow-cue {
		color: color-mix(in oklch, var(--foreground) 50%, transparent);
		transition:
			background-color 220ms ease,
			color 220ms ease;
	}

	.roster-row[data-focused="true"] .roster-arrow-cue,
	.roster-row:hover .roster-arrow-cue {
		background-color: var(--row-tint);
		color: var(--row-ink);
	}

	/* Specimen Plinth */
	.specimen-plinth {
		--specimen-ink: color-mix(in oklch, var(--specimen-accent, var(--primary)) 64%, var(--foreground));
		--specimen-bg: color-mix(in oklch, var(--specimen-accent, var(--primary)) 3.5%, var(--store-surface-elevated));
		background-color: var(--specimen-bg);
		transition: background-color 280ms ease;
	}

	:global(.dark) .specimen-plinth {
		--specimen-ink: color-mix(in oklch, var(--specimen-accent, var(--primary)) 78%, white);
		--specimen-bg: color-mix(in oklch, var(--specimen-accent, var(--primary)) 6.5%, var(--store-surface-elevated));
	}

	.specimen-horizon {
		background-color: var(--specimen-ink);
		transition: background-color 260ms ease;
	}

	.specimen-accent-ink {
		color: var(--specimen-ink);
	}

	.specimen-tick {
		position: absolute;
		width: 10px;
		height: 10px;
		pointer-events: none;
		border-color: color-mix(in oklch, var(--specimen-ink) 38%, transparent);
		transition: border-color 260ms ease;
	}

	.specimen-tick-tl {
		top: 14px;
		left: 14px;
		border-top: 1.5px solid;
		border-left: 1.5px solid;
	}

	.specimen-tick-tr {
		top: 14px;
		right: 14px;
		border-top: 1.5px solid;
		border-right: 1.5px solid;
	}

	.specimen-tick-bl {
		bottom: 14px;
		left: 14px;
		border-bottom: 1.5px solid;
		border-left: 1.5px solid;
	}

	.specimen-tick-br {
		bottom: 14px;
		right: 14px;
		border-bottom: 1.5px solid;
		border-right: 1.5px solid;
	}

	@keyframes specimen-reveal {
		from {
			opacity: 0;
			transform: translateY(7px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	.specimen-enter {
		animation: specimen-reveal 240ms cubic-bezier(0.22, 1, 0.36, 1);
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
		.roster-arrow-cue,
		.specimen-enter,
		.portal-door-icon {
			animation: none !important;
			transition: none !important;
			transform: none !important;
		}
	}
</style>
