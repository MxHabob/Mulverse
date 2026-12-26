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
import {
  observeReducedMotion,
  prefersReducedMotion,
} from "@mulverse/ui";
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
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from "@mulverse/ui/components/ui/drawer";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  CircleAlert,
  Info,
  Minus,
  Package,
  Share2,
  X,
} from "@mulverse/ui/icons";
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
import ProductShareDialog from "#lib/features/catalog/product-share-dialog.svelte";
import { presentPlan } from "#lib/features/catalog/plan-presentation.js";
import {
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

let shareMenuOpen = $state(false);

function handleSheetOpenChange(nextOpen: boolean): void {
  if (!nextOpen) {
    shareMenuOpen = false;
  }
}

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
const availableOrderedOffers = $derived(
  orderedOffers.filter(
    (offer) => offer.status === "active" && isOfferInStock(offer),
  ),
);
const outOfStockOrderedOffers = $derived(
  orderedOffers.filter((offer) => !isOfferInStock(offer)),
);
const hasMixedStockOffers = $derived(
  availableOrderedOffers.length > 0 && outOfStockOrderedOffers.length > 0,
);
const primaryPoolOffers = $derived(
  hasMixedStockOffers ? availableOrderedOffers : orderedOffers,
);
const isApiCreditApp = $derived(
  primaryPoolOffers.length > 0 &&
    primaryPoolOffers.every((offer) => offer.creditValue !== undefined),
);
const appDataOrigin = $derived(app ? resolveAppDataOrigin(app) : "sample");
const allSortedOfferGroups = $derived(
  (app?.offerGroups ?? []).toSorted((left, right) => left.order - right.order),
);
const offerGroups = $derived(
  allSortedOfferGroups.filter((group) =>
    primaryPoolOffers.some((offer) => offer.groupId === group.id),
  ),
);
const hasMultipleGroups = $derived(offerGroups.length > 1);
const visibleOffers = $derived(
  selectedGroupId === "all" || !hasMultipleGroups
    ? primaryPoolOffers
    : primaryPoolOffers.filter((offer) => offer.groupId === selectedGroupId),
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
const displayOffersById = $derived.by(() => {
  const map = new Map<string, Subscription>();
  if (!app) return map;
  for (const offer of app.subscriptions) {
    map.set(
      offer.id,
      withOfferDisplayCurrency({
        appId: app.id,
        offer,
        targetCurrency: activeCurrency,
        matrix: currencyMatrix,
        fxRates,
      }),
    );
  }
  return map;
});
const selectedCurrencyOffer = $derived(
  selectedOffer ? displayOffersById.get(selectedOffer.id) : undefined,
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
const selectedPlan = $derived(
  app && selectedOffer ? presentPlan(app, selectedOffer, locale) : null,
);
const visibleAttributes = $derived.by(() => {
  const merged = [
    ...(selectedOffer?.attributes ?? []),
    ...(app?.attributes ?? []),
  ];
  const hidden = new Set([
    "category",
    "data-mode",
    "provider-code",
    "supplier-code",
    "deal",
  ]);
  const seen = new Set<string>();
  return merged.filter((attr) => {
    if (hidden.has(attr.id)) return false;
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
      const mMatch = text.match(
        /^(?:النماذج المدعومة|Supported models)\s*:\s*(.+)$/i,
      );
      if (mMatch?.[1]) modelsSummary = mMatch[1].trim();
    }
    if (!accountLabel) {
      const aMatch = text.match(
        /^(?:طريقة التفعيل|نوع الحساب|Activation method|Account type)\s*:\s*(.+)$/i,
      );
      if (aMatch?.[1]) accountLabel = aMatch[1].trim();
    }
  }

  if (!accountLabel) {
    accountLabel = m.store_api_credit_key_not_subscription({}, { locale });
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
  if (typeof document === "undefined" || open) return;
  const clearBodyPointerLock = () => {
    if (document.body.style.pointerEvents === "none") {
      document.body.style.pointerEvents = "";
    }
  };
  clearBodyPointerLock();
  const rafId = window.requestAnimationFrame(clearBodyPointerLock);
  const timerId = window.setTimeout(clearBodyPointerLock, 540);
  return () => {
    window.cancelAnimationFrame(rafId);
    window.clearTimeout(timerId);
  };
});

$effect(() => {
  void open;
  if (!open) {
    shareMenuOpen = false;
    return;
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
    initialOfferId !== undefined
      ? matchedPreferred
      : orderedOffers.find((offer) => isOfferOrderable(app, offer)) ?? orderedOffers[0];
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

    // Continuous Shared-Element Logo Flight from Catalog Coordinates into Product Portal (Desktop)
    if (!isMobileViewport && originSnapshot?.logoRect && desktopLogoEl) {
      const targetRect = desktopLogoEl.getBoundingClientRect();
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
        desktopLogoEl.animate(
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

function selectGroup(groupId: string): void {
  selectedGroupId = groupId;
  const offersInGroup =
    groupId === "all"
      ? primaryPoolOffers
      : primaryPoolOffers.filter((offer) => offer.groupId === groupId);
  if (!offersInGroup.some((offer) => offer.id === selectedOfferId)) {
    const first =
      offersInGroup.find((offer) => app && isOfferOrderable(app, offer)) ??
      offersInGroup[0];
    if (first) selectOffer(first.id);
  }
}

function adjustQuantity(delta: number): void {
  if (!selectedOffer) return;
  const step = selectedOffer.quantity?.step ?? 1;
  quantity = clampOrderQuantity(selectedOffer, quantity + delta * step);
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

function toggleShareMenu(): void {
  if (!app) return;
  pulseMascot(220);
  shareMenuOpen = !shareMenuOpen;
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
</script>

{#snippet detailsBody()}
	{#if app}
		<div class="contents">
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
						<header class="shrink-0 select-none border-b border-border/50 bg-card px-4 pb-2.5 pt-2 text-start">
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
											<DrawerTitle class="text-[16.5px] font-bold leading-tight tracking-[-0.02em] text-foreground rtl:tracking-normal">
												<span dir="auto">{localized(app.name)}</span>
											</DrawerTitle>
											{#if isApiCreditApp}
												<span class="shrink-0 font-mono text-[10.5px] font-semibold text-foreground/65">
													· {m.store_api_badge({}, { locale })}
												</span>
											{/if}
										</div>
									</div>
								</div>
								<div class="flex shrink-0 items-center gap-1">
									<Button
										variant="ghost"
										size="icon-sm"
										aria-expanded={shareMenuOpen}
										aria-label={m.store_share_product({}, { locale })}
										class={`cursor-pointer transition-all active:scale-95 ${
											shareMenuOpen
												? "bg-primary/12 text-primary hover:bg-primary/18"
												: "text-foreground/75 hover:bg-secondary hover:text-foreground"
										}`}
										onclick={toggleShareMenu}
									>
										<Share2 class="size-4" aria-hidden="true" />
									</Button>
									<DrawerClose>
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
									</DrawerClose>
								</div>
							</div>
							<DrawerDescription class="sr-only">
								{localized(app.description)}
							</DrawerDescription>
						</header>
					{/if}

					<!-- DESKTOP START WING (5 cols): Product World Identity + Live Plan Dossier -->
					{#if !isMobileViewport}
						<aside class="col-span-5 flex min-h-0 flex-col border-e border-border/30 bg-card text-start">
							<div data-lenis-prevent class="scrollbar-none min-h-0 flex-1 overflow-y-auto overscroll-y-contain">
								<!-- Product Identity Stage (Executive Compact Proportion matching crisp 80%-zoom density) -->
								<div class="relative border-b border-border/30 px-5 pb-3.5 pt-4.5">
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
											{#if !isPreviewMode && appDataOrigin !== "confirmed"}
												<span class={`text-[10.5px] font-medium ${originLabelClasses()}`}>
													{formatOriginBadge(appDataOrigin, locale)}
												</span>
											{/if}
										</div>
										<Button
											variant="ghost"
											size="icon-sm"
											aria-expanded={shareMenuOpen}
											aria-label={m.store_share_product({}, { locale })}
											class={`mt-0.5 cursor-pointer transition-all active:scale-95 ${
												shareMenuOpen
													? "bg-primary/12 text-primary hover:bg-primary/18"
													: "text-foreground/65 hover:bg-secondary hover:text-foreground"
											}`}
											onclick={toggleShareMenu}
										>
											<Share2 class="size-4" aria-hidden="true" />
										</Button>
									</div>

									<div class="mt-3 space-y-1">
										<DialogTitle class="text-[1.35rem] font-bold leading-tight tracking-[-0.025em] text-foreground rtl:tracking-normal">
											<span dir="auto">{localized(app.name)}</span>
										</DialogTitle>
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
														{selectedPlan?.title ?? localized(selectedOffer.name)}
													</h3>
													{#if selectedPlan?.isTrial}
														<span class="mt-1 inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[10.5px] font-semibold text-primary">
															{m.store_trial_badge({}, { locale })}
														</span>
													{/if}
												</div>
												{#if selectedCreditText}
													<span dir="ltr" class="tabular-nums lining-nums shrink-0 font-mono text-[13.5px] font-bold text-foreground">
														{selectedCreditText}
													</span>
												{/if}
											</div>

											{#if selectedPlan?.isTrial}
												<div class="mt-1.5 flex items-start gap-1.5 rounded-md bg-primary/10 px-2.5 py-2 text-[11.5px] leading-snug text-foreground/78">
													<Info class="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
													<span>{m.store_trial_notice({}, { locale })}</span>
												</div>
											{/if}
											{#if selectedPlan?.description}
												<p class="mt-1 text-[12px] leading-[1.5] text-foreground/70">
													{selectedPlan.description}
												</p>
											{/if}

											<!-- Structured Commercial Spec Ledger (editorial hairline rows, no nested box) -->
											{#if selectedDurationText || selectedWarrantyText || selectedStockInfo || selectedPlan?.providerName || (selectedPlan?.attributes.length ?? 0) > 0}
												<dl class="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-border/45 pt-3.5">
													{#if selectedPlan?.providerName}
														<div class="col-span-2">
															<dt class="text-[10.5px] font-medium text-foreground/55">
																{m.store_provider_label({}, { locale })}
															</dt>
															<dd class="mt-0.5 text-[12px] font-semibold text-foreground">
																{selectedPlan.providerName}
															</dd>
														</div>
													{/if}

													{#if selectedDurationText}
														<div>
															<dt class="text-[10.5px] font-medium text-foreground/55">
																{m.checkout_duration({}, { locale })}
															</dt>
															<dd class="mt-0.5 text-[12px] font-semibold text-foreground">
																{selectedDurationText}
															</dd>
														</div>
													{/if}

													{#if selectedWarrantyText}
														<div>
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
														<div class="col-span-2">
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

													{#each selectedPlan?.attributes ?? [] as attr (attr.label)}
														<div class="col-span-2">
															<dt class="text-[10.5px] font-medium text-foreground/55">
																{attr.label}
															</dt>
															<dd class="mt-0.5 text-start text-[12px] font-medium text-foreground">
																<bdi dir="auto">{attr.value}</bdi>
															</dd>
														</div>
													{/each}
												</dl>
											{/if}

											<!-- Live Selected Plan Features Checklist -->
											{#if selectedPlan?.features.length}
												<ul class="mt-3 space-y-1.5">
													{#each selectedPlan.features as feature (feature)}
														<li class="flex items-start gap-2 text-[12px] leading-[1.45] text-foreground/86">
															<span class="mt-0.5 inline-flex shrink-0 text-foreground">
																<Check class="size-3.25 stroke-[2.4]" aria-hidden="true" />
															</span>
															<span>{feature}</span>
														</li>
													{/each}
												</ul>
											{/if}

											<!-- Collapsible "How to Use & Activate" Guide (clean editorial hairline row) -->
											{#if hasTermsOrDetails}
												<div class="mt-4 border-t border-border/45 pt-1">
													<Accordion type="single" value="" class="w-full">
														<AccordionItem value="details" class="border-b-0">
															<AccordionTrigger class="w-full px-0 py-2.5 text-[12px] font-semibold text-foreground/85 transition-colors hover:text-foreground hover:no-underline focus-visible:ring-inset">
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

								{#if appDataOrigin !== "confirmed"}
									<div class="mx-5 mb-4 text-[11px] leading-[1.5] text-foreground/58">
										<p>{originNoticeText()}</p>
									</div>
								{/if}
							</div>
						</aside>
					{/if}

					<!-- END WING (DESKTOP 7 cols) / MAIN BODY (MOBILE): Adaptive Plan Selector + Commercial Command Dock -->
					<div class={isMobileViewport ? "flex min-h-0 flex-1 flex-col" : "col-span-7 flex min-h-0 flex-col bg-popover"}>
						<!-- Desktop Sticky Selector Header + Tabs (Compact executive spacing matching 80%-zoom balance) -->
						{#if !isMobileViewport}
						<div class="shrink-0 border-b border-border/30 px-5 pb-2.5 pt-4">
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
												class="pointer-events-none absolute bottom-0 left-0 z-0 h-[2px] bg-foreground transition-[transform,width] duration-260 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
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
											{@const hasOffersInGroup = primaryPoolOffers.some((offer) => offer.groupId === group.id)}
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
							class={`scrollbar-none min-h-0 flex-1 overflow-y-auto ${
								isMobileViewport ? "overscroll-y-auto" : "overscroll-y-contain"
							}`}
						>
							{#if isMobileViewport}
								<div class="space-y-3 border-b border-border/50 px-4 pb-3 pt-3">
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
														class="pointer-events-none absolute bottom-0 left-0 z-0 h-[2px] bg-foreground transition-[transform,width] duration-260 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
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
													{@const hasOffersInGroup = primaryPoolOffers.some((offer) => offer.groupId === group.id)}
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
								{#if isMobileViewport && selectedOffer && (selectedPlan?.hasDetails || hasTermsOrDetails)}
									{#key selectedOffer.id}
										<div
											data-mobile-inline-plan-details={selectedOffer.id}
											class="border-b border-border/45 bg-foreground/[0.02] px-4 py-2"
										>
											<Accordion type="single" value="" class="w-full">
												<AccordionItem value="mobile-inline-details" class="border-b-0">
													<AccordionTrigger class="w-full px-0 py-2.5 text-[12.5px] font-semibold text-foreground/85 transition-colors hover:text-foreground hover:no-underline">
														<span>
															{m.store_full_specs_how_to_activate({}, { locale })}
														</span>
													</AccordionTrigger>
													<AccordionContent class="space-y-2.5 px-0 pb-2 pt-2 text-[12.5px] leading-[1.6] text-foreground/78">
														{#if selectedPlan?.description}
															<p class="[overflow-wrap:anywhere]">{selectedPlan.description}</p>
														{/if}
														{#each selectedPlan?.attributes ?? [] as attr (attr.label)}
															<div>
																<span class="text-[11.5px] font-medium text-foreground/55">{attr.label}:</span>
																<span class="ms-1 font-semibold text-foreground [overflow-wrap:anywhere]" dir="auto">{attr.value}</span>
															</div>
														{/each}
														{#if selectedPlan?.features.length}
															<ul class="space-y-1.5">
																{#each selectedPlan.features as feature (feature)}
																	<li class="flex items-start gap-1.5">
																		<Check class="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
																		<span class="[overflow-wrap:anywhere]" dir="auto">{feature}</span>
																	</li>
																{/each}
															</ul>
														{/if}
														{#each selectedPlan?.sections ?? [] as section}
															<MarkdownContent content={section} {locale} hideFirstHeading />
														{/each}
														{#if selectedPlan?.instructions.length}
															<ul class="space-y-1">
																{#each selectedPlan.instructions as instruction (instruction)}
																	<li class="[overflow-wrap:anywhere]">{instruction}</li>
																{/each}
															</ul>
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
								<div class="px-5 py-5 sm:px-6 sm:py-5">
									<div
										role="radiogroup"
										aria-labelledby="store-offers-heading"
										class="grid grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] gap-2.5"
									>
										{#each visibleOffers as offer (offer.id)}
											{@const isSelected = selectedOffer?.id === offer.id}
											{@const isConfirmedOffer = resolveOfferDataOrigin(offer) === "confirmed"}
											{@const showTilePrice = isConfirmedOffer || (isPreviewMode && resolveOfferDataOrigin(offer) === "sample")}
											{@const displayOffer = displayOffersById.get(offer.id) ?? offer}
											{@const creditText = formatStoreCreditAmount(offer.creditValue, locale)}
											{@const apiMeta = extractOfferApiMeta(offer)}
											{@const priceText = showTilePrice ? formatStorePrice(displayOffer.price, locale) : undefined}
											{@const compareAtText = isConfirmedOffer ? formatStorePrice(displayOffer.compareAtPrice, locale) : undefined}
											{@const tileSavings = isConfirmedOffer ? getCompareAtSavingsPercent(displayOffer) : 0}
											{@const stock = formatStoreStock(offer, locale)}
											<button
												type="button"
												role="radio"
												aria-checked={isSelected}
												data-selected={isSelected ? "true" : "false"}
												onclick={() => selectOffer(offer.id)}
												class="group relative flex cursor-pointer flex-col items-start justify-between gap-2.5 overflow-hidden rounded-[var(--radius-control)] border border-border/35 bg-background/50 p-3.5 text-start outline-none transition-[background-color,border-color] duration-180 hover:border-border/70 hover:bg-foreground/[0.025] focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring data-[selected=true]:border-foreground/45 data-[selected=true]:bg-foreground/[0.04]"
											>
												<span
													class="pointer-events-none absolute inset-x-0 top-0 h-[2.5px] origin-left scale-x-0 bg-foreground transition-transform duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[selected=true]:scale-x-100 motion-reduce:transition-none rtl:origin-right"
													aria-hidden="true"
												></span>

												<div class="w-full space-y-1">
													<div class="flex w-full items-center justify-between gap-1.5">
														<span dir="auto" class="tabular-nums lining-nums min-w-0 text-[1rem] font-bold leading-snug tracking-[-0.015em] text-foreground">
															<bdi dir="auto">{creditText}</bdi>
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
													<div class="font-mono text-[10.5px] font-semibold leading-snug text-foreground/65" dir="auto">
														{apiMeta.accountLabel}
													</div>
													{#if apiMeta.modelsSummary}
														<div class="text-[11px] font-medium leading-snug text-foreground/58" dir="auto">
															{apiMeta.modelsSummary}
														</div>
													{/if}
												</div>

												<div class="w-full space-y-0.5 pt-1">
													<div dir="ltr" class="tabular-nums lining-nums text-[14px] font-semibold text-foreground">
														<bdi>{priceText ?? m.store_price_pending({}, { locale })}</bdi>
													</div>
													{#if compareAtText && tileSavings > 0}
														<div class="tabular-nums lining-nums flex flex-wrap items-center gap-1.5 text-[11px]">
															<span dir="ltr" class="text-foreground/48 line-through">
																<bdi>{compareAtText}</bdi>
															</span>
															<span dir="ltr" class="font-semibold text-primary">
																-{tileSavings}%
															</span>
														</div>
													{/if}
													{#if stock}
														<div class="tabular-nums lining-nums text-[11.5px] leading-snug text-foreground/60">
															{stock.label}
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
												class="mt-5 space-y-3 border-b border-border/50 pb-5"
												in:fly={{
													y: reducedMotion ? 0 : 4,
													duration: reducedMotion ? 0 : 180,
													easing: cubicOut,
												}}
											>
												<div class="flex flex-wrap items-center gap-2">
													<span class="rounded-md bg-foreground/[0.07] px-2 py-0.5 font-mono text-[11.5px] font-semibold text-foreground">
														{selectedApiMeta.accountLabel} · {m.store_not_regular_app_subscription({}, { locale })}
													</span>
													{#if selectedDurationText}
														<span class="text-[12.5px] font-medium text-foreground/72">
															· {selectedDurationText}
														</span>
													{/if}
													{#if selectedWarrantyText}
														<span class="inline-flex items-center gap-1 text-[12.5px] font-medium text-primary">
															· <BadgeCheck class="size-3.5" aria-hidden="true" />
															<span>{selectedWarrantyText}</span>
														</span>
													{/if}
												</div>
											</div>
										{/key}
										{@render mobileInlineSelectedDetails()}
									{/if}
								</div>
							{:else if useComparisonColumns}
								<!-- MODE B: SIDE-BY-SIDE DURATION COMPARISON SPECIMEN STRIP (2-3 clean subscription tiers) -->
								<div class="px-5 py-5 sm:px-6 sm:py-5">
									<div
										role="radiogroup"
										aria-labelledby="store-offers-heading"
										class={`grid grid-cols-1 gap-3 ${
											visibleOffers.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3"
										}`}
									>
										{#each visibleOffers as offer (offer.id)}
											{@const isSelected = selectedOffer?.id === offer.id}
											{@const isConfirmedOffer = resolveOfferDataOrigin(offer) === "confirmed"}
											{@const showColPrice = isConfirmedOffer || (isPreviewMode && resolveOfferDataOrigin(offer) === "sample")}
											{@const displayOffer = displayOffersById.get(offer.id) ?? offer}
											{@const formattedPrice = showColPrice ? formatStorePrice(displayOffer.price, locale) : undefined}
											{@const formattedCompareAt = isConfirmedOffer ? formatStorePrice(displayOffer.compareAtPrice, locale) : undefined}
											{@const formattedDuration = formatStoreDuration(offer.duration, locale)}
											{@const formattedWarranty = isConfirmedOffer ? formatStoreWarranty(offer.warranty, locale) : undefined}
											{@const savings = isConfirmedOffer ? getCompareAtSavingsPercent(displayOffer) : 0}
											{@const inStock = isOfferInStock(offer)}
											{@const isAvailable = app.status === "active" && offer.status === "active" && formattedPrice !== undefined && inStock}
											{@const colDealAttr = offer.attributes?.find((a) => a.id === "deal")}
											{@const colDealBadge = colDealAttr ? localized(colDealAttr.value).trim() : undefined}
											{@const colIsTrial = presentPlan(app, offer, locale).isTrial}
											<button
												type="button"
												role="radio"
												aria-checked={isSelected}
												data-selected={isSelected ? "true" : "false"}
												onclick={() => selectOffer(offer.id)}
												class={`group relative flex cursor-pointer flex-col justify-between gap-4 overflow-hidden rounded-[var(--radius-control)] border border-border/35 bg-background/50 p-4 text-start outline-none transition-[background-color,border-color] duration-200 hover:border-border/70 hover:bg-foreground/[0.025] focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring data-[selected=true]:border-foreground/45 data-[selected=true]:bg-foreground/[0.04] ${
													!isAvailable ? "opacity-75" : ""
												}`}
											>
												<span
													class="pointer-events-none absolute inset-x-0 top-0 h-[2.5px] origin-left scale-x-0 bg-foreground transition-transform duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[selected=true]:scale-x-100 motion-reduce:transition-none rtl:origin-right"
													aria-hidden="true"
												></span>

												<div class="space-y-3">
													<div class="flex items-start justify-between gap-2">
														<div>
															<div class="text-[16px] font-semibold tracking-[-0.015em] text-foreground [overflow-wrap:anywhere] rtl:tracking-normal" dir="auto">
																<bdi dir="auto">{localized(offer.name)}</bdi>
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
																	? "border-foreground bg-foreground text-[var(--canvas)]"
																	: "border-border bg-transparent group-hover:border-foreground/45"
															}`}
															aria-hidden="true"
														>
															{#if isSelected}
																<Check class="size-2.5 stroke-[3]" />
															{/if}
														</span>
													</div>

													{#if isAvailable && (colIsTrial || colDealBadge || offer.badges?.length)}
														<div class="flex flex-wrap gap-1.5">
														{#if colIsTrial}
															<Badge class="border-primary/30 bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
																{m.store_trial_badge({}, { locale })}
															</Badge>
														{/if}
														{#if colDealBadge}
																<Badge variant="secondary" class="px-2 py-0.5 text-[11px] font-semibold">
																	{colDealBadge}
																</Badge>
															{/if}
															{#each offer.badges ?? [] as badge (badge)}
																<Badge variant="outline" class="border-border/40 px-2 py-0.5 text-[11px] font-medium text-foreground/78">
																	{formatStoreOfferBadge(badge, locale)}
																</Badge>
															{/each}
														</div>
													{/if}

												</div>

												<div class="space-y-1.5 pt-2">
													{#if formattedPrice}
														<div class="tabular-nums lining-nums flex flex-wrap items-baseline gap-2">
															<span dir="ltr" class="text-[1.4rem] font-bold tracking-[-0.025em] text-foreground">
																<bdi>{formattedPrice}</bdi>
															</span>
															{#if formattedCompareAt && savings > 0}
																<span dir="ltr" class="text-[12.5px] text-foreground/45 line-through">
																	<bdi>{formattedCompareAt}</bdi>
																</span>
																<Badge
																	variant="success"
																	dir="ltr"
																	class="px-1.5 py-[0.1875rem] font-mono text-[10.5px] tabular-nums lining-nums"
																>
																	-{savings}%
																</Badge>
															{/if}
														</div>
														{#if savings > 0}
															<div class="text-[12px] font-semibold text-primary">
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
														<div class="flex items-center gap-1 pt-0.5 text-[12px] font-medium text-primary">
															<BadgeCheck class="size-3.5 shrink-0" aria-hidden="true" />
															<span>{formattedWarranty}</span>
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
								<div role="radiogroup" aria-labelledby="store-offers-heading" class="divide-y divide-border/45 border-b border-border/45">
									{#each visibleOffers as offer (offer.id)}
										{@const displayOffer = displayOffersById.get(offer.id) ?? offer}
										<OfferCard
											{app}
											offer={displayOffer}
											groupName={`offer-choice-${app.id}`}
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

							{#if hasMixedStockOffers}
								<div class="border-t border-border/50">
									<button
										type="button"
										aria-expanded={showOutOfStockSection}
										onclick={() => (showOutOfStockSection = !showOutOfStockSection)}
										class="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-start text-[12.5px] font-medium text-foreground/68 transition-colors hover:bg-foreground/[0.02] hover:text-foreground sm:px-5"
									>
										<span class="flex items-center gap-2">
											<span>{m.store_oos_section_toggle({}, { locale })}</span>
											<Badge
												variant="outline"
												class="border-border/70 bg-secondary/40 px-1.5 py-0 font-mono text-[10.5px] text-foreground/72"
											>
												{outOfStockOrderedOffers.length}
											</Badge>
										</span>
										<svg
											viewBox="0 0 16 16"
											fill="none"
											stroke="currentColor"
											stroke-width="1.75"
											stroke-linecap="round"
											stroke-linejoin="round"
											class={`size-4 shrink-0 text-foreground/55 transition-transform duration-200 ${
												showOutOfStockSection ? "rotate-180" : ""
											}`}
											aria-hidden="true"
										>
											<path d="m4 6 4 4 4-4" />
										</svg>
									</button>

									{#if showOutOfStockSection}
										<div
											class="divide-y divide-border/45 border-t border-border/45 bg-foreground/[0.015]"
											role="group"
											aria-label={m.store_oos_section_toggle({}, { locale })}
										>
											{#each outOfStockOrderedOffers as offer (offer.id)}
												{@const displayOffer = displayOffersById.get(offer.id) ?? offer}
												<OfferCard
													{app}
													offer={displayOffer}
													groupName={`offer-oos-${app.id}`}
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
									{/if}
								</div>
							{/if}

							<!-- MOBILE POLICY NOTICE FOOTER (Details moved to instant top card above plans so no long scrolling needed!) -->
							{#if isMobileViewport && selectedOffer}
								<div class="px-5 py-3 text-[11px] leading-[1.5] text-foreground/60">
									<p>{originNoticeText()}</p>
								</div>
							{/if}
						</div>

						<!-- PINNED COMMERCIAL COMMAND DOCK (Desktop End Wing Footer & Mobile Sticky Footer) -->
						<footer class="shrink-0 space-y-3 bg-popover px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3.5 sm:space-y-2.5 sm:px-5 sm:py-3.5">
							{#if selectedOffer}
								<div class="flex flex-wrap items-center justify-between gap-3">
									<!-- Quantity Stepper + Quick API Presets -->
									<div class="flex items-center gap-2.5">
										<div class="inline-flex items-center rounded-[var(--radius-control)] bg-muted p-1">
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
												disabled={!isSelectedInStock || (maxQty !== undefined && clampOrderQuantity(selectedOffer, quantity + (selectedOffer.quantity?.step ?? 1)) === quantity)}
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
											<div class="flex flex-wrap items-center gap-1.5">
												{#each [1, 5, 10] as preset (preset)}
													<Button
														variant={(calculation?.quantity ?? quantity) === preset ? "default" : "secondary"}
														size="sm"
														disabled={!isSelectedInStock}
														onclick={() => setPresetQuantity(preset)}
														dir="ltr"
														class="tabular-nums lining-nums min-h-9 cursor-pointer px-2.5 text-[11.5px] font-semibold disabled:cursor-not-allowed disabled:opacity-40"
													>
														×{preset}
													</Button>
												{/each}
											</div>
										{/if}
									</div>

									<!-- Live Calculated Total or Transparent Pending Status -->
									<div class="tabular-nums lining-nums flex min-w-0 flex-col items-end text-end">
										{#if calculation && canOrderSelected}
											{@const selectedSavings = selectedCurrencyOffer ? getCompareAtSavingsPercent(selectedCurrencyOffer) : 0}
											{@const selectedCompareTotal =
												selectedCurrencyOffer?.compareAtPrice && selectedSavings > 0
													? formatMoney(
															selectedCurrencyOffer.compareAtPrice.amount * calculation.quantity,
															selectedCurrencyOffer.compareAtPrice.currency,
														)
													: undefined}
											<div class="flex flex-wrap items-center justify-end gap-1.5">
												<span class="text-[11.5px] font-medium text-foreground/58">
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
											<div class="flex flex-wrap items-baseline justify-end gap-x-2 gap-y-0.5">
												{#if calculation.discountAmount > 0}
													<span class="text-[12px] font-semibold text-primary">
														<bdi>{formatStoreSavedBadge(
															formatMoney(calculation.discountAmount, calculation.currency),
															locale,
														)}</bdi>
													</span>
												{:else if calculation.bonusUnits > 0}
													<span class="text-[12px] font-semibold text-foreground">
														<bdi>{m.store_bonus_units_applied({ count: calculation.bonusUnits }, { locale })}</bdi>
													</span>
												{:else if selectedCompareTotal}
													<span dir="ltr" class="text-[12px] text-foreground/45 line-through">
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
												? selectedPlan?.isTrial
													? m.store_trial_cta({}, { locale })
													: m.store_request_offer({}, { locale })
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

					<ProductShareDialog
						bind:open={shareMenuOpen}
						{app}
						selectedOffer={selectedCurrencyOffer ?? selectedOffer}
						hasSelectedOffer={Boolean(selectedOffer)}
						siteOrigin={page.data.siteOrigin as string | undefined}
						{locale}
						{isPreviewMode}
						{reducedMotion}
					/>
				</div>
	{/if}
{/snippet}

{#if isMobileViewport}
	<Drawer
		bind:open
		onOpenChange={handleSheetOpenChange}
		shouldScaleBackground={false}
		noBodyStyles={true}
		closeThreshold={0.12}
		scrollLockTimeout={100}
	>
		<DrawerContent
			bind:ref={panelEl}
			dir={getStoreDirection(locale)}
			preventBodyPointerEvents={false}
			data-api={isApiCreditApp ? "true" : "false"}
			onEscapeKeydown={(event) => {
				if (shareMenuOpen) {
					event.preventDefault();
					shareMenuOpen = false;
				}
			}}
			onCloseAutoFocus={(event) => {
				event.preventDefault();
			}}
			class="flex h-[92dvh] flex-col gap-0 overflow-hidden border-x-0 border-b-0 border-t border-border bg-popover p-0 pb-[env(safe-area-inset-bottom)] text-foreground shadow-lg data-[vaul-drawer-direction=bottom]:mt-0 data-[vaul-drawer-direction=bottom]:max-h-[94dvh] data-[vaul-drawer-direction=bottom]:rounded-t-[var(--radius-control)]"
		>
			{@render detailsBody()}
		</DrawerContent>
	</Drawer>
{:else}
	<Dialog bind:open onOpenChange={handleSheetOpenChange}>
		<DialogContent
			bind:ref={panelEl}
			dir={getStoreDirection(locale)}
			showCloseButton={false}
			preventBodyPointerEvents={false}
			data-api={isApiCreditApp ? "true" : "false"}
			onEscapeKeydown={(event) => {
				if (shareMenuOpen) {
					event.preventDefault();
					shareMenuOpen = false;
				}
			}}
			onCloseAutoFocus={(event) => {
				event.preventDefault();
			}}
			class="grid h-[min(86dvh,42rem)] max-h-[86dvh] w-[min(92vw,58rem)] max-w-[min(92vw,58rem)] grid-cols-12 gap-0 overflow-hidden rounded-[var(--radius-control)] border border-border bg-popover p-0 text-foreground shadow-lg sm:p-0"
		>
			{@render detailsBody()}
		</DialogContent>
	</Dialog>
{/if}
