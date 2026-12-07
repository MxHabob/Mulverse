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
import { Dialog as DialogPrimitive } from "@mulverse/ui/primitives";
import { onMount, tick } from "svelte";
import { cubicOut } from "svelte/easing";
import { fly } from "svelte/transition";
import {
  formatOriginBadge,
  formatStoreCreditAmount,
  formatStoreDuration,
  formatStoreOfferBadge,
  formatStorePrice,
  formatStoreSavedBadge,
  formatStoreStock,
  formatStoreWarranty,
  resolveAppDataOrigin,
  resolveOfferDataOrigin,
} from "#lib/catalog-format.js";
import { sortOffersByLowestPrice } from "#lib/catalog-helpers.js";
import AppLogo from "#lib/components/app-logo.svelte";
import MarkdownContent from "#lib/components/markdown-content.svelte";
import {
  type CurrencyPriceMatrix,
  getStoreCurrency,
  type StoreDisplayFxRates,
  withOfferDisplayCurrency,
} from "#lib/currency.svelte.js";
import AtlasGlyph from "#lib/features/catalog/atlas-glyph.svelte";
import OfferCard from "#lib/features/catalog/offer-card.svelte";
import { getStoreDirection, type StoreLocale } from "#lib/i18n.js";
import { pulseMascot, setMascotMood } from "#lib/mascot.svelte.js";
import { m } from "#lib/paraglide/messages.js";

export type ModalOriginSnapshot = {
  cardRect: { left: number; top: number; width: number; height: number };
  logoRect: { left: number; top: number; width: number; height: number } | null;
};

type Props = {
  app: App | undefined;
  categories?: readonly Category[];
  isPreviewMode?: boolean;
  locale: StoreLocale;
  open?: boolean;
  originSnapshot?: ModalOriginSnapshot | null;
  onRequestOffer: (app: App, subscriptionId: string, quantity: number) => void;
};

let {
  app,
  categories = [],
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

let panelEl = $state<HTMLDivElement | null>(null);
let desktopLogoEl = $state<HTMLDivElement | null>(null);
let mobileLogoEl = $state<HTMLDivElement | null>(null);
let dragOffsetY = $state(0);
let isDraggingDrawer = $state(false);
let dragStartY = 0;
let dragStartTime = 0;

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
const orderedOffers = $derived(
  sortOffersByLowestPrice(app?.subscriptions ?? []),
);
const isApiCreditApp = $derived(
  orderedOffers.length > 0 &&
    orderedOffers.every((offer) => offer.creditValue !== undefined),
);
const appDataOrigin = $derived(app ? resolveAppDataOrigin(app) : "sample");
const offerGroups = $derived(
  (app?.offerGroups ?? []).toSorted((left, right) => left.order - right.order),
);
const hasMultipleGroups = $derived(offerGroups.length > 1);
const visibleOffers = $derived(
  selectedGroupId === "all" || !hasMultipleGroups
    ? orderedOffers
    : orderedOffers.filter((offer) => offer.groupId === selectedGroupId),
);
const useComparisonColumns = $derived(
  !isApiCreditApp &&
    !hasMultipleGroups &&
    visibleOffers.length >= 2 &&
    visibleOffers.length <= 3 &&
    !visibleOffers.some((offer) => (offer.bulkDiscounts?.length ?? 0) > 0),
);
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
const activeGroupMeta = $derived(
  selectedGroupId !== "all"
    ? offerGroups.find((group) => group.id === selectedGroupId)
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

function extractOfferApiMeta(offer: Subscription): {
  accountLabel: string;
  modelsSummary?: string;
} {
  const attr = offer.attributes?.find((a) => a.id === "account-type");
  let accountLabel = attr ? getText(attr.value, locale).trim() : "";
  let modelsSummary: string | undefined;

  for (const feature of offer.features ?? []) {
    const text = getText(feature, locale).trim();
    if (!modelsSummary) {
      const mMatch = text.match(/^(?:النماذج المدعومة|Supported models)\s*:\s*(.+)$/i);
      if (mMatch?.[1]) modelsSummary = mMatch[1].trim();
    }
    if (!accountLabel) {
      const aMatch = text.match(/^(?:طريقة التفعيل|نوع الحساب|Activation method|Account type)\s*:\s*(.+)$/i);
      if (aMatch?.[1]) accountLabel = aMatch[1].trim();
    }
  }

  if (!accountLabel) {
    accountLabel =
      locale === "ar"
        ? "مفتاح رصيد API (ليس اشتراك)"
        : "API Credit Key (Not sub)";
  }
  return { accountLabel, modelsSummary };
}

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
  tabIndicatorStyle = `transform:translate3d(${left}px,0,0);width:${btnRect.width}px;`;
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
    return "text-[var(--store-verified)]";
  }
  if (appDataOrigin === "reference") {
    return "text-[var(--portal-ink)]";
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

<DialogPrimitive.Root bind:open>
	<DialogPrimitive.Portal>
		<!-- Crisp balanced dimming scrim -->
		<DialogPrimitive.Overlay
			data-slot="store-dialog-overlay"
			class="store-modal-scrim fixed inset-0 z-[var(--z-index-modal)] transition-opacity duration-220 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0"
		/>

		<DialogPrimitive.Content
			data-slot="store-dialog-content"
			dir={getStoreDirection(locale)}
			onCloseAutoFocus={(event) => {
				event.preventDefault();
			}}
			class={isMobileViewport
				? "portal-root fixed inset-x-0 bottom-0 z-[var(--z-index-modal)] flex max-h-[94dvh] w-full flex-col outline-none"
				: "portal-root fixed inset-0 z-[var(--z-index-modal)] flex items-center justify-center p-4 outline-none pointer-events-none sm:p-6"}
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
						? "portal-shell pointer-events-auto relative flex max-h-[94dvh] w-full flex-col overflow-hidden overscroll-contain rounded-t-[1.75rem] border-t border-[var(--store-hairline-strong)] bg-[var(--store-surface-modal)] pb-[env(safe-area-inset-bottom)] text-foreground shadow-[0_-24px_64px_-20px_oklch(0_0_0/0.6)]"
						: "portal-shell pointer-events-auto relative grid h-[min(86dvh,42rem)] max-h-[86dvh] w-[min(92vw,58rem)] grid-cols-12 overflow-hidden rounded-[1.5rem] border border-[var(--store-hairline-strong)] bg-[var(--store-surface-modal)] text-foreground shadow-[0_32px_84px_-24px_oklch(0_0_0/0.55)]"}
				>
					<!-- Desktop Close Button -->
					{#if !isMobileViewport}
						<DialogPrimitive.Close
							class="absolute end-4 top-4 z-30 grid size-8 cursor-pointer place-items-center rounded-full bg-[var(--store-surface-elevated)] text-foreground/65 transition-colors hover:bg-[var(--store-surface-hover)] hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
							aria-label={m.store_close_details({}, { locale })}
						>
							<X class="size-4" />
						</DialogPrimitive.Close>
					{/if}

					<!-- MOBILE HEADER: Ultra-Compact Pinned Top Bar (maximizes scrollable offer viewport) -->
					{#if isMobileViewport}
						<header
							class="portal-identity-surface shrink-0 touch-none select-none border-b border-[var(--store-hairline)] px-4 pb-2.5 pt-2 text-start"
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
										<div class="flex items-center gap-1.5">
											<DialogPrimitive.Title class="truncate text-[16.5px] font-bold leading-tight tracking-[-0.02em] text-foreground rtl:tracking-normal">
												<span dir="auto">{localized(app.name)}</span>
											</DialogPrimitive.Title>
											{#if isApiCreditApp}
												<span class="shrink-0 font-mono text-[10.5px] font-semibold text-foreground/65">
													· {m.store_api_badge({}, { locale })}
												</span>
											{/if}
										</div>
										{#if category}
											<div class="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-foreground/65">
												<span class="portal-ink-text inline-flex shrink-0">
													<AtlasGlyph categoryId={category.id} size={12} />
												</span>
												<span class="truncate">{localized(category.name)}</span>
											</div>
										{/if}
									</div>
								</div>
								<DialogPrimitive.Close
									class="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border border-[var(--store-hairline-strong)] bg-[var(--store-surface-subtle)] text-foreground/80 transition-all hover:bg-[var(--store-surface-hover)] hover:text-foreground active:scale-95"
									aria-label={m.store_close_details({}, { locale })}
								>
									<X class="size-4" />
								</DialogPrimitive.Close>
							</div>
							<DialogPrimitive.Description class="sr-only">
								{localized(app.description)}
							</DialogPrimitive.Description>
						</header>
					{/if}

					<!-- DESKTOP START WING (5 cols): Product World Identity + Live Plan Dossier -->
					{#if !isMobileViewport}
						<aside class="portal-identity-surface col-span-5 flex min-h-0 flex-col border-e border-[var(--store-hairline)] text-start">
							<div data-lenis-prevent class="scrollbar-none min-h-0 flex-1 overflow-y-auto overscroll-y-contain">
								<!-- Product Identity Stage (Executive Compact Proportion matching crisp 80%-zoom density) -->
								<div class="relative border-b border-[var(--store-hairline)] px-5 pb-3.5 pt-4.5">
									<span
										class="portal-reg-mark pointer-events-none absolute start-4 top-4 size-2 border-s border-t"
										aria-hidden="true"
									></span>
									<span
										class="portal-reg-mark pointer-events-none absolute end-4 top-4 size-2 border-e border-t"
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
													<span class="portal-ink-text inline-flex shrink-0">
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
										<DialogPrimitive.Title class="text-[1.35rem] font-bold leading-tight tracking-[-0.025em] text-foreground rtl:tracking-normal">
											<span dir="auto">{localized(app.name)}</span>
										</DialogPrimitive.Title>
										<DialogPrimitive.Description class="text-[12.5px] leading-[1.5] text-foreground/72">
											{localized(app.description)}
										</DialogPrimitive.Description>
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
													<h3 class="mt-0.5 text-[13.5px] font-semibold leading-snug text-foreground" dir={locale === "ar" ? "rtl" : "ltr"}>
														{localized(selectedOffer.name)}
													</h3>
												</div>
												{#if selectedCreditText}
													<span dir="ltr" class="store-nums shrink-0 font-mono text-[13.5px] font-bold text-foreground">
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
												<dl class="mt-3 grid grid-cols-2 border-t border-[var(--store-hairline)]">
													{#if selectedDurationText}
														<div class="border-b border-e border-[var(--store-hairline)] py-2 pe-2.5">
															<dt class="text-[10.5px] font-medium text-foreground/55">
																{m.checkout_duration({}, { locale })}
															</dt>
															<dd class="mt-0.5 text-[12px] font-semibold text-foreground">
																{selectedDurationText}
															</dd>
														</div>
													{/if}

													{#if selectedWarrantyText}
														<div class="border-b border-[var(--store-hairline)] py-2 ps-2.5">
															<dt class="text-[10.5px] font-medium text-foreground/55">
																{m.checkout_warranty({}, { locale })}
															</dt>
															<dd
																class={`mt-0.5 inline-flex items-center gap-1 text-[12px] font-semibold ${
																	selectedOffer.warranty?.kind === "full"
																		? "text-[var(--store-verified)]"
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
														<div class="col-span-2 border-b border-[var(--store-hairline)] py-2">
															<dt class="text-[10.5px] font-medium text-foreground/55">
																{m.store_status_label({}, { locale })}
															</dt>
															<dd
																class={`store-nums mt-0.5 inline-flex items-center gap-1.5 text-[12px] font-semibold ${
																	selectedStockInfo.state === "out-of-stock"
																		? "text-destructive"
																		: selectedStockInfo.state === "low-stock"
																			? "text-amber-700 dark:text-amber-300"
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
														<div class="col-span-2 border-b border-[var(--store-hairline)] py-2">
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
															<span class="portal-ink-text mt-0.5 inline-flex shrink-0">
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
															<AccordionTrigger class="w-full rounded-xl border border-[var(--store-hairline-strong)] bg-transparent px-3.5 py-2.5 text-[12px] font-semibold text-foreground transition-colors hover:border-foreground/30 hover:bg-[var(--store-surface-subtle)] hover:text-foreground hover:no-underline focus-visible:ring-inset">
																<span>
																	{locale === "ar"
																		? "طريقة الاستخدام والتفعيل"
																		: "How to Use & Activate"}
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
																	<div class={selectedOffer.terms || selectedOffer.details ? "border-t border-[var(--store-hairline)] pt-3" : ""}>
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

								<!-- Quiet Transparent Origin Notice & Ordering/Warranty Links (always visible) -->
								<div class="mx-5 mb-4 space-y-1.5 border-t border-[var(--store-hairline)] pt-3 text-[11px] leading-[1.5] text-foreground/58">
									<div class="flex items-start gap-1.5">
										<Info class="mt-0.5 size-3.25 shrink-0 text-foreground/48" aria-hidden="true" />
										<p>{originNoticeText()}</p>
									</div>
									<div class="flex flex-wrap items-center gap-x-3 gap-y-1 ps-5 text-[11px] font-bold text-foreground/82">
										<a href="/how-to-order" class="underline decoration-foreground/35 underline-offset-4 transition-colors hover:text-foreground">
											{m.store_policy_how_to_order({}, { locale })}
										</a>
										<a href="/warranty" class="underline decoration-foreground/35 underline-offset-4 transition-colors hover:text-foreground">
											{m.store_policy_warranty({}, { locale })}
										</a>
									</div>
								</div>
							</div>
						</aside>
					{/if}

					<!-- END WING (DESKTOP 7 cols) / MAIN BODY (MOBILE): Adaptive Plan Selector + Commercial Command Dock -->
					<div class={isMobileViewport ? "flex min-h-0 flex-1 flex-col" : "col-span-7 flex min-h-0 flex-col bg-[var(--store-surface-modal)]"}>
						<!-- Desktop Sticky Selector Header + Tabs (Compact executive spacing matching 80%-zoom balance) -->
						{#if !isMobileViewport}
						<div class="shrink-0 border-b border-[var(--store-hairline)] px-5 pb-2.5 pt-4">
							<div class="flex items-center justify-between gap-3 pe-10">
								<div>
									<h2 id="store-offers-heading" class="text-[15px] font-semibold tracking-[-0.015em] text-foreground rtl:tracking-normal">
										{isApiCreditApp
											? m.store_credit_tiers_heading({}, { locale })
											: m.store_offers_heading({}, { locale })}
									</h2>
									{#if activeGroupMeta?.description}
										<p class="mt-0.5 text-[12px] leading-relaxed text-foreground/68">
											{localized(activeGroupMeta.description)}
										</p>
									{/if}
								</div>
							</div>

							<!-- Gliding Architectural Family Tabs (Zero pill clutter) -->
							{#if hasMultipleGroups}
								<div
									class="scrollbar-none -mx-1 mt-2.5 overflow-x-auto px-1"
									role="tablist"
									aria-label={m.store_offers_heading({}, { locale })}
								>
									<div
										bind:this={tabsWrapperEl}
										class="relative flex w-max items-center gap-4 pb-1.5"
									>
										{#if tabIndicatorReady}
											<span
												class="portal-tab-beam pointer-events-none absolute bottom-0 left-0 z-0 h-[2px] transition-[transform,width] duration-260 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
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
											class={`relative z-[1] inline-flex shrink-0 cursor-pointer items-center py-0.5 text-[12.5px] transition-colors ${
												selectedGroupId === "all"
													? "font-semibold text-foreground"
													: "font-medium text-foreground/58 hover:text-foreground"
											}`}
										>
											<span>{m.store_all_groups({}, { locale })}</span>
										</button>

										{#each offerGroups as group (group.id)}
											{@const hasOffersInGroup = orderedOffers.some((offer) => offer.groupId === group.id)}
											{#if hasOffersInGroup}
												<button
													type="button"
													role="tab"
													data-group-id={group.id}
													aria-selected={selectedGroupId === group.id}
													onclick={() => selectGroup(group.id)}
													class={`relative z-[1] inline-flex shrink-0 cursor-pointer items-center py-0.5 text-[12.5px] transition-colors ${
														selectedGroupId === group.id
															? "font-semibold text-foreground"
															: "font-medium text-foreground/58 hover:text-foreground"
													}`}
												>
													<span>{localized(group.label)}</span>
												</button>
											{/if}
										{/each}
									</div>
								</div>
							{/if}
						</div>
						{/if}

						<!-- Scrollable Adaptive Configurator Region -->
						<div
							data-lenis-prevent
							class="scrollbar-none min-h-0 flex-1 overflow-y-auto overscroll-y-contain"
						>
							{#if isMobileViewport}
								<div class="space-y-3 border-b border-[var(--store-hairline)] px-4 pb-3 pt-3">
									<p class="text-[12.5px] leading-[1.6] text-foreground/72">
										{localized(app.description)}
									</p>
									<div class="flex flex-wrap items-center justify-between gap-2">
										<h2 id="store-offers-heading" class="text-[14.5px] font-semibold text-foreground">
											{isApiCreditApp
												? m.store_credit_tiers_heading({}, { locale })
												: m.store_offers_heading({}, { locale })}
										</h2>
										{#if !isPreviewMode && appDataOrigin !== "confirmed"}
											<span class={`text-[11.5px] font-medium ${originLabelClasses()}`}>
												{formatOriginBadge(appDataOrigin, locale)}
											</span>
										{/if}
									</div>
									{#if activeGroupMeta?.description}
										<p class="text-[12px] leading-relaxed text-foreground/66">
											{localized(activeGroupMeta.description)}
										</p>
									{/if}
									{#if hasMultipleGroups}
										<div
											class="scrollbar-none -mx-1 overflow-x-auto px-1"
											role="tablist"
											aria-label={m.store_offers_heading({}, { locale })}
										>
											<div
												bind:this={tabsWrapperEl}
												class="relative flex w-max items-center gap-4 pb-1.5"
											>
												{#if tabIndicatorReady}
													<span
														class="portal-tab-beam pointer-events-none absolute bottom-0 left-0 z-0 h-[2px] transition-[transform,width] duration-260 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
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
													class={`relative z-[1] inline-flex shrink-0 cursor-pointer items-center py-1 text-[13px] transition-colors ${
														selectedGroupId === "all"
															? "font-semibold text-foreground"
															: "font-medium text-foreground/58 hover:text-foreground"
													}`}
												>
													<span>{m.store_all_groups({}, { locale })}</span>
												</button>

												{#each offerGroups as group (group.id)}
													{@const hasOffersInGroup = orderedOffers.some((offer) => offer.groupId === group.id)}
													{#if hasOffersInGroup}
														<button
															type="button"
															role="tab"
															data-group-id={group.id}
															aria-selected={selectedGroupId === group.id}
															onclick={() => selectGroup(group.id)}
															class={`relative z-[1] inline-flex shrink-0 cursor-pointer items-center py-1 text-[13px] transition-colors ${
																selectedGroupId === group.id
																	? "font-semibold text-foreground"
																	: "font-medium text-foreground/58 hover:text-foreground"
															}`}
														>
															<span>{localized(group.label)}</span>
														</button>
													{/if}
												{/each}
											</div>
										</div>
									{/if}

								</div>
							{/if}

							{#snippet mobileInlineSelectedDetails()}
								{#if isMobileViewport && selectedOffer && (visibleAttributes.length > 0 || selectedOffer.features?.length || hasTermsOrDetails)}
									{#key selectedOffer.id}
										<div
											data-mobile-inline-plan-details={selectedOffer.id}
											class="border-b border-[var(--store-hairline)] bg-[var(--store-surface-elevated)]/45 px-4 py-2.5"
										>
											<Accordion type="single" value="" class="w-full">
												<AccordionItem value="mobile-inline-details" class="border-b-0">
													<AccordionTrigger class="w-full rounded-xl border border-[var(--store-hairline-strong)] bg-[var(--store-surface-modal)] px-3.5 py-2.5 text-[12.5px] font-semibold text-foreground transition-colors hover:border-foreground/30 hover:bg-[var(--store-surface-subtle)] hover:text-foreground hover:no-underline">
														<span>
															{locale === "ar"
																? "التفاصيل الكاملة وطريقة الاستخدام والتفعيل"
																: "Full specs & how to activate"}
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
																		<Check class="mt-0.5 size-3.5 shrink-0 text-[var(--store-verified)]" aria-hidden="true" />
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
							{#if isApiCreditApp}
								<!-- MODE A: API CREDITS ARCHITECTURAL SPECTRUM MATRIX -->
								<div class="px-5 py-5 sm:px-7 sm:py-6">
									<div
										role="radiogroup"
										aria-labelledby="store-offers-heading"
										class="overflow-hidden border-t border-s border-[var(--store-hairline)] grid grid-cols-2 sm:grid-cols-4"
									>
										{#each visibleOffers as offer (offer.id)}
											{@const isSelected = selectedOffer?.id === offer.id}
											{@const isConfirmedOffer = resolveOfferDataOrigin(offer) === "confirmed"}
											{@const showTilePrice = isConfirmedOffer || (isPreviewMode && resolveOfferDataOrigin(offer) === "sample")}
											{@const displayOffer = withOfferDisplayCurrency({
												appId: app.id,
												offer,
												targetCurrency: activeCurrency,
												matrix: currencyMatrix,
												fxRates,
											})}
											{@const creditText = formatStoreCreditAmount(offer.creditValue, locale)}
											{@const apiMeta = extractOfferApiMeta(offer)}
											{@const priceText = showTilePrice ? formatStorePrice(displayOffer.price, locale) : undefined}
											{@const compareAtText = isConfirmedOffer ? formatStorePrice(displayOffer.compareAtPrice, locale) : undefined}
											{@const tileSavings = isConfirmedOffer ? getCompareAtSavingsPercent(displayOffer) : 0}
											{@const stock = formatStoreStock(offer, locale)}
											{@const tileSupplier = offer.attributes?.find((a) => a.id === "supplier-code")}
											{@const tileSupplierCode = tileSupplier ? localized(tileSupplier.value) : undefined}
											<button
												type="button"
												role="radio"
												aria-checked={isSelected}
												data-selected={isSelected ? "true" : "false"}
												onclick={() => selectOffer(offer.id)}
												class="portal-api-tile group relative flex cursor-pointer flex-col items-start justify-between gap-2.5 border-b border-e border-[var(--store-hairline)] p-4 text-start outline-none transition-[background-color] duration-180 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring"
											>
												<span
													class="portal-tile-beam pointer-events-none absolute inset-x-0 top-0 h-[2.5px]"
													aria-hidden="true"
												></span>

												<div class="w-full space-y-1">
													<div class="flex w-full items-center justify-between gap-1.5">
														<span dir="ltr" class="store-nums font-mono text-[1.15rem] font-bold tracking-[-0.02em] text-foreground">
															{creditText}
														</span>
														<span
															class={`grid size-4.5 shrink-0 place-items-center rounded-full transition-all duration-180 ${
																isSelected
																	? "scale-100 bg-foreground text-background"
																	: "scale-75 opacity-0"
															}`}
															aria-hidden="true"
														>
															<Check class="size-2.5 stroke-[3]" />
														</span>
													</div>
													<div class="line-clamp-1 font-mono text-[10.5px] font-semibold text-foreground/65" dir="auto">
														{apiMeta.accountLabel}
													</div>
													{#if apiMeta.modelsSummary}
														<div class="line-clamp-1 text-[11px] font-medium text-foreground/58" dir="auto">
															{apiMeta.modelsSummary}
														</div>
													{/if}
												</div>

												<div class="w-full space-y-0.5 pt-1">
													<div dir="ltr" class="store-nums text-[14px] font-semibold text-foreground">
														<bdi>{priceText ?? m.store_price_pending({}, { locale })}</bdi>
													</div>
													{#if compareAtText && tileSavings > 0}
														<div class="store-nums flex items-center gap-1.5 whitespace-nowrap text-[11px]">
															<span dir="ltr" class="text-foreground/48 line-through">
																<bdi>{compareAtText}</bdi>
															</span>
															<span dir="ltr" class="font-semibold text-[var(--store-verified)]">
																-{tileSavings}%
															</span>
														</div>
													{/if}
													{#if stock}
														<div class="store-nums truncate text-[11.5px] text-foreground/60">
															{stock.label}
														</div>
													{/if}
													{#if tileSupplierCode}
														<div dir="ltr" class="truncate font-mono text-[10px] font-medium text-foreground/52">
															{tileSupplierCode}
														</div>
													{/if}
												</div>
											</button>
										{/each}
									</div>

									<!-- Live Selected API Credit Summary Strip (Key/Credit Type, Supported Models, Specs & Features) -->
									{#if selectedOffer}
										{@const selectedApiMeta = extractOfferApiMeta(selectedOffer)}
										{#key selectedOffer.id}
											<div
												class="mt-5 space-y-3 border-b border-[var(--store-hairline)] pb-5"
												in:fly={{
													y: reducedMotion ? 0 : 4,
													duration: reducedMotion ? 0 : 180,
													easing: cubicOut,
												}}
											>
												<div class="flex flex-wrap items-center gap-2">
													<span class="rounded-md bg-foreground/[0.07] px-2 py-0.5 font-mono text-[11.5px] font-semibold text-foreground">
														{selectedApiMeta.accountLabel} · {locale === "ar" ? "ليس اشتراك تطبيق عادي" : "Not a regular app subscription"}
													</span>
													{#if selectedDurationText}
														<span class="text-[12.5px] font-medium text-foreground/72">
															· {selectedDurationText}
														</span>
													{/if}
													{#if selectedWarrantyText}
														<span class="inline-flex items-center gap-1 text-[12.5px] font-medium text-[var(--store-verified)]">
															· <BadgeCheck class="size-3.5" aria-hidden="true" />
															<span>{selectedWarrantyText}</span>
														</span>
													{/if}
												</div>
												{#if selectedOffer.description}
													<p class="text-[13px] leading-[1.6] text-foreground/78">
														{localized(selectedOffer.description)}
													</p>
												{/if}
												{#if selectedOffer.features?.length}
													<ul class="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
														{#each selectedOffer.features as feature}
															<li class="flex items-start gap-2 text-[12.5px] leading-[1.5] text-foreground/84">
																<Check class="mt-0.5 size-3.5 shrink-0 text-[var(--store-verified)]" aria-hidden="true" />
																<span dir="auto">{localized(feature)}</span>
															</li>
														{/each}
													</ul>
												{/if}
											</div>
										{/key}
										{@render mobileInlineSelectedDetails()}
									{/if}
								</div>
							{:else if useComparisonColumns}
								<!-- MODE B: SIDE-BY-SIDE DURATION COMPARISON SPECIMEN STRIP (2-3 clean subscription tiers) -->
								<div class="px-5 py-5 sm:px-7 sm:py-6">
									<div
										role="radiogroup"
										aria-labelledby="store-offers-heading"
										class={`overflow-hidden border-t border-s border-[var(--store-hairline)] grid grid-cols-1 ${
											visibleOffers.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3"
										}`}
									>
										{#each visibleOffers as offer (offer.id)}
											{@const isSelected = selectedOffer?.id === offer.id}
											{@const isConfirmedOffer = resolveOfferDataOrigin(offer) === "confirmed"}
											{@const showColPrice = isConfirmedOffer || (isPreviewMode && resolveOfferDataOrigin(offer) === "sample")}
											{@const displayOffer = withOfferDisplayCurrency({
												appId: app.id,
												offer,
												targetCurrency: activeCurrency,
												matrix: currencyMatrix,
												fxRates,
											})}
											{@const formattedPrice = showColPrice ? formatStorePrice(displayOffer.price, locale) : undefined}
											{@const formattedCompareAt = isConfirmedOffer ? formatStorePrice(displayOffer.compareAtPrice, locale) : undefined}
											{@const formattedDuration = formatStoreDuration(offer.duration, locale)}
											{@const formattedWarranty = isConfirmedOffer ? formatStoreWarranty(offer.warranty, locale) : undefined}
											{@const savings = isConfirmedOffer ? getCompareAtSavingsPercent(displayOffer) : 0}
											{@const inStock = isOfferInStock(offer)}
											{@const isAvailable = app.status === "active" && offer.status === "active" && formattedPrice !== undefined && inStock}
											{@const colSupplier = offer.attributes?.find((a) => a.id === "supplier-code")}
											{@const colSupplierCode = colSupplier ? localized(colSupplier.value) : undefined}
											<button
												type="button"
												role="radio"
												aria-checked={isSelected}
												data-selected={isSelected ? "true" : "false"}
												onclick={() => selectOffer(offer.id)}
												class={`portal-compare-col group relative flex cursor-pointer flex-col justify-between gap-5 border-b border-e border-[var(--store-hairline)] p-5 text-start outline-none transition-[background-color] duration-200 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring ${
													!isAvailable ? "opacity-75" : ""
												}`}
											>
												<span
													class="portal-tile-beam pointer-events-none absolute inset-x-0 top-0 h-[2.5px]"
													aria-hidden="true"
												></span>

												<div class="space-y-3">
													<div class="flex items-start justify-between gap-2">
														<div>
															<div class="text-[16px] font-semibold tracking-[-0.015em] text-foreground rtl:tracking-normal" dir={locale === "ar" ? "rtl" : "ltr"}>
																<bdi dir={locale === "ar" ? "rtl" : "ltr"}>{localized(offer.name)}</bdi>
															</div>
															{#if formattedDuration}
																<div class="mt-0.5 text-[12.5px] font-medium text-foreground/62">
																	{formattedDuration}
																</div>
															{/if}
														</div>
														<span
															class={`mt-0.5 grid size-4.5 shrink-0 place-items-center rounded-full border transition-all duration-200 ${
																isSelected
																	? "border-[var(--portal-ink)] bg-[var(--portal-ink)] text-[var(--canvas)]"
																	: "border-[var(--store-hairline-strong)] bg-transparent group-hover:border-foreground/45"
															}`}
															aria-hidden="true"
														>
															{#if isSelected}
																<Check class="size-2.5 stroke-[3]" />
															{/if}
														</span>
													</div>

													{#if isAvailable && offer.badges?.length}
														<div class="flex flex-wrap gap-2">
															{#each offer.badges as badge (badge)}
																<span class="border border-[var(--store-hairline-strong)] bg-transparent px-2 py-0.5 text-[11px] font-medium text-foreground/78">
																	{formatStoreOfferBadge(badge, locale)}
																</span>
															{/each}
														</div>
													{/if}

													{#if offer.description}
														<p class="text-[13px] leading-[1.55] text-foreground/68">
															{localized(offer.description)}
														</p>
													{/if}
												</div>

												<div class="space-y-1.5 border-t border-[var(--store-hairline)] pt-4">
													{#if formattedPrice}
														<div class="store-nums flex flex-wrap items-baseline gap-2">
															<span dir="ltr" class="text-[1.4rem] font-bold tracking-[-0.025em] text-foreground">
																<bdi>{formattedPrice}</bdi>
															</span>
															{#if formattedCompareAt && savings > 0}
																<span dir="ltr" class="text-[12.5px] text-foreground/45 line-through">
																	<bdi>{formattedCompareAt}</bdi>
																</span>
																<span
																	dir="ltr"
																	class="rounded bg-emerald-500/12 px-1.5 py-0.5 font-mono text-[10.5px] font-semibold leading-none text-emerald-700 dark:text-emerald-300"
																>
																	-{savings}%
																</span>
															{/if}
														</div>
														{#if savings > 0}
															<div class="text-[12px] font-semibold text-[var(--store-verified)]">
																{m.store_save_up_to({ percent: savings }, { locale })}
															</div>
														{/if}
													{:else}
														<div class="text-[13px] font-medium text-foreground/60">
															{offer.status === "coming-soon"
																? m.store_price_pending({}, { locale })
																: m.store_unavailable({}, { locale })}
														</div>
													{/if}

													{#if formattedWarranty}
														<div class="flex items-center gap-1 pt-0.5 text-[12px] font-medium text-[var(--store-verified)]">
															<BadgeCheck class="size-3.5 shrink-0" aria-hidden="true" />
															<span>{formattedWarranty}</span>
														</div>
													{/if}
													{#if colSupplierCode}
														<div dir="ltr" class="pt-0.5 font-mono text-[10.5px] font-medium text-foreground/52">
															{colSupplierCode}
														</div>
													{/if}
												</div>
											</button>
											{#if isSelected}
												<div class="sm:hidden">
													{@render mobileInlineSelectedDetails()}
												</div>
											{/if}
										{/each}
									</div>
								</div>
							{:else if visibleOffers.length > 0}
								<!-- MODE C: MULTI-TIER / BULK ARCHITECTURAL PLAN LEDGER -->
								<div role="radiogroup" aria-labelledby="store-offers-heading">
									{#each visibleOffers as offer (offer.id)}
										<OfferCard
											appId={app.id}
											{offer}
											appStatus={app.status}
											{isPreviewMode}
											{locale}
											selected={selectedOffer?.id === offer.id}
											activeQuantity={selectedOffer?.id === offer.id ? quantity : 1}
											onSelect={() => selectOffer(offer.id)}
											onSelectBulkQuantity={(targetQty) => selectOffer(offer.id, targetQty)}
										/>
										{#if selectedOffer?.id === offer.id}
											{@render mobileInlineSelectedDetails()}
										{/if}
									{/each}
								</div>
							{:else}
								<div class="px-6 py-12 text-center">
									<p class="text-[15px] font-semibold text-foreground">
										{m.store_coming_soon({}, { locale })}
									</p>
									<p class="mt-1.5 text-[13.5px] leading-relaxed text-foreground/65">
										{m.store_no_offers_description({}, { locale })}
									</p>
								</div>
							{/if}

							<!-- MOBILE POLICY NOTICE FOOTER (Details moved to instant top card above plans so no long scrolling needed!) -->
							{#if isMobileViewport && selectedOffer}
								<div class="border-t border-[var(--store-hairline)] px-5 py-4 text-[12px] leading-[1.55] text-foreground/60">
									<div class="space-y-2">
										<div class="flex items-start gap-2">
											<Info class="mt-0.5 size-3.5 shrink-0 text-foreground/50" aria-hidden="true" />
											<p>{originNoticeText()}</p>
										</div>
										<div class="flex flex-wrap items-center gap-x-3 gap-y-1 ps-5.5 text-[12px] font-bold text-foreground/82">
											<a href="/how-to-order" class="underline decoration-foreground/35 underline-offset-4 transition-colors hover:text-foreground">
												{m.store_policy_how_to_order({}, { locale })}
											</a>
											<a href="/warranty" class="underline decoration-foreground/35 underline-offset-4 transition-colors hover:text-foreground">
												{m.store_policy_warranty({}, { locale })}
											</a>
										</div>
									</div>
								</div>
							{/if}
						</div>

						<!-- PINNED COMMERCIAL COMMAND DOCK (Desktop End Wing Footer & Mobile Sticky Footer) -->
						<footer class="shrink-0 space-y-3 border-t border-[var(--store-hairline-strong)] bg-[var(--store-surface-modal)] px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3.5 sm:space-y-2.5 sm:px-5 sm:py-3.5">
							{#if selectedOffer}
								<div class="flex flex-wrap items-center justify-between gap-3">
									<!-- Quantity Stepper + Quick API Presets -->
									<div class="flex items-center gap-2.5">
										<div class="inline-flex items-center rounded-full bg-[var(--store-surface-subtle)] p-1">
											<button
												type="button"
												disabled={!isSelectedInStock || quantity <= minQty}
												onclick={() => adjustQuantity(-1)}
												aria-label={m.store_quantity_decrease({}, { locale })}
												class="grid size-8 cursor-pointer place-items-center rounded-full text-foreground transition-colors hover:bg-[var(--store-surface-hover)] disabled:cursor-not-allowed disabled:opacity-35"
											>
												<Minus class="size-3.5" />
											</button>
											<span class="store-nums min-w-[2.4rem] text-center text-[13.5px] font-semibold text-foreground">
												{calculation?.quantity ?? quantity}
											</span>
											<button
												type="button"
												disabled={!isSelectedInStock || (maxQty !== undefined && quantity >= maxQty)}
												onclick={() => adjustQuantity(1)}
												aria-label={m.store_quantity_increase({}, { locale })}
												class="grid size-8 cursor-pointer place-items-center rounded-full text-foreground transition-colors hover:bg-[var(--store-surface-hover)] disabled:cursor-not-allowed disabled:opacity-35"
											>
												<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" class="size-3.5" aria-hidden="true">
													<path d="M8 3.25v9.5M3.25 8h9.5" />
												</svg>
											</button>
										</div>

										{#if isApiCreditApp && (maxQty === undefined || maxQty >= 10)}
											<div class="flex items-center gap-1.5">
												{#each [1, 5, 10] as preset (preset)}
													<button
														type="button"
														disabled={!isSelectedInStock}
														onclick={() => setPresetQuantity(preset)}
														class={`store-nums cursor-pointer border px-2.5 py-1 text-[11.5px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
															(calculation?.quantity ?? quantity) === preset
																? "border-foreground bg-transparent text-foreground"
																: "border-[var(--store-hairline)] bg-transparent text-foreground/58 hover:border-[var(--store-hairline-strong)] hover:text-foreground"
														}`}
													>
														×{preset}
													</button>
												{/each}
											</div>
										{/if}
									</div>

									<!-- Live Calculated Total or Transparent Pending Status -->
									<div class="store-nums flex shrink-0 flex-col items-end text-end">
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
													<span
														dir="ltr"
														class="rounded bg-emerald-500/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none text-emerald-700 dark:text-emerald-300"
													>
														-{selectedSavings}%
													</span>
												{/if}
											</div>
											<div class="flex items-baseline justify-end gap-2">
												{#if calculation.discountAmount > 0}
													<span class="whitespace-nowrap text-[12px] font-semibold text-[var(--store-verified)]">
														<bdi>{formatStoreSavedBadge(
															formatMoney(calculation.discountAmount, calculation.currency),
															locale,
														)}</bdi>
													</span>
												{:else if calculation.bonusUnits > 0}
													<span class="portal-ink-text whitespace-nowrap text-[12px] font-semibold">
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
											<span class="rounded bg-destructive/10 px-2.5 py-1 text-[12.5px] font-semibold text-destructive">
												{locale === "ar" ? "منتهي مؤقتاً" : "Temporarily out of stock"}
											</span>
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
								class={`group h-12 w-full rounded-full text-[14.5px] font-semibold shadow-none sm:h-10.5 sm:text-[13.5px] ${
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
													? locale === "ar"
														? "منتهي مؤقتاً"
														: "Temporarily out of stock"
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
		</DialogPrimitive.Content>
	</DialogPrimitive.Portal>
</DialogPrimitive.Root>

<style>
	.portal-root {
		--portal-ink: var(--foreground);
		--portal-wash: color-mix(in oklch, var(--foreground) 3.5%, transparent);
		--portal-tint: transparent;
		--portal-side-bg: var(--store-surface-elevated);
	}

	.portal-identity-surface {
		background-color: var(--portal-side-bg);
	}

	.portal-reg-mark {
		border-color: color-mix(in oklch, var(--foreground) 28%, transparent);
	}

	.portal-ink-text {
		color: var(--foreground);
	}

	.portal-tab-beam {
		background-color: var(--foreground);
	}

	/* API Credit Matrix Tile & Side-by-Side Duration Column */
	.portal-api-tile,
	.portal-compare-col {
		background-color: transparent;
	}

	.portal-api-tile:hover,
	.portal-compare-col:hover {
		background-color: color-mix(in oklch, var(--foreground) 2.5%, transparent);
	}

	.portal-api-tile[data-selected="true"],
	.portal-compare-col[data-selected="true"] {
		background-color: var(--portal-wash);
	}

	.portal-tile-beam {
		background-color: var(--foreground);
		transform-origin: left center;
		transform: scaleX(0);
		transition: transform 260ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	:global([dir="rtl"]) .portal-tile-beam {
		transform-origin: right center;
	}

	.portal-api-tile[data-selected="true"] .portal-tile-beam,
	.portal-compare-col[data-selected="true"] .portal-tile-beam {
		transform: scaleX(1);
	}

	@media (prefers-reduced-motion: reduce) {
		.portal-tile-beam,
		.portal-tab-beam {
			transition: none !important;
		}
	}
</style>
