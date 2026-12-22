<script lang="ts">
import { page } from "$app/state";
import {
  calculateOfferTotal,
  clampOrderQuantity,
  getCompareAtSavingsPercent,
  getMaxOrderQuantity,
  getMinOrderQuantity,
  getText,
  isOfferInStock,
  isOfferOrderable,
} from "@mulverse/catalog";
import type { App, Category, Subscription } from "@mulverse/catalog";
import { observeReducedMotion, prefersReducedMotion } from "@mulverse/ui";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@mulverse/ui/components/ui/accordion";
import { Button } from "@mulverse/ui/components/ui/button";
import { Badge } from "@mulverse/ui/components/ui/badge";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@mulverse/ui/components/ui/dialog";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  CircleAlert,
  Info,
  Minus,
  Package,
  X,
} from "@mulverse/ui/icons";
import { onMount, tick } from "svelte";
import { cubicOut } from "svelte/easing";
import { fly } from "svelte/transition";
import {
  formatOriginBadge,
  formatStoreCreditAmount,
  formatStoreDuration,
  formatStorePrice,
  formatStoreSavedBadge,
  formatStoreStock,
  formatStoreWarranty,
  resolveAppDataOrigin,
  resolveOfferDataOrigin,
} from "#lib/catalog-format.js";
import { partitionAppOffers } from "#lib/catalog-helpers.js";
import AppLogo from "#lib/components/app-logo.svelte";
import MarkdownContent from "#lib/components/markdown-content.svelte";
import {
  type CurrencyPriceMatrix,
  getStoreCurrency,
  type StoreDisplayFxRates,
  withOfferDisplayCurrency,
} from "#lib/currency.svelte.js";
import AtlasGlyph from "#lib/features/catalog/atlas-glyph.svelte";
import OfferSelectorPanel from "#lib/features/catalog/offer-selector-panel.svelte";
import ProductShareMenu from "#lib/features/catalog/product-share-menu.svelte";
import {
  getLocalizedStoreHref,
  getStoreDirection,
  type StoreLocale,
} from "#lib/i18n.js";
import { pulseMascot, setMascotMood } from "#lib/mascot.svelte.js";
import { m } from "#lib/paraglide/messages.js";

export type ModalOriginSnapshot = {
  cardRect: { left: number; top: number; width: number; height: number };
  logoRect: { left: number; top: number; width: number; height: number } | null;
};

type Props = {
  app: App | undefined;
  categories?: readonly Category[];
  initialOfferId?: string;
  isPreviewMode?: boolean;
  locale: StoreLocale;
  open?: boolean;
  originSnapshot?: ModalOriginSnapshot | null;
  onRequestOffer: (app: App, subscriptionId: string, quantity: number) => void;
};

let {
  app,
  categories = [],
  initialOfferId,
  isPreviewMode = false,
  locale,
  open = $bindable(false),
  originSnapshot = null,
  onRequestOffer,
}: Props = $props();

let isMobileViewport = $state(false);
let reducedMotion = $state(false);
let selectedGroupId = $state<string>("all");
let selectedOfferId = $state<string | undefined>();
let quantity = $state<number>(1);
let showOutOfStockSection = $state(false);

let panelEl = $state<HTMLDivElement | null>(null);
let desktopLogoEl = $state<HTMLDivElement | null>(null);
let mobileLogoEl = $state<HTMLDivElement | null>(null);
let dragOffsetY = $state(0);
let isDraggingDrawer = $state(false);
let dragStartY = 0;
let dragStartTime = 0;

let shareMenuOpen = $state(false);

onMount(() => {
  const media = window.matchMedia("(max-width: 767px)");
  const update = () => {
    isMobileViewport = media.matches;
  };
  update();
  media.addEventListener("change", update);
  const stopMotionObserver = observeReducedMotion((reduced) => {
    reducedMotion = reduced;
  });
  return () => {
    media.removeEventListener("change", update);
    stopMotionObserver();
    setMascotMood("idle");
  };
});

const category = $derived(
  app ? categories.find((entry) => entry.id === app.categoryId) : undefined,
);
const offerPartition = $derived(partitionAppOffers(app));
const orderedOffers = $derived(offerPartition.orderedOffers);
const hasMixedStockOffers = $derived(offerPartition.hasMixedStockOffers);
const isApiCreditApp = $derived(offerPartition.isApiCreditApp);
const appDataOrigin = $derived(app ? resolveAppDataOrigin(app) : "sample");
const selectedOffer = $derived(
  orderedOffers.find((offer) => offer.id === selectedOfferId),
);
const isSelectedConfirmed = $derived(
  selectedOffer ? resolveOfferDataOrigin(selectedOffer) === "confirmed" : false,
);
const isSelectedDisplayablePrice = $derived(
  selectedOffer
    ? isSelectedConfirmed ||
        (isPreviewMode && resolveOfferDataOrigin(selectedOffer) === "sample")
    : false,
);
const canOrderSelected = $derived(
  Boolean(app && selectedOffer && isOfferOrderable(app, selectedOffer)),
);
const isSelectedInStock = $derived(
  selectedOffer ? isOfferInStock(selectedOffer) : false,
);
const isPrimaryActionDisabled = $derived(
  !selectedOffer || !canOrderSelected || !isSelectedInStock,
);
const minQty = $derived(selectedOffer ? getMinOrderQuantity(selectedOffer) : 1);
const maxQty = $derived(
  selectedOffer ? getMaxOrderQuantity(selectedOffer) : undefined,
);
const activeCurrency = $derived(
  getStoreCurrency(page.data.visitorCurrency as string | undefined),
);
const fxRates = $derived(page.data.fxRates as StoreDisplayFxRates | undefined);
const currencyMatrix = $derived(
  page.data.currencyMatrix as CurrencyPriceMatrix | undefined,
);
const selectedCurrencyOffer = $derived(
  selectedOffer && app
    ? withOfferDisplayCurrency({
        appId: app.id,
        offer: selectedOffer,
        targetCurrency: activeCurrency,
        matrix: currencyMatrix,
        fxRates,
      })
    : undefined,
);
const calculation = $derived(
  selectedCurrencyOffer && canOrderSelected && isSelectedDisplayablePrice
    ? calculateOfferTotal(selectedCurrencyOffer, quantity)
    : undefined,
);
const selectedWarrantyText = $derived(
  isSelectedConfirmed
    ? formatStoreWarranty(selectedOffer?.warranty, locale)
    : undefined,
);
const selectedDurationText = $derived(
  formatStoreDuration(selectedOffer?.duration, locale),
);
const selectedCreditText = $derived(
  formatStoreCreditAmount(selectedOffer?.creditValue, locale),
);
const selectedStockInfo = $derived(
  selectedOffer ? formatStoreStock(selectedOffer, locale) : undefined,
);
const visibleAttributes = $derived.by(() => {
  const merged = [
    ...(selectedOffer?.attributes ?? []),
    ...(app?.attributes ?? []),
  ];
  const seen = new Set<string>();
  return merged.filter((attr) => {
    if (attr.id === "category" || attr.id === "data-mode") return false;
    if (seen.has(attr.id)) return false;
    seen.add(attr.id);
    return true;
  });
});
const hasTermsOrDetails = $derived(
  Boolean(
    selectedOffer?.terms ||
      selectedOffer?.details ||
      selectedOffer?.fulfillment ||
      app?.details,
  ),
);

$effect(() => {
  void open;
  if (!open) {
    shareMenuOpen = false;
  }
  if (!app) {
    selectedGroupId = "all";
    selectedOfferId = undefined;
    quantity = 1;
    showOutOfStockSection = false;
    shareMenuOpen = false;
    return;
  }

  selectedGroupId = "all";
  showOutOfStockSection = false;
  const matchedPreferred =
    initialOfferId !== undefined
      ? orderedOffers.find(
          (offer) => offer.id === initialOfferId && offer.status === "active",
        )
      : undefined;
  if (
    matchedPreferred &&
    !isOfferInStock(matchedPreferred) &&
    hasMixedStockOffers
  ) {
    showOutOfStockSection = true;
  }
  const defaultOffer =
    matchedPreferred ??
    orderedOffers.find((offer) => isOfferOrderable(app, offer)) ??
    orderedOffers[0];
  selectedOfferId = defaultOffer?.id;
  quantity = defaultOffer ? getMinOrderQuantity(defaultOffer) : 1;
});

// Connected Geometric Portal Choreography (Origin Logo Flight + Architectural Aperture Reveal)
$effect(() => {
  if (!open || !app) {
    setMascotMood("idle");
    return;
  }

  setMascotMood("curious");
  let cancelled = false;

  void tick().then(() => {
    if (cancelled || prefersReducedMotion() || !panelEl) return;

    const easeOutExpo = "cubic-bezier(0.16, 1, 0.3, 1)";

    if (isMobileViewport) {
      dragOffsetY = 0;
      isDraggingDrawer = false;
      panelEl.animate(
        [
          { transform: "translate3d(0, 56px, 0)", opacity: 0.18 },
          { transform: "translate3d(0, 0, 0)", opacity: 1 },
        ],
        {
          duration: 320,
          easing: easeOutExpo,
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
      const dx = clamp((cardCx - panelCx) * 0.45, -260, 260);
      const dy = clamp((cardCy - panelCy) * 0.45, -210, 210);

      panelEl.animate(
        [
          {
            transform: `translate3d(${dx}px, ${dy}px, 0) scale(0.935)`,
            opacity: 0.28,
          },
          { transform: "translate3d(0, 0, 0) scale(1)", opacity: 1 },
        ],
        {
          duration: 340,
          easing: easeOutExpo,
        },
      );
    } else {
      panelEl.animate(
        [
          { transform: "translate3d(0, 16px, 0) scale(0.965)", opacity: 0 },
          { transform: "translate3d(0, 0, 0) scale(1)", opacity: 1 },
        ],
        {
          duration: 280,
          easing: easeOutExpo,
        },
      );
    }

    // Continuous Shared-Element Logo Flight from Catalog Coordinates into Product Portal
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
          0.45,
          Math.min(1.08, originSnapshot.logoRect.width / targetRect.width),
        );
        activeLogoEl.animate(
          [
            {
              transform: `translate3d(${ldx}px, ${ldy}px, 0) scale(${lscale})`,
            },
            { transform: "translate3d(0, 0, 0) scale(1)" },
          ],
          {
            duration: 440,
            easing: easeOutExpo,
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
  if (offerId === selectedOfferId && nextQuantity === undefined) return;
  selectedOfferId = offerId;
  const offer = orderedOffers.find((entry) => entry.id === offerId);
  if (!offer) return;
  const target = nextQuantity ?? getMinOrderQuantity(offer);
  quantity = clampOrderQuantity(offer, target);
  if (nextQuantity && nextQuantity > 1) {
    setMascotMood("wink");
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

function updateInkOrigin(event: PointerEvent): void {
  const target = event.currentTarget;
  if (!(target instanceof HTMLElement)) return;
  const bounds = target.getBoundingClientRect();
  target.style.setProperty("--ink-x", `${event.clientX - bounds.left}px`);
  target.style.setProperty("--ink-y", `${event.clientY - bounds.top}px`);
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

function originLabelClasses(): string {
  if (appDataOrigin === "confirmed") {
    return "text-primary";
  }
  if (appDataOrigin === "reference") {
    return "text-foreground";
  }
  return "text-foreground/58";
}
function handleDrawerTouchStart(event: TouchEvent): void {
  if (!isMobileViewport || event.touches.length !== 1) return;
  const target = event.target as HTMLElement | null;
  if (target?.closest("button, a, input, select, textarea")) return;
  dragStartY = event.touches[0].clientY;
  dragStartTime = performance.now();
  isDraggingDrawer = true;
}

function handleDrawerTouchMove(event: TouchEvent): void {
  if (!isDraggingDrawer || !isMobileViewport || event.touches.length !== 1)
    return;
  const deltaY = event.touches[0].clientY - dragStartY;
  if (deltaY > 0) {
    event.preventDefault();
    dragOffsetY = deltaY;
  } else {
    dragOffsetY = 0;
  }
}

function handleDrawerTouchEnd(): void {
  if (!isDraggingDrawer) return;
  isDraggingDrawer = false;
  const elapsed = Math.max(1, performance.now() - dragStartTime);
  const velocity = dragOffsetY / elapsed;
  if (dragOffsetY > 96 || (dragOffsetY > 28 && velocity > 0.45)) {
    dragOffsetY = 0;
    open = false;
  } else {
    dragOffsetY = 0;
  }
}
</script>

<Dialog bind:open>
	<DialogContent
		dir={getStoreDirection(locale)}
		showCloseButton={false}
		onEscapeKeydown={(event) => {
			if (shareMenuOpen) {
				event.preventDefault();
				shareMenuOpen = false;
			}
		}}
		onCloseAutoFocus={(event) => {
			event.preventDefault();
		}}
		class={isMobileViewport
			? "pointer-events-none fixed inset-0 z-[var(--z-index-modal)] flex w-auto max-w-none translate-x-0 translate-y-0 rtl:translate-x-0 flex-col items-center justify-end gap-0 rounded-none border-0 bg-transparent p-0 text-foreground shadow-none ring-0 outline-none"
			: "pointer-events-none fixed inset-0 z-[var(--z-index-modal)] flex w-auto max-w-none translate-x-0 translate-y-0 rtl:translate-x-0 items-center justify-center gap-0 rounded-none border-0 bg-transparent p-4 text-foreground shadow-none ring-0 outline-none sm:p-6"}
	>
			{#if app}
				<div
					bind:this={panelEl}
					data-api={isApiCreditApp ? "true" : "false"}
					style={isMobileViewport && (isDraggingDrawer || dragOffsetY > 0)
						? `transform: translate3d(0, ${dragOffsetY}px, 0); transition: ${isDraggingDrawer ? "none" : "transform 240ms cubic-bezier(0.16, 1, 0.3, 1)"};`
						: isMobileViewport
							? "transition: transform 240ms cubic-bezier(0.16, 1, 0.3, 1);"
							: undefined}
					class={isMobileViewport
						? "pointer-events-auto relative flex max-h-[94dvh] w-full flex-col overflow-hidden overscroll-contain rounded-t-xl border-t border-border bg-popover pb-[env(safe-area-inset-bottom)] text-foreground shadow-lg"
						: "pointer-events-auto relative grid h-[min(86dvh,42rem)] max-h-[86dvh] w-[min(92vw,58rem)] grid-cols-12 overflow-hidden rounded-xl border border-border bg-popover text-foreground shadow-lg"}
				>
					<!-- Desktop Close Button -->
					{#if !isMobileViewport}
						<DialogClose>
							{#snippet child({ props })}
								<Button
									{...props}
									variant="ghost"
									size="icon-sm"
									class="absolute end-4 top-4 z-30 bg-card text-foreground/65 hover:bg-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
									aria-label={m.store_close_details({}, { locale })}
								>
									<X class="size-4" />
								</Button>
							{/snippet}
						</DialogClose>
					{/if}

					<!-- MOBILE HEADER: Ultra-Compact Pinned Top Bar (maximizes scrollable offer viewport) -->
					{#if isMobileViewport}
						<header
							role="presentation"
							class="shrink-0 touch-none select-none border-b border-border/50 bg-card px-4 pb-2.5 pt-2 text-start"
							ontouchstart={handleDrawerTouchStart}
							ontouchmove={handleDrawerTouchMove}
							ontouchend={handleDrawerTouchEnd}
							ontouchcancel={handleDrawerTouchEnd}
						>
							<span
								class="mx-auto mb-2 block h-1 w-11 rounded-full bg-foreground/26"
								aria-hidden="true"
							></span>
							<div class="flex items-center justify-between gap-2.5">
								<div class="flex min-w-0 items-center gap-2.5">
									<div
										bind:this={mobileLogoEl}
										class="grid shrink-0 place-items-center"
									>
										<AppLogo {app} {locale} size={34} framed={false} decorative />
									</div>
									<div class="min-w-0">
										<div class="flex flex-wrap items-center gap-1.5">
											<DialogTitle class="text-[16.5px] font-bold leading-tight tracking-[-0.02em] text-foreground rtl:tracking-normal">
												<span dir="auto">{localized(app.name)}</span>
											</DialogTitle>
											{#if isApiCreditApp}
												<span class="shrink-0 font-mono text-[10.5px] font-semibold text-foreground/65">
													· {m.store_api_badge({}, { locale })}
												</span>
											{/if}
										</div>
										{#if category}
											<div class="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11.5px] text-foreground/65">
												<span class="inline-flex shrink-0 text-foreground">
													<AtlasGlyph categoryId={category.id} size={12} />
												</span>
												<span class="leading-snug">{localized(category.name)}</span>
											</div>
										{/if}
									</div>
								</div>
								<div class="flex shrink-0 items-center gap-1">
									<ProductShareMenu
										{app}
										offer={selectedCurrencyOffer ?? selectedOffer}
										{isPreviewMode}
										{locale}
										directNativeShare={true}
										bind:open={shareMenuOpen}
									/>
									<DialogClose>
										{#snippet child({ props })}
											<Button
												{...props}
												variant="outline"
												size="icon"
												class="size-9 shrink-0 bg-muted text-foreground/80 hover:bg-secondary hover:text-foreground active:scale-95"
												aria-label={m.store_close_details({}, { locale })}
											>
												<X class="size-4" />
											</Button>
										{/snippet}
									</DialogClose>
								</div>
							</div>
							<DialogDescription class="sr-only">
								{localized(app.description)}
							</DialogDescription>
						</header>
					{/if}

					<!-- DESKTOP START WING (5 cols): Product World Identity + Live Plan Dossier -->
					{#if !isMobileViewport}
						<aside class="col-span-5 flex min-h-0 flex-col border-e border-border/50 bg-card text-start">
							<div data-lenis-prevent class="scrollbar-none min-h-0 flex-1 overflow-y-auto overscroll-y-contain">
								<!-- Product Identity Stage (Executive Compact Proportion matching crisp 80%-zoom density) -->
								<div class="relative border-b border-border/50 px-5 pb-3.5 pt-4.5">
									<span
										class="pointer-events-none absolute start-4 top-4 size-2 border-s border-t border-foreground/28"
										aria-hidden="true"
									></span>
									<span
										class="pointer-events-none absolute end-4 top-4 size-2 border-e border-t border-foreground/28"
										aria-hidden="true"
									></span>

									<div class="flex items-start justify-between gap-3">
										<!-- Shared-Element Logo Landing Target (100% transparent, zero box) -->
										<div bind:this={desktopLogoEl} class="grid shrink-0 place-items-center">
											<AppLogo {app} {locale} size={54} framed={false} decorative />
										</div>

										<div class="flex flex-col items-end gap-0.5 pt-0.5 text-end">
											{#if isApiCreditApp}
												<span class="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-foreground/78">
													<AtlasGlyph categoryId={app.categoryId} size={13} />
													<span>{m.catalog_api_credits_tag({}, { locale })}</span>
												</span>
											{:else if category}
												<span class="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-foreground/78">
													<span class="inline-flex shrink-0 text-foreground">
														<AtlasGlyph categoryId={category.id} size={13} />
													</span>
													<span>{localized(category.name)}</span>
												</span>
											{/if}
											{#if !isPreviewMode && appDataOrigin !== "confirmed"}
												<span class={`text-[10.5px] font-medium ${originLabelClasses()}`}>
													{formatOriginBadge(appDataOrigin, locale)}
												</span>
											{/if}
										</div>
									</div>

									<div class="mt-3 space-y-1">
										<div class="flex items-center justify-between gap-2">
											<DialogTitle class="min-w-0 text-[1.35rem] font-bold leading-tight tracking-[-0.025em] text-foreground rtl:tracking-normal">
												<span dir="auto">{localized(app.name)}</span>
											</DialogTitle>
											<ProductShareMenu
												{app}
												offer={selectedCurrencyOffer ?? selectedOffer}
												{isPreviewMode}
												{locale}
												bind:open={shareMenuOpen}
												triggerClass="shrink-0"
											/>
										</div>
										<DialogDescription class="text-[12.5px] leading-[1.5] text-foreground/72">
											{localized(app.description)}
										</DialogDescription>
									</div>
								</div>

								<!-- Live Selected Plan Dossier (Smoothly morphs whenever active plan changes) -->
								{#if selectedOffer}
									{#key selectedOffer.id}
										<div
											class="px-5 py-3.5"
											in:fly={{
												y: reducedMotion ? 0 : 6,
												duration: reducedMotion ? 0 : 210,
												easing: cubicOut,
											}}
										>
											<!-- Active Plan Heading & Real Description -->
											<div class="flex items-start justify-between gap-2.5">
												<div class="min-w-0">
													<span class="text-[10.5px] font-medium text-foreground/55">
														{m.store_selected_plan_label({}, { locale })}
													</span>
													<h3 class="mt-0.5 text-[13.5px] font-semibold leading-snug text-foreground" dir={getStoreDirection(locale)}>
														{localized(selectedOffer.name)}
													</h3>
												</div>
												{#if selectedCreditText}
													<span dir="ltr" class="tabular-nums lining-nums shrink-0 font-mono text-[13.5px] font-bold text-foreground">
														{selectedCreditText}
													</span>
												{/if}
											</div>

											{#if selectedOffer.description}
												<p class="mt-1 text-[12px] leading-[1.5] text-foreground/70">
													{localized(selectedOffer.description)}
												</p>
											{/if}

											<!-- Structured Hairline Commercial Spec Ledger (Zero nested gray boxes) -->
											{#if selectedDurationText || selectedWarrantyText || selectedStockInfo || visibleAttributes.length > 0}
												<dl class="mt-3 grid grid-cols-2 border-t border-border/50">
													{#if selectedDurationText}
														<div class="border-b border-e border-border/50 py-2 pe-2.5">
															<dt class="text-[10.5px] font-medium text-foreground/55">
																{m.checkout_duration({}, { locale })}
															</dt>
															<dd class="mt-0.5 text-[12px] font-semibold text-foreground">
																{selectedDurationText}
															</dd>
														</div>
													{/if}

													{#if selectedWarrantyText}
														<div class="border-b border-border/50 py-2 ps-2.5">
															<dt class="text-[10.5px] font-medium text-foreground/55">
																{m.checkout_warranty({}, { locale })}
															</dt>
															<dd
																class={`mt-0.5 inline-flex items-center gap-1 text-[12px] font-semibold ${
																	selectedOffer.warranty?.kind === "full"
																		? "text-primary"
																		: "text-foreground"
																}`}
															>
																{#if selectedOffer.warranty?.kind !== "none"}
																	<BadgeCheck class="size-3.25 shrink-0" aria-hidden="true" />
																{/if}
																<span>{selectedWarrantyText}</span>
															</dd>
														</div>
													{/if}

													{#if selectedStockInfo}
														<div class="col-span-2 border-b border-border/50 py-2">
															<dt class="text-[10.5px] font-medium text-foreground/55">
																{m.store_status_label({}, { locale })}
															</dt>
															<dd
																class={`tabular-nums lining-nums mt-0.5 inline-flex items-center gap-1.5 text-[12px] font-semibold ${
																	selectedStockInfo.state === "out-of-stock"
																		? "text-primary"
																		: selectedStockInfo.state === "low-stock"
																			? "text-primary"
																			: "text-foreground"
																}`}
															>
																{#if selectedStockInfo.state === "low-stock" || selectedStockInfo.state === "out-of-stock"}
																	<CircleAlert class="size-3.25 shrink-0" aria-hidden="true" />
																{:else}
																	<Package class="size-3.25 shrink-0 opacity-70" aria-hidden="true" />
																{/if}
																<span>{selectedStockInfo.label}</span>
															</dd>
														</div>
													{/if}

													{#each visibleAttributes as attr (attr.id)}
														<div class="col-span-2 border-b border-border/50 py-2">
															<dt class="text-[10.5px] font-medium text-foreground/55">
																{localized(attr.label)}
															</dt>
															<dd class="mt-0.5 text-[12px] font-medium text-foreground" dir="auto">
																{localized(attr.value)}
															</dd>
														</div>
													{/each}
												</dl>
											{/if}

											<!-- Live Selected Plan Features Checklist -->
											{#if selectedOffer.features?.length}
												<ul class="mt-3 space-y-1.5">
													{#each selectedOffer.features as feature}
														<li class="flex items-start gap-2 text-[12px] leading-[1.45] text-foreground/86">
															<span class="mt-0.5 inline-flex shrink-0 text-foreground">
																<Check class="size-3.25 stroke-[2.4]" aria-hidden="true" />
															</span>
															<span>{localized(feature)}</span>
														</li>
													{/each}
												</ul>
											{/if}

											<!-- Collapsible "How to Use & Activate" Guide (monochrome Mulverse full-width row) -->
											{#if hasTermsOrDetails}
												<div class="mt-3 pt-1">
													<Accordion type="single" value="" class="w-full">
														<AccordionItem value="details" class="border-b-0">
															<AccordionTrigger class="w-full rounded-xl border border-border bg-transparent px-3.5 py-2.5 text-[12px] font-semibold text-foreground transition-colors hover:border-foreground/30 hover:bg-muted hover:text-foreground hover:no-underline focus-visible:ring-inset">
																<span>
																	{m.checkout_how_to_activate({}, { locale })}
																</span>
															</AccordionTrigger>
															<AccordionContent class="space-y-2.5 px-1 pb-2 pt-2.5 text-[12px] leading-[1.55] text-foreground/74">
																{#if selectedOffer.details}
																	<MarkdownContent content={selectedOffer.details} {locale} hideFirstHeading />
																{:else if selectedOffer.fulfillment}
																	<ul class="space-y-1.5 text-foreground/82">
																		{#if selectedOffer.fulfillment.activation}
																			<li>{localized(selectedOffer.fulfillment.activation)}</li>
																		{/if}
																		{#if selectedOffer.fulfillment.delivery}
																			<li>{localized(selectedOffer.fulfillment.delivery)}</li>
																		{/if}
																		{#if isSelectedConfirmed && selectedOffer.fulfillment.compensation}
																			<li>{localized(selectedOffer.fulfillment.compensation)}</li>
																		{/if}
																	</ul>
																{/if}
																{#if selectedOffer.terms}
																	<MarkdownContent content={selectedOffer.terms} {locale} hideFirstHeading />
																{/if}
																{#if app.details}
																	<div class={selectedOffer.terms || selectedOffer.details ? "border-t border-border/50 pt-3" : ""}>
																		<MarkdownContent content={app.details} {locale} hideFirstHeading />
																	</div>
																{/if}
															</AccordionContent>
														</AccordionItem>
													</Accordion>
												</div>
											{/if}
										</div>
									{/key}
								{/if}

								<!-- Keep the offer's commercial status visible without duplicating policy links. -->
								<div class="mx-5 mb-4 text-[11px] leading-[1.5] text-foreground/58">
									<p>{originNoticeText()}</p>
								</div>
							</div>
						</aside>
					{/if}

					<!-- END WING (DESKTOP 7 cols) / MAIN BODY (MOBILE): Adaptive Plan Selector + Commercial Command Dock -->
					<div class={isMobileViewport ? "flex min-h-0 flex-1 flex-col" : "col-span-7 flex min-h-0 flex-col bg-popover"}>
						{#snippet mobileHeaderMeta(isApi: boolean)}
							<p class="text-[12.5px] leading-[1.6] text-foreground/72">
								{localized(app.description)}
							</p>
							<div class="flex flex-wrap items-center justify-between gap-2">
								<h2 id="store-offers-heading" class="text-[14.5px] font-semibold text-foreground">
									{isApi
										? m.store_credit_tiers_heading({}, { locale })
										: m.store_offers_heading({}, { locale })}
								</h2>
								{#if !isPreviewMode && appDataOrigin !== "confirmed"}
									<span class={`text-[11.5px] font-medium ${originLabelClasses()}`}>
										{formatOriginBadge(appDataOrigin, locale)}
									</span>
								{/if}
							</div>
						{/snippet}

						{#snippet mobileInlineSelectedDetails()}
							{#if isMobileViewport && selectedOffer && (visibleAttributes.length > 0 || selectedOffer.features?.length || hasTermsOrDetails)}
								{#key selectedOffer.id}
									<div
										data-mobile-inline-plan-details={selectedOffer.id}
										class="border-b border-border/50 bg-card/45 px-4 py-2.5"
									>
										<Accordion type="single" value="" class="w-full">
											<AccordionItem value="mobile-inline-details" class="border-b-0">
												<AccordionTrigger class="w-full rounded-xl border border-border bg-popover px-3.5 py-2.5 text-[12.5px] font-semibold text-foreground transition-colors hover:border-foreground/30 hover:bg-muted hover:text-foreground hover:no-underline">
													<span>
														{m.store_full_specs_how_to_activate({}, { locale })}
													</span>
												</AccordionTrigger>
												<AccordionContent class="space-y-2.5 px-1 pb-1.5 pt-3 text-[12.5px] leading-[1.6] text-foreground/78">
													{#each visibleAttributes as attr (attr.id)}
														<div>
															<span class="text-[11.5px] font-medium text-foreground/55">{localized(attr.label)}:</span>
															<span class="ms-1 font-semibold text-foreground" dir="auto">{localized(attr.value)}</span>
														</div>
													{/each}
													{#if selectedOffer.features?.length}
														<ul class="space-y-1.5">
															{#each selectedOffer.features as feature}
																<li class="flex items-start gap-1.5">
																	<Check class="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
																	<span dir="auto">{localized(feature)}</span>
																</li>
															{/each}
														</ul>
													{/if}
													{#if selectedOffer.details}
														<MarkdownContent content={selectedOffer.details} {locale} hideFirstHeading />
													{:else if selectedOffer.fulfillment}
														<ul class="space-y-1">
															{#if selectedOffer.fulfillment.activation}
																<li>{localized(selectedOffer.fulfillment.activation)}</li>
															{/if}
															{#if selectedOffer.fulfillment.delivery}
																<li>{localized(selectedOffer.fulfillment.delivery)}</li>
															{/if}
														</ul>
													{/if}
													{#if selectedOffer.terms}
														<MarkdownContent content={selectedOffer.terms} {locale} hideFirstHeading />
													{/if}
													{#if app?.details}
														<MarkdownContent content={app.details} {locale} hideFirstHeading />
													{/if}
												</AccordionContent>
											</AccordionItem>
										</Accordion>
									</div>
								{/key}
							{/if}
						{/snippet}

						{#snippet mobileFooterNotice()}
							{#if isMobileViewport && selectedOffer}
								<div class="px-5 py-3 text-[11px] leading-[1.5] text-foreground/60">
									<p>{originNoticeText()}</p>
								</div>
							{/if}
						{/snippet}

						<OfferSelectorPanel
							{app}
							{selectedOfferId}
							bind:selectedGroupId
							bind:showOutOfStockSection
							activeQuantity={quantity}
							{isPreviewMode}
							{locale}
							{reducedMotion}
							active={open}
							showStickyHeader={!isMobileViewport}
							headerClearanceEnd={!isMobileViewport}
							autoSelectOnGroupChange={true}
							showSelectedApiStrip={true}
							onSelectOffer={selectOffer}
							mobileHeaderMeta={isMobileViewport ? mobileHeaderMeta : undefined}
							mobileInlineDetails={isMobileViewport ? mobileInlineSelectedDetails : undefined}
							mobileFooterNotice={isMobileViewport ? mobileFooterNotice : undefined}
						/>

						<!-- PINNED COMMERCIAL COMMAND DOCK (Desktop End Wing Footer & Mobile Sticky Footer) -->
						<footer class="shrink-0 space-y-3 bg-popover px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3.5 sm:space-y-2.5 sm:px-5 sm:py-3.5">
							{#if selectedOffer}
								<div class="flex flex-wrap items-center justify-between gap-3">
									<!-- Quantity Stepper + Quick API Presets -->
									<div class="flex items-center gap-2.5">
										<div class="inline-flex items-center rounded-full bg-muted p-1">
											<Button
												variant="ghost"
												size="icon"
												disabled={!isSelectedInStock || quantity <= minQty}
												onclick={() => adjustQuantity(-1)}
												aria-label={m.store_quantity_decrease({}, { locale })}
												class="cursor-pointer text-foreground hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-35"
											>
												<Minus class="size-3.5" />
											</Button>
											<span class="tabular-nums lining-nums min-w-[2.4rem] text-center text-[13.5px] font-semibold text-foreground">
												{calculation?.quantity ?? quantity}
											</span>
											<Button
												variant="ghost"
												size="icon"
												disabled={!isSelectedInStock || (maxQty !== undefined && quantity >= maxQty)}
												onclick={() => adjustQuantity(1)}
												aria-label={m.store_quantity_increase({}, { locale })}
												class="cursor-pointer text-foreground hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-35"
											>
												<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" class="size-3.5" aria-hidden="true">
													<path d="M8 3.25v9.5M3.25 8h9.5" />
												</svg>
											</Button>
										</div>

										{#if isApiCreditApp && (maxQty === undefined || maxQty >= 10)}
											<div class="flex items-center gap-1.5">
												{#each [1, 5, 10] as preset (preset)}
													<Button
														variant="outline"
														size="xs"
														disabled={!isSelectedInStock}
														onclick={() => setPresetQuantity(preset)}
														class={`tabular-nums lining-nums cursor-pointer border px-2.5 py-1 text-[11.5px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
															(calculation?.quantity ?? quantity) === preset
																? "border-foreground bg-transparent text-foreground"
																: "border-border/50 bg-transparent text-foreground/58 hover:border-border hover:text-foreground"
														}`}
													>
														×{preset}
													</Button>
												{/each}
											</div>
										{/if}
									</div>

									<!-- Live Calculated Total or Transparent Pending Status -->
									<div class="tabular-nums lining-nums flex shrink-0 flex-col items-end text-end">
										{#if calculation && canOrderSelected}
											{@const selectedSavings = selectedCurrencyOffer ? getCompareAtSavingsPercent(selectedCurrencyOffer) : 0}
											{@const selectedCompareTotal =
												selectedCurrencyOffer?.compareAtPrice && selectedSavings > 0
													? formatMoney(
															selectedCurrencyOffer.compareAtPrice.amount * calculation.quantity,
															selectedCurrencyOffer.compareAtPrice.currency,
														)
													: undefined}
											<div class="flex items-center justify-end gap-1.5">
												<span class="whitespace-nowrap text-[11.5px] font-medium text-foreground/58">
													{m.store_total_label({}, { locale })}
												</span>
												{#if selectedSavings > 0}
													<Badge
														variant="success"
														dir="ltr"
														class="px-1.5 py-[0.1875rem] font-mono text-[10px] tabular-nums lining-nums"
													>
														-{selectedSavings}%
													</Badge>
												{/if}
											</div>
											<div class="flex items-baseline justify-end gap-2">
												{#if calculation.discountAmount > 0}
													<span class="whitespace-nowrap text-[12px] font-semibold text-primary">
														<bdi>{formatStoreSavedBadge(
															formatMoney(calculation.discountAmount, calculation.currency),
															locale,
														)}</bdi>
													</span>
												{:else if calculation.bonusUnits > 0}
													<span class="whitespace-nowrap text-[12px] font-semibold text-foreground">
														<bdi>{m.store_bonus_units_applied({ count: calculation.bonusUnits }, { locale })}</bdi>
													</span>
												{:else if selectedCompareTotal}
													<span dir="ltr" class="whitespace-nowrap text-[12px] text-foreground/45 line-through">
														<bdi>{selectedCompareTotal}</bdi>
													</span>
												{/if}
												<span dir="ltr" class="text-[1.35rem] font-bold leading-none tracking-[-0.025em] text-foreground sm:text-[1.25rem]">
													<bdi>{formatMoney(calculation.total, calculation.currency)}</bdi>
												</span>
											</div>
										{:else if !isSelectedInStock}
											<Badge
												variant="outline"
												class="border-primary/25 bg-primary/[0.08] px-[0.4375rem] py-[0.1875rem] text-[11.5px] font-medium leading-[1.15] text-primary dark:border-primary/35 dark:bg-primary/15"
											>
												{m.store_stock_out({}, { locale })}
											</Badge>
										{:else}
											<span class="text-[12.5px] font-medium text-foreground/62">
												{m.store_price_pending({}, { locale })}
											</span>
										{/if}
									</div>
								</div>
							{/if}

							<Button
								onpointerenter={!isPrimaryActionDisabled ? updateInkOrigin : undefined}
								class={`group h-12 w-full text-[14.5px] font-semibold shadow-none sm:h-10.5 sm:text-[13.5px] ${
									!isPrimaryActionDisabled
										? "mulverse-ink-pill cursor-pointer"
										: "cursor-not-allowed opacity-50"
								}`}
								disabled={isPrimaryActionDisabled}
								aria-disabled={isPrimaryActionDisabled}
								onclick={() => {
									if (selectedOffer && !isPrimaryActionDisabled) {
										pulseMascot(360);
										onRequestOffer(app, selectedOffer.id, calculation?.quantity ?? quantity);
									}
								}}
							>
								<span class="inline-flex items-center justify-center gap-2">
									<span>
										{selectedOffer
											? isSelectedInStock && canOrderSelected
												? m.store_request_offer({}, { locale })
												: !isSelectedInStock
													? m.store_stock_out({}, { locale })
													: m.store_offer_unavailable({}, { locale })
											: m.store_offer_unavailable({}, { locale })}
									</span>
									{#if !isPrimaryActionDisabled}
										<ArrowRight
											class="size-4 transition-transform duration-220 group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
											aria-hidden="true"
										/>
									{/if}
								</span>
							</Button>
						</footer>
					</div>
				</div>
			{/if}
	</DialogContent>
</Dialog>
