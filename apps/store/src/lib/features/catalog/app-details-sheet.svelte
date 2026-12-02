<script lang="ts">
import { prefersReducedMotion } from "@mulverse/ui";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@mulverse/ui/components/ui/accordion";
import { Button } from "@mulverse/ui/components/ui/button";
import { Dialog as DialogPrimitive } from "@mulverse/ui/primitives";
import {
  BadgeCheck,
  Check,
  CircleAlert,
  Info,
  Minus,
  Package,
  X,
} from "@mulverse/ui/icons";
import {
  calculateOfferTotal,
  clampOrderQuantity,
  getMaxOrderQuantity,
  getMinOrderQuantity,
  getText,
  isOfferOrderable,
  starterCatalog,
} from "@mulverse/catalog";
import type { App } from "@mulverse/catalog";
import { onMount, tick } from "svelte";
import {
  formatOriginBadge,
  formatStoreCreditAmount,
  formatStoreDuration,
  formatStorePrice,
  formatStoreSavedBadge,
  formatStoreStock,
  formatStoreWarranty,
  resolveAppDataOrigin,
} from "#lib/catalog-format.js";
import { getAppMetrics } from "#lib/catalog-helpers.js";
import AppLogo from "#lib/components/app-logo.svelte";
import CategoryIcon from "#lib/components/category-icon.svelte";
import MarkdownContent from "#lib/components/markdown-content.svelte";
import OfferCard from "#lib/features/catalog/offer-card.svelte";
import { getStoreDirection, type StoreLocale } from "#lib/i18n.js";
import { setMascotMood } from "#lib/mascot.svelte.js";
import { m } from "#lib/paraglide/messages.js";

export type ModalOriginSnapshot = {
  cardRect: { left: number; top: number; width: number; height: number };
  logoRect: { left: number; top: number; width: number; height: number } | null;
};

type Props = {
  app: App | undefined;
  locale: StoreLocale;
  open?: boolean;
  originSnapshot?: ModalOriginSnapshot | null;
  onRequestOffer: (app: App, subscriptionId: string, quantity: number) => void;
};

let {
  app,
  locale,
  open = $bindable(false),
  originSnapshot = null,
  onRequestOffer,
}: Props = $props();

let isMobileViewport = $state(false);
let selectedGroupId = $state<string>("all");
let selectedOfferId = $state<string | undefined>();
let quantity = $state<number>(1);

let panelEl = $state<HTMLDivElement | null>(null);
let desktopLogoEl = $state<HTMLDivElement | null>(null);
let mobileLogoEl = $state<HTMLDivElement | null>(null);

let tabsWrapperEl = $state<HTMLDivElement | null>(null);
let tabIndicatorStyle = $state("");
let tabIndicatorReady = $state(false);

onMount(() => {
  const media = window.matchMedia("(max-width: 767px)");
  const update = () => {
    isMobileViewport = media.matches;
  };
  update();
  media.addEventListener("change", update);
  return () => {
    media.removeEventListener("change", update);
    setMascotMood("idle");
  };
});

const category = $derived(
  app
    ? starterCatalog.categories.find((entry) => entry.id === app.categoryId)
    : undefined,
);
const metrics = $derived(app ? getAppMetrics(app) : undefined);
const appAccent = $derived(
  metrics?.accentColor ?? category?.accent ?? "#4f6ef7",
);
const appDataOrigin = $derived(app ? resolveAppDataOrigin(app) : "sample");
const offerGroups = $derived(
  (app?.offerGroups ?? []).toSorted((left, right) => left.order - right.order),
);
const hasMultipleGroups = $derived(offerGroups.length > 1);
const orderedOffers = $derived(
  (app?.subscriptions ?? []).toSorted((left, right) => left.order - right.order),
);
const isApiCreditApp = $derived(
  orderedOffers.length > 0 &&
    orderedOffers.every((offer) => offer.creditValue !== undefined),
);
const visibleOffers = $derived(
  selectedGroupId === "all" || !hasMultipleGroups
    ? orderedOffers
    : orderedOffers.filter((offer) => offer.groupId === selectedGroupId),
);
const selectedOffer = $derived(
  orderedOffers.find((offer) => offer.id === selectedOfferId),
);
const canOrderSelected = $derived(
  Boolean(app && selectedOffer && isOfferOrderable(app, selectedOffer)),
);
const minQty = $derived(
  selectedOffer ? getMinOrderQuantity(selectedOffer) : 1,
);
const maxQty = $derived(
  selectedOffer ? getMaxOrderQuantity(selectedOffer) : undefined,
);
const calculation = $derived(
  selectedOffer && canOrderSelected
    ? calculateOfferTotal(selectedOffer, quantity)
    : undefined,
);
const activeGroupMeta = $derived(
  selectedGroupId !== "all"
    ? offerGroups.find((group) => group.id === selectedGroupId)
    : undefined,
);
const selectedWarrantyText = $derived(
  formatStoreWarranty(selectedOffer?.warranty, locale),
);
const selectedDurationText = $derived(
  formatStoreDuration(selectedOffer?.duration, locale),
);
const visibleAttributes = $derived(
  (app?.attributes ?? []).filter(
    (attr) => attr.id !== "category" && attr.id !== "data-mode",
  ),
);

function updateTabIndicator(): void {
  if (!tabsWrapperEl) return;
  const activeTab = tabsWrapperEl.querySelector<HTMLButtonElement>(
    `button[data-group-id="${selectedGroupId}"]`,
  );
  if (!activeTab) {
    tabIndicatorReady = false;
    return;
  }
  const containerRect = tabsWrapperEl.getBoundingClientRect();
  const btnRect = activeTab.getBoundingClientRect();
  const left = btnRect.left - containerRect.left;
  const top = btnRect.top - containerRect.top;
  tabIndicatorStyle = `transform:translate3d(${left}px,${top}px,0);width:${btnRect.width}px;height:${btnRect.height}px;`;
  tabIndicatorReady = true;
}

$effect(() => {
  if (!app) {
    selectedGroupId = "all";
    selectedOfferId = undefined;
    quantity = 1;
    return;
  }

  selectedGroupId = "all";
  const defaultOffer =
    orderedOffers.find((offer) => offer.featured && isOfferOrderable(app, offer)) ??
    orderedOffers.find((offer) => isOfferOrderable(app, offer)) ??
    orderedOffers[0];
  selectedOfferId = defaultOffer?.id;
  quantity = defaultOffer ? getMinOrderQuantity(defaultOffer) : 1;
});

$effect(() => {
  void open;
  void selectedGroupId;
  void hasMultipleGroups;
  void locale;
  if (!open || !hasMultipleGroups) return;
  void tick().then(() => {
    updateTabIndicator();
  });
});

// Creative GPU-only origin-linked entrance transition (no GSAP, zero layout thrash)
$effect(() => {
  if (!open || !app) {
    setMascotMood("idle");
    return;
  }

  setMascotMood("curious");
  let cancelled = false;

  void tick().then(() => {
    if (cancelled || prefersReducedMotion() || !panelEl) return;

    if (isMobileViewport) {
      panelEl.animate(
        [
          { transform: "translate3d(0, 44px, 0)", opacity: 0.2 },
          { transform: "translate3d(0, 0, 0)", opacity: 1 },
        ],
        {
          duration: 280,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        },
      );
    } else if (originSnapshot?.cardRect) {
      const panelRect = panelEl.getBoundingClientRect();
      const cardCx =
        originSnapshot.cardRect.left + originSnapshot.cardRect.width / 2;
      const cardCy =
        originSnapshot.cardRect.top + originSnapshot.cardRect.height / 2;
      const panelCx = panelRect.left + panelRect.width / 2;
      const panelCy = panelRect.top + panelRect.height / 2;
      const clamp = (val: number, min: number, max: number) =>
        Math.max(min, Math.min(max, val));
      const dx = clamp((cardCx - panelCx) * 0.42, -240, 240);
      const dy = clamp((cardCy - panelCy) * 0.42, -200, 200);

      panelEl.animate(
        [
          {
            transform: `translate3d(${dx}px, ${dy}px, 0) scale(0.93)`,
            opacity: 0.35,
          },
          { transform: "translate3d(0, 0, 0) scale(1)", opacity: 1 },
        ],
        {
          duration: 300,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        },
      );
    } else {
      panelEl.animate(
        [
          { transform: "translate3d(0, 14px, 0) scale(0.97)", opacity: 0 },
          { transform: "translate3d(0, 0, 0) scale(1)", opacity: 1 },
        ],
        {
          duration: 240,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        },
      );
    }

    const activeLogoEl = isMobileViewport ? mobileLogoEl : desktopLogoEl;
    if (originSnapshot?.logoRect && activeLogoEl) {
      const targetRect = activeLogoEl.getBoundingClientRect();
      if (targetRect.width > 0 && originSnapshot.logoRect.width > 0) {
        const ldx =
          originSnapshot.logoRect.left +
          originSnapshot.logoRect.width / 2 -
          (targetRect.left + targetRect.width / 2);
        const ldy =
          originSnapshot.logoRect.top +
          originSnapshot.logoRect.height / 2 -
          (targetRect.top + targetRect.height / 2);
        const lscale = Math.max(
          0.4,
          Math.min(1.05, originSnapshot.logoRect.width / targetRect.width),
        );
        activeLogoEl.animate(
          [
            {
              transform: `translate3d(${ldx}px, ${ldy}px, 0) scale(${lscale})`,
            },
            { transform: "translate3d(0, 0, 0) scale(1)" },
          ],
          {
            duration: 360,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          },
        );
      }
    }
  });

  return () => {
    cancelled = true;
  };
});

function selectOffer(offerId: string, nextQuantity?: number): void {
  selectedOfferId = offerId;
  const offer = orderedOffers.find((entry) => entry.id === offerId);
  if (!offer) return;
  const target = nextQuantity ?? getMinOrderQuantity(offer);
  quantity = clampOrderQuantity(offer, target);
  if (nextQuantity && nextQuantity > 1) {
    setMascotMood("wink");
  }
}

function selectGroup(groupId: string): void {
  selectedGroupId = groupId;
  const offersInGroup =
    groupId === "all"
      ? orderedOffers
      : orderedOffers.filter((offer) => offer.groupId === groupId);
  if (!offersInGroup.some((offer) => offer.id === selectedOfferId)) {
    const first =
      offersInGroup.find((offer) => app && isOfferOrderable(app, offer)) ??
      offersInGroup[0];
    if (first) selectOffer(first.id);
  }
}

function adjustQuantity(delta: number): void {
  if (!selectedOffer) return;
  quantity = clampOrderQuantity(selectedOffer, quantity + delta);
}

function setPresetQuantity(targetQty: number): void {
  if (!selectedOffer) return;
  quantity = clampOrderQuantity(selectedOffer, targetQty);
  setMascotMood("wink");
}

function localized(value: Parameters<typeof getText>[0]): string {
  return getText(value, locale);
}

function formatMoney(amount: number, currency: string): string {
  return (
    formatStorePrice({ amount, currency }, locale) ?? `${amount} ${currency}`
  );
}

function originNoticeText(): string {
  if (appDataOrigin === "confirmed") {
    return m.store_origin_confirmed_notice({}, { locale });
  }
  if (appDataOrigin === "reference") {
    return m.store_origin_reference_notice({}, { locale });
  }
  return m.store_origin_sample_notice({}, { locale });
}

function originBadgeClasses(): string {
  if (appDataOrigin === "confirmed") {
    return "border-[color-mix(in_oklch,var(--store-verified)_40%,transparent)] bg-[color-mix(in_oklch,var(--store-verified)_12%,transparent)] text-[var(--store-verified)]";
  }
  if (appDataOrigin === "reference") {
    return "border-primary/35 bg-primary/10 text-primary dark:border-[#7da6ff]/40 dark:bg-[#7da6ff]/12 dark:text-[#a8c5ff]";
  }
  return "border-dashed border-[var(--store-hairline-strong)] bg-[var(--store-surface-subtle)] text-muted-foreground";
}
</script>

<DialogPrimitive.Root bind:open>
	<DialogPrimitive.Portal>
		<!-- Crisp balanced dimming overlay with zero heavy full-screen backdrop blur -->
		<DialogPrimitive.Overlay
			data-slot="store-dialog-overlay"
			class="store-modal-scrim fixed inset-0 z-[var(--z-index-modal)] transition-opacity duration-200 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0"
		/>

		<DialogPrimitive.Content
			data-slot="store-dialog-content"
			dir={getStoreDirection(locale)}
			style={`--modal-accent:${appAccent}`}
			class={isMobileViewport
				? "fixed inset-x-0 bottom-0 z-[var(--z-index-modal)] flex max-h-[92dvh] w-full flex-col outline-none"
				: "fixed inset-0 z-[var(--z-index-modal)] flex items-center justify-center p-4 outline-none pointer-events-none sm:p-6"}
		>
			{#if app}
				<div
					bind:this={panelEl}
					class={isMobileViewport
						? "pointer-events-auto relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-b-0 border-[var(--store-hairline-strong)] bg-[var(--store-surface)] text-foreground shadow-[0_-20px_60px_-20px_oklch(0_0_0/0.45)]"
						: "pointer-events-auto relative grid h-[min(86dvh,45.5rem)] max-h-[88dvh] w-[min(94vw,60rem)] grid-cols-12 overflow-hidden rounded-2xl border border-[var(--store-hairline-strong)] bg-[var(--store-surface)] text-foreground shadow-[0_32px_96px_-28px_oklch(0_0_0/0.45)]"}
				>
					<!-- Desktop Close Button -->
					{#if !isMobileViewport}
						<DialogPrimitive.Close
							class="absolute end-4 top-4 z-30 grid size-9 cursor-pointer place-items-center rounded-full border border-[var(--store-hairline-strong)] bg-[var(--store-surface-elevated)] text-muted-foreground transition-colors hover:border-foreground/35 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
							aria-label={m.store_close_details({}, { locale })}
						>
							<X class="size-4" />
						</DialogPrimitive.Close>
					{/if}

					<!-- MOBILE HEADER (Bottom Sheet) -->
					{#if isMobileViewport}
						<header class="shrink-0 border-b border-[var(--store-hairline)] bg-[var(--store-surface-elevated)] px-5 pb-3.5 pt-2.5 text-start">
							<span
								class="mx-auto mb-3 block h-1 w-10 rounded-full bg-[var(--store-hairline-strong)]"
								aria-hidden="true"
							></span>
							<div class="flex items-start justify-between gap-3">
								<div class="flex min-w-0 items-center gap-3.5">
									<div
										bind:this={mobileLogoEl}
										class="relative grid shrink-0 place-items-center"
									>
										<AppLogo {app} {locale} size={48} framed={false} decorative />
									</div>
									<div class="min-w-0 space-y-1">
										<div class="flex flex-wrap items-center gap-1.5">
											<DialogPrimitive.Title class="truncate text-lg font-bold leading-tight text-foreground">
												<span dir="auto">{localized(app.name)}</span>
											</DialogPrimitive.Title>
											{#if category}
												<span class="inline-flex items-center gap-1 rounded-md border border-[var(--store-hairline)] bg-[var(--store-surface-subtle)] px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
													<span style={`color:${category.accent}`} class="inline-flex items-center">
														<CategoryIcon categoryId={category.id} size={11} />
													</span>
													<span>{localized(category.name)}</span>
												</span>
											{/if}
										</div>
										<DialogPrimitive.Description class="line-clamp-2 text-xs leading-5 text-muted-foreground">
											{localized(app.description)}
										</DialogPrimitive.Description>
									</div>
								</div>
								<DialogPrimitive.Close
									class="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border border-[var(--store-hairline-strong)] bg-[var(--store-surface)] text-muted-foreground transition-colors hover:text-foreground"
									aria-label={m.store_close_details({}, { locale })}
								>
									<X class="size-4" />
								</DialogPrimitive.Close>
							</div>
						</header>
					{/if}

					<!-- DESKTOP START COLUMN: Identity Showcase + Details + Pinned Calculator Dock -->
					{#if !isMobileViewport}
						<aside class="col-span-5 flex min-h-0 flex-col border-e border-[var(--store-hairline)] bg-[var(--store-surface-elevated)] text-start">
							<!-- Scrollable Identity & Terms Showcase -->
							<div data-lenis-prevent class="scrollbar-none min-h-0 flex-1 overflow-y-auto overscroll-y-contain">
								<!-- Luminous Brand Showcase Banner (Transparent Mark, Zero Heavy Box) -->
								<div class="relative overflow-hidden border-b border-[var(--store-hairline)] px-6 pb-6 pt-7">
									<div
										class="pointer-events-none absolute inset-0 opacity-70"
										style={`background: radial-gradient(circle at 22% 24%, color-mix(in oklch, ${appAccent} 16%, transparent), transparent 65%);`}
										aria-hidden="true"
									></div>

									<div class="relative z-[1] flex items-center justify-between gap-3">
										<div bind:this={desktopLogoEl} class="grid place-items-center py-1">
											<AppLogo {app} {locale} size={76} framed={false} decorative />
										</div>

										<div class="flex flex-col items-end gap-1.5">
											{#if category}
												<span class="inline-flex items-center gap-1.5 rounded-md border border-[var(--store-hairline)] bg-[var(--store-surface)]/85 px-2.5 py-0.5 text-[11px] font-medium text-foreground/85">
													<span style={`color:${category.accent}`} class="inline-flex items-center">
														<CategoryIcon categoryId={category.id} size={12} />
													</span>
													<span>{localized(category.name)}</span>
												</span>
											{/if}
											<span class={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${originBadgeClasses()}`}>
												{formatOriginBadge(appDataOrigin, locale)}
											</span>
										</div>
									</div>

									<div class="relative z-[1] mt-5 space-y-2">
										<DialogPrimitive.Title class="text-2xl font-bold leading-tight tracking-tight text-foreground">
											<span dir="auto">{localized(app.name)}</span>
										</DialogPrimitive.Title>
										<DialogPrimitive.Description class="text-[13px] leading-6 text-muted-foreground">
											{localized(app.description)}
										</DialogPrimitive.Description>
									</div>
								</div>

								<!-- Features / Specs / Markdown Details in Start Column -->
								<div class="space-y-4 p-6">
									{#if visibleAttributes.length}
										<dl class={`grid gap-2.5 ${visibleAttributes.length === 1 ? "grid-cols-1" : "grid-cols-2"}`}>
											{#each visibleAttributes as attr (attr.id)}
												<div class="rounded-xl border border-[var(--store-hairline)] bg-[var(--store-surface)] px-3.5 py-2.5">
													<dt class="text-[10px] font-medium text-muted-foreground">
														{localized(attr.label)}
													</dt>
													<dd class="mt-0.5 text-xs font-semibold leading-5 text-foreground" dir="auto">
														{localized(attr.value)}
													</dd>
												</div>
											{/each}
										</dl>
									{/if}

									{#if app.details || selectedOffer?.terms || selectedOffer?.features?.length}
										<Accordion type="single" value="details" class="overflow-hidden rounded-xl border border-[var(--store-hairline)] bg-[var(--store-surface)]">
											<AccordionItem value="details" class="border-b-0">
												<AccordionTrigger class="px-4 py-3 text-xs font-semibold text-foreground hover:no-underline focus-visible:ring-inset">
													{m.store_terms_heading({}, { locale })}
												</AccordionTrigger>
												<AccordionContent class="space-y-3 px-4 pb-4 text-xs leading-6 text-muted-foreground">
													{#if selectedOffer?.features?.length}
														<ul class="space-y-1.5">
															{#each selectedOffer.features as feature}
																<li class="flex items-start gap-2 text-foreground/90">
																	<Check class="mt-0.5 size-3.5 shrink-0 text-[var(--store-verified)]" aria-hidden="true" />
																	<span>{localized(feature)}</span>
																</li>
															{/each}
														</ul>
													{/if}
													{#if selectedOffer?.terms}
														<div class="border-t border-[var(--store-hairline)] pt-2.5">
															<MarkdownContent content={selectedOffer.terms} {locale} hideFirstHeading />
														</div>
													{/if}
													{#if app.details}
														<div class="border-t border-[var(--store-hairline)] pt-2.5">
															<MarkdownContent content={app.details} {locale} hideFirstHeading />
														</div>
													{/if}
												</AccordionContent>
											</AccordionItem>
										</Accordion>
									{/if}

									<!-- Transparent Origin Separation Notice -->
									<div class="flex items-start gap-2 rounded-xl border border-[var(--store-hairline)] bg-[var(--store-surface-subtle)] px-3.5 py-2.5 text-[11px] leading-5 text-muted-foreground">
										<Info class="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
										<p>{originNoticeText()}</p>
									</div>
								</div>
							</div>

							<!-- Pinned Desktop Interactive Summary & Quantity Dock -->
							<footer class="shrink-0 space-y-3 border-t border-[var(--store-hairline)] bg-[var(--store-surface)] px-6 py-4">
								{#if selectedOffer && calculation && canOrderSelected}
									<div class="flex items-center justify-between gap-2 text-xs">
										<div class="min-w-0">
											<span class="block text-[10px] font-medium text-muted-foreground">
												{m.store_selected_plan_label({}, { locale })}
											</span>
											<p class="truncate font-semibold text-foreground" dir="auto">
												{localized(selectedOffer.name)}
											</p>
										</div>
										{#if selectedDurationText || selectedWarrantyText}
											<div class="shrink-0 text-end text-[11px] text-muted-foreground">
												{#if selectedDurationText}<span>{selectedDurationText}</span>{/if}
												{#if selectedDurationText && selectedWarrantyText}<span> · </span>{/if}
												{#if selectedWarrantyText}<span>{selectedWarrantyText}</span>{/if}
											</div>
										{/if}
									</div>

									<div class="flex items-center justify-between gap-3 pt-0.5">
										<!-- Quantity Stepper + Quick API Presets -->
										<div class="flex items-center gap-2">
											<div class="inline-flex items-center rounded-full border border-[var(--store-hairline-strong)] bg-[var(--store-surface-elevated)] p-0.5">
												<button
													type="button"
													disabled={quantity <= minQty}
													onclick={() => adjustQuantity(-1)}
													aria-label={m.store_quantity_decrease({}, { locale })}
													class="grid size-7 cursor-pointer place-items-center rounded-full text-foreground transition-colors hover:bg-[var(--store-surface-hover)] disabled:cursor-not-allowed disabled:opacity-35"
												>
													<Minus class="size-3.5" />
												</button>
												<span class="store-nums min-w-[2.25rem] text-center text-xs font-semibold text-foreground">
													{calculation.quantity}
												</span>
												<button
													type="button"
													disabled={maxQty !== undefined && quantity >= maxQty}
													onclick={() => adjustQuantity(1)}
													aria-label={m.store_quantity_increase({}, { locale })}
													class="grid size-7 cursor-pointer place-items-center rounded-full text-foreground transition-colors hover:bg-[var(--store-surface-hover)] disabled:cursor-not-allowed disabled:opacity-35"
												>
													<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" class="size-3.5" aria-hidden="true">
														<path d="M8 3.25v9.5M3.25 8h9.5" />
													</svg>
												</button>
											</div>

											{#if isApiCreditApp && (maxQty === undefined || maxQty >= 10)}
												<div class="flex items-center gap-1">
													{#each [1, 5, 10] as preset (preset)}
														<button
															type="button"
															onclick={() => setPresetQuantity(preset)}
															class={`store-nums cursor-pointer rounded-full border px-2 py-0.5 text-[10px] font-medium transition-colors ${
																calculation.quantity === preset
																	? "border-primary/60 bg-primary/14 text-primary"
																	: "border-[var(--store-hairline)] text-muted-foreground hover:text-foreground"
															}`}
														>
															×{preset}
														</button>
													{/each}
												</div>
											{/if}
										</div>

										<!-- Live Calculated Total -->
										<div class="store-nums flex shrink-0 flex-col items-end text-end">
											<span class="whitespace-nowrap text-[10px] font-medium text-muted-foreground">
												{m.store_total_label({}, { locale })}
											</span>
											<div class="flex items-baseline justify-end gap-2">
												{#if calculation.discountAmount > 0}
													<span class="whitespace-nowrap text-[11px] font-medium text-[var(--store-verified)]">
														<bdi>{formatStoreSavedBadge(
															formatMoney(calculation.discountAmount, calculation.currency),
															locale,
														)}</bdi>
													</span>
												{:else if calculation.bonusUnits > 0}
													<span class="whitespace-nowrap text-[11px] font-medium text-primary">
														<bdi>{m.store_bonus_units_applied({ count: calculation.bonusUnits }, { locale })}</bdi>
													</span>
												{/if}
												<span dir="ltr" class="text-lg font-bold tracking-tight text-foreground">
													<bdi>{formatMoney(calculation.total, calculation.currency)}</bdi>
												</span>
											</div>
										</div>
									</div>
								{/if}

								<Button
									class="h-11 w-full cursor-pointer rounded-full text-sm font-semibold"
									disabled={!canOrderSelected || !selectedOffer}
									onclick={() => {
										if (selectedOffer && canOrderSelected) {
											onRequestOffer(app, selectedOffer.id, calculation?.quantity ?? 1);
										}
									}}
								>
									{#if canOrderSelected}
										{m.store_request_offer({}, { locale })}
									{:else if selectedOffer?.status === "coming-soon" || app.status === "coming-soon"}
										{m.store_price_pending({}, { locale })}
									{:else}
										{m.store_offer_unavailable({}, { locale })}
									{/if}
								</Button>
							</footer>
						</aside>
					{/if}

					<!-- END COLUMN (DESKTOP) / MAIN BODY (MOBILE): Offers, Groups Tabs & API Credit Tiers -->
					<div class={isMobileViewport ? "flex min-h-0 flex-1 flex-col" : "col-span-7 flex min-h-0 flex-col bg-[var(--store-surface)]"}>
						<!-- Sticky Offers / Group Tabs Header -->
						<div class="shrink-0 border-b border-[var(--store-hairline)] bg-[var(--store-surface)] px-5 py-3.5 sm:px-6">
							<div class="flex items-center justify-between gap-3 pe-10 sm:pe-12">
								<div>
									<h2 id="store-offers-heading" class="text-sm font-semibold text-foreground sm:text-base">
										{isApiCreditApp
											? m.store_credit_tiers_heading({}, { locale })
											: m.store_offers_heading({}, { locale })}
									</h2>
									{#if !isMobileViewport && activeGroupMeta?.description}
										<p class="mt-0.5 text-xs text-muted-foreground">
											{localized(activeGroupMeta.description)}
										</p>
									{/if}
								</div>

								{#if visibleOffers.length > 0}
									<span class="store-nums shrink-0 text-xs font-medium text-muted-foreground">
										{isApiCreditApp
											? m.store_tiers_count({ count: visibleOffers.length }, { locale })
											: m.store_plans_count({ count: visibleOffers.length }, { locale })}
									</span>
								{/if}
							</div>

							<!-- Group Tabs with Fluid Sliding Indicator -->
							{#if hasMultipleGroups}
								<div
									class="scrollbar-none -mx-1 mt-3 overflow-x-auto px-1 pb-0.5"
									role="tablist"
									aria-label={m.store_offers_heading({}, { locale })}
								>
									<div
										bind:this={tabsWrapperEl}
										class="relative flex w-max items-center gap-1.5"
									>
										{#if tabIndicatorReady}
											<span
												class="pointer-events-none absolute left-0 top-0 z-0 rounded-full bg-foreground transition-[transform,width,height] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
												style={tabIndicatorStyle}
												aria-hidden="true"
											></span>
										{/if}

										<button
											type="button"
											role="tab"
											data-group-id="all"
											aria-selected={selectedGroupId === "all"}
											onclick={() => selectGroup("all")}
											class={`relative z-[1] inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors ${
												selectedGroupId === "all"
													? tabIndicatorReady
														? "border-transparent bg-transparent text-background"
														: "border-foreground bg-foreground text-background"
													: "border-[var(--store-hairline-strong)] bg-[var(--store-surface-elevated)] text-foreground/80 hover:text-foreground"
											}`}
										>
											<span>{m.store_all_groups({}, { locale })}</span>
											<span class="store-nums text-[10px] opacity-75">
												{orderedOffers.length}
											</span>
										</button>

										{#each offerGroups as group (group.id)}
											{@const count = orderedOffers.filter((offer) => offer.groupId === group.id).length}
											{#if count > 0}
												<button
													type="button"
													role="tab"
													data-group-id={group.id}
													aria-selected={selectedGroupId === group.id}
													onclick={() => selectGroup(group.id)}
													class={`relative z-[1] inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors ${
														selectedGroupId === group.id
															? tabIndicatorReady
																? "border-transparent bg-transparent text-background"
																: "border-foreground bg-foreground text-background"
															: "border-[var(--store-hairline-strong)] bg-[var(--store-surface-elevated)] text-foreground/80 hover:text-foreground"
													}`}
												>
													<span>{localized(group.label)}</span>
													<span class="store-nums text-[10px] opacity-75">{count}</span>
												</button>
											{/if}
										{/each}
									</div>
								</div>
							{/if}
						</div>

						<!-- Scrollable Offers / API Credit Grid -->
						<div
							data-lenis-prevent
							class="scrollbar-none min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-y-contain px-5 py-4 sm:px-6 sm:py-5"
						>
							{#if isMobileViewport && activeGroupMeta?.description}
								<p class="text-xs leading-5 text-muted-foreground">
									{localized(activeGroupMeta.description)}
								</p>
							{/if}

							{#if isApiCreditApp}
								<div
									role="radiogroup"
									aria-labelledby="store-offers-heading"
									class="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
								>
									{#each visibleOffers as offer (offer.id)}
										{@const isSelected = selectedOffer?.id === offer.id}
										{@const creditText = formatStoreCreditAmount(offer.creditValue, locale)}
										{@const priceText = formatStorePrice(offer.price, locale)}
										{@const stock = formatStoreStock(offer, locale)}
										<button
											type="button"
											role="radio"
											aria-checked={isSelected}
											onclick={() => selectOffer(offer.id)}
											class={`relative flex cursor-pointer flex-col items-start justify-between gap-2.5 rounded-xl border p-3.5 text-start transition-[border-color,background-color,box-shadow,transform] duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
												isSelected
													? "border-primary/75 bg-[color-mix(in_srgb,var(--store-surface-elevated)_91%,var(--primary)_9%)] ring-1 ring-primary/30"
													: "border-[var(--store-hairline-strong)] bg-[var(--store-surface-elevated)] hover:border-foreground/30 hover:bg-[var(--store-surface-hover)]"
											}`}
										>
											<div class="flex w-full items-center justify-between gap-1">
												<span dir="ltr" class="store-nums font-mono text-base font-bold text-foreground">
													{creditText}
												</span>
												{#if isSelected}
													<span class="grid size-4.5 place-items-center rounded-full bg-primary text-primary-foreground">
														<Check class="size-2.5 stroke-[3]" />
													</span>
												{/if}
											</div>

											<div class="w-full space-y-0.5 border-t border-[var(--store-hairline)] pt-2">
												<div dir="ltr" class="store-nums text-xs font-semibold text-foreground">
													<bdi>{priceText ?? m.store_price_pending({}, { locale })}</bdi>
												</div>
												{#if stock}
													<div class="store-nums truncate text-[10px] text-muted-foreground">
														{stock.label}
													</div>
												{/if}
											</div>
										</button>
									{/each}
								</div>

								{#if selectedOffer}
									{@const warranty = formatStoreWarranty(selectedOffer.warranty, locale)}
									{@const stock = formatStoreStock(selectedOffer, locale)}
									{@const dur = formatStoreDuration(selectedOffer.duration, locale)}
									<div class="space-y-3 rounded-xl border border-[var(--store-hairline-strong)] bg-[var(--store-surface-elevated)] p-4">
										<div class="flex items-start justify-between gap-3">
											<div class="space-y-1">
												<p class="text-sm font-semibold text-foreground">
													<bdi dir="auto">{localized(selectedOffer.name)}</bdi>
												</p>
												{#if selectedOffer.description}
													<p class="text-xs leading-5 text-muted-foreground">
														{localized(selectedOffer.description)}
													</p>
												{/if}
											</div>
											{#if dur}
												<span class="shrink-0 rounded-full border border-[var(--store-hairline)] bg-[var(--store-surface-subtle)] px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
													{dur}
												</span>
											{/if}
										</div>

										<div class="flex flex-wrap items-center gap-1.5">
											{#if warranty}
												<span class="inline-flex items-center gap-1 rounded-full border border-[color-mix(in_oklch,var(--store-verified)_35%,transparent)] bg-[color-mix(in_oklch,var(--store-verified)_10%,transparent)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--store-verified)]">
													<BadgeCheck class="size-3" aria-hidden="true" />
													<span>{warranty}</span>
												</span>
											{/if}
											{#if stock}
												<span class="store-nums inline-flex items-center gap-1 rounded-full border border-[var(--store-hairline)] bg-[var(--store-surface-subtle)] px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
													{#if stock.state === "low-stock" || stock.state === "out-of-stock"}
														<CircleAlert class="size-3" aria-hidden="true" />
													{:else}
														<Package class="size-3" aria-hidden="true" />
													{/if}
													<span>{stock.label}</span>
												</span>
											{/if}
										</div>
									</div>
								{/if}
							{:else if visibleOffers.length > 0}
								<div role="radiogroup" aria-labelledby="store-offers-heading" class="space-y-3">
									{#each visibleOffers as offer (offer.id)}
										<OfferCard
											{offer}
											appStatus={app.status}
											{locale}
											selected={selectedOffer?.id === offer.id}
											activeQuantity={selectedOffer?.id === offer.id ? quantity : 1}
											onSelect={() => selectOffer(offer.id)}
											onSelectBulkQuantity={(targetQty) => selectOffer(offer.id, targetQty)}
										/>
									{/each}
								</div>
							{:else}
								<div class="rounded-xl border border-[var(--store-hairline-strong)] bg-[var(--store-surface-elevated)] p-6 text-center">
									<p class="text-sm font-semibold text-foreground">
										{m.store_coming_soon({}, { locale })}
									</p>
									<p class="mt-1.5 text-xs leading-5 text-muted-foreground">
										{m.store_no_offers_description({}, { locale })}
									</p>
								</div>
							{/if}

							<!-- Mobile-only Accordion & Origin Notice inside scroll body -->
							{#if isMobileViewport}
								{#if app.details || selectedOffer?.terms || selectedOffer?.features?.length}
									<Accordion type="single" class="overflow-hidden rounded-xl border border-[var(--store-hairline)] bg-[var(--store-surface-elevated)]">
										<AccordionItem value="details" class="border-b-0">
											<AccordionTrigger class="px-4 py-3 text-xs font-semibold text-foreground hover:no-underline focus-visible:ring-inset">
												{m.store_terms_heading({}, { locale })}
											</AccordionTrigger>
											<AccordionContent class="space-y-3 px-4 pb-4 text-xs leading-6 text-muted-foreground">
												{#if selectedOffer?.features?.length}
													<ul class="space-y-1.5">
														{#each selectedOffer.features as feature}
															<li class="flex items-start gap-2 text-foreground/90">
																<Check class="mt-0.5 size-3.5 shrink-0 text-[var(--store-verified)]" aria-hidden="true" />
																<span>{localized(feature)}</span>
															</li>
														{/each}
													</ul>
												{/if}
												{#if selectedOffer?.terms}
													<div class="border-t border-[var(--store-hairline)] pt-2.5">
														<MarkdownContent content={selectedOffer.terms} {locale} hideFirstHeading />
													</div>
												{/if}
												{#if app.details}
													<div class="border-t border-[var(--store-hairline)] pt-2.5">
														<MarkdownContent content={app.details} {locale} hideFirstHeading />
													</div>
												{/if}
											</AccordionContent>
										</AccordionItem>
									</Accordion>
								{/if}

								<div class="flex items-start gap-2 rounded-xl border border-[var(--store-hairline)] bg-[var(--store-surface-subtle)] px-3.5 py-2.5 text-[11px] leading-5 text-muted-foreground">
									<Info class="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
									<p>{originNoticeText()}</p>
								</div>
							{/if}
						</div>
					</div>

					<!-- MOBILE STICKY FOOTER (Bottom Sheet) -->
					{#if isMobileViewport}
						<footer class="shrink-0 space-y-3 border-t border-[var(--store-hairline)] bg-[var(--store-surface-elevated)] px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3.5">
							{#if selectedOffer && calculation && canOrderSelected}
								<div class="flex items-center justify-between gap-3">
									<div class="flex items-center gap-2">
										<span class="text-xs font-medium text-muted-foreground">
											{m.store_quantity_label({}, { locale })}
										</span>
										<div class="inline-flex items-center rounded-full border border-[var(--store-hairline-strong)] bg-[var(--store-surface)] p-0.5">
											<button
												type="button"
												disabled={quantity <= minQty}
												onclick={() => adjustQuantity(-1)}
												aria-label={m.store_quantity_decrease({}, { locale })}
												class="grid size-7 cursor-pointer place-items-center rounded-full text-foreground transition-colors hover:bg-[var(--store-surface-hover)] disabled:cursor-not-allowed disabled:opacity-40"
											>
												<Minus class="size-3.5" />
											</button>
											<span class="store-nums min-w-[2.25rem] text-center text-xs font-semibold text-foreground">
												{calculation.quantity}
											</span>
											<button
												type="button"
												disabled={maxQty !== undefined && quantity >= maxQty}
												onclick={() => adjustQuantity(1)}
												aria-label={m.store_quantity_increase({}, { locale })}
												class="grid size-7 cursor-pointer place-items-center rounded-full text-foreground transition-colors hover:bg-[var(--store-surface-hover)] disabled:cursor-not-allowed disabled:opacity-40"
											>
												<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" class="size-3.5" aria-hidden="true">
													<path d="M8 3.25v9.5M3.25 8h9.5" />
												</svg>
											</button>
										</div>
									</div>

									<div class="store-nums flex shrink-0 flex-col items-end text-end">
										<span class="whitespace-nowrap text-[10px] font-medium text-muted-foreground">
											{m.store_total_label({}, { locale })}
										</span>
										<div class="flex items-baseline justify-end gap-2">
											{#if calculation.discountAmount > 0}
												<span class="whitespace-nowrap text-[11px] font-medium text-[var(--store-verified)]">
													<bdi>{formatStoreSavedBadge(
														formatMoney(calculation.discountAmount, calculation.currency),
														locale,
													)}</bdi>
												</span>
											{:else if calculation.bonusUnits > 0}
												<span class="whitespace-nowrap text-[11px] font-medium text-primary">
													<bdi>{m.store_bonus_units_applied({ count: calculation.bonusUnits }, { locale })}</bdi>
												</span>
											{/if}
											<span dir="ltr" class="text-base font-bold text-foreground">
												<bdi>{formatMoney(calculation.total, calculation.currency)}</bdi>
											</span>
										</div>
									</div>
								</div>
							{/if}

							<Button
								class="h-11 w-full cursor-pointer rounded-full text-sm font-semibold"
								disabled={!canOrderSelected || !selectedOffer}
								onclick={() => {
									if (selectedOffer && canOrderSelected) {
										onRequestOffer(app, selectedOffer.id, calculation?.quantity ?? 1);
									}
								}}
							>
								{#if canOrderSelected}
									{m.store_request_offer({}, { locale })}
								{:else if selectedOffer?.status === "coming-soon" || app.status === "coming-soon"}
									{m.store_price_pending({}, { locale })}
								{:else}
									{m.store_offer_unavailable({}, { locale })}
								{/if}
							</Button>
						</footer>
					{/if}
				</div>
			{/if}
		</DialogPrimitive.Content>
	</DialogPrimitive.Portal>
</DialogPrimitive.Root>
