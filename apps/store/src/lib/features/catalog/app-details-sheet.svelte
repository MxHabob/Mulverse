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
  toast,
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
import { fade, fly } from "svelte/transition";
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
import {
  getLocalizedStoreHref,
  getStoreDirection,
  type StoreLocale,
} from "#lib/i18n.js";
import { resolvePublicShareOrigin } from "#lib/config/site-config.js";
import { pulseMascot, setMascotMood } from "#lib/mascot.svelte.js";
import { m } from "#lib/paraglide/messages.js";
import {
  buildProductSharePayload,
  buildSocialShareLinks,
  copyShareText,
} from "#lib/share/product-share.js";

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
let shareIncludeOffer = $state(true);
let copiedShareKind = $state<"link" | "message" | null>(null);
let supportsNativeShare = $state(false);
let copiedShareTimer: number | undefined;

let tabsWrapperEl = $state<HTMLDivElement | null>(null);
let tabIndicatorStyle = $state("");
let tabIndicatorReady = $state(false);

onMount(() => {
  const media = window.matchMedia("(max-width: 767px)");
  supportsNativeShare =
    typeof navigator !== "undefined" && typeof navigator.share === "function";
  const update = () => {
    isMobileViewport = media.matches;
  };
  update();
  media.addEventListener("change", update);
  const stopMotionObserver = observeReducedMotion((reduced) => {
    reducedMotion = reduced;
  });
  return () => {
    window.clearTimeout(copiedShareTimer);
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
  void open;
  if (!open) {
    shareMenuOpen = false;
    copiedShareKind = null;
  }
  if (!app) {
    selectedGroupId = "all";
    selectedOfferId = undefined;
    quantity = 1;
    showOutOfStockSection = false;
    shareMenuOpen = false;
    shareIncludeOffer = true;
    copiedShareKind = null;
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

const sharePayload = $derived.by(() => {
  if (!app) return undefined;
  const browserOrigin =
    typeof window !== "undefined" ? window.location.origin : undefined;
  const shareOrigin = resolvePublicShareOrigin(
    page.data.siteOrigin as string | undefined,
    browserOrigin,
  );
  return buildProductSharePayload({
    app,
    offer: selectedCurrencyOffer ?? selectedOffer,
    includeOffer: shareIncludeOffer && Boolean(selectedOffer),
    siteOrigin: shareOrigin,
    locale,
    isPreviewMode,
  });
});

const socialShareLinks = $derived(
  sharePayload ? buildSocialShareLinks(sharePayload) : undefined,
);

function toggleShareMenu(): void {
  if (!app) return;
  pulseMascot(220);
  if (!shareMenuOpen) {
    shareIncludeOffer = Boolean(selectedOffer);
    copiedShareKind = null;
  }
  shareMenuOpen = !shareMenuOpen;
}

function markShareCopied(kind: "link" | "message"): void {
  copiedShareKind = kind;
  window.clearTimeout(copiedShareTimer);
  copiedShareTimer = window.setTimeout(() => {
    copiedShareKind = null;
  }, 2400);
}

async function copySharePayload(kind: "link" | "message"): Promise<void> {
  if (!sharePayload) return;
  const text = kind === "link" ? sharePayload.url : sharePayload.message;
  const ok = await copyShareText(text);
  if (!ok) {
    toast.error(m.store_share_failed({}, { locale }));
    return;
  }
  markShareCopied(kind);
  toast.success(
    kind === "link"
      ? m.store_share_link_copied({}, { locale })
      : locale === "ar"
        ? "تم نسخ تفاصيل الباقة والرابط"
        : "Plan details and link copied",
  );
}

async function triggerNativeDeviceShare(): Promise<void> {
  if (
    !sharePayload ||
    typeof navigator === "undefined" ||
    typeof navigator.share !== "function"
  ) {
    return;
  }
  try {
    await navigator.share({
      title: sharePayload.title,
      text: sharePayload.caption,
      url: sharePayload.url,
    });
    shareMenuOpen = false;
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return;
    await copySharePayload("message");
  }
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
						<!-- Desktop Sticky Selector Header + Tabs (Compact executive spacing matching 80%-zoom balance) -->
						{#if !isMobileViewport}
						<div class="shrink-0 border-b border-border/50 px-5 pb-2.5 pt-4">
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
							class="scrollbar-none min-h-0 flex-1 overflow-y-auto overscroll-y-contain"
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
							{#if isApiCreditApp}
								<!-- MODE A: API CREDITS ARCHITECTURAL SPECTRUM MATRIX -->
								<div class="px-5 py-5 sm:px-7 sm:py-6">
									<div
										role="radiogroup"
										aria-labelledby="store-offers-heading"
										class="overflow-hidden border-t border-s border-border/50 grid grid-cols-2 sm:grid-cols-4"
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
												class="group relative flex cursor-pointer flex-col items-start justify-between gap-2.5 border-b border-e border-border/50 bg-transparent p-4 text-start outline-none transition-[background-color] duration-180 hover:bg-foreground/[0.025] focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring data-[selected=true]:bg-foreground/[0.035]"
											>
												<span
													class="pointer-events-none absolute inset-x-0 top-0 h-[2.5px] origin-left scale-x-0 bg-foreground transition-transform duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[selected=true]:scale-x-100 motion-reduce:transition-none rtl:origin-right"
													aria-hidden="true"
												></span>

												<div class="w-full space-y-1">
													<div class="flex w-full items-center justify-between gap-1.5">
														<span dir="ltr" class="tabular-nums lining-nums font-mono text-[1.15rem] font-bold tracking-[-0.02em] text-foreground">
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
														<div class="tabular-nums lining-nums flex items-center gap-1.5 whitespace-nowrap text-[11px]">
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
													{#if tileSupplierCode}
														<div dir="ltr" class="font-mono text-[10px] font-medium text-foreground/52 break-all">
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
												{#if selectedOffer.description}
													<p class="text-[13px] leading-[1.6] text-foreground/78">
														{localized(selectedOffer.description)}
													</p>
												{/if}
												{#if selectedOffer.features?.length}
													<ul class="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
														{#each selectedOffer.features as feature}
															<li class="flex items-start gap-2 text-[12.5px] leading-[1.5] text-foreground/84">
																<Check class="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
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
										class={`overflow-hidden border-t border-s border-border/50 grid grid-cols-1 ${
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
											{@const colDealAttr = offer.attributes?.find((a) => a.id === "deal")}
											{@const colDealBadge = colDealAttr ? localized(colDealAttr.value).trim() : undefined}
											<button
												type="button"
												role="radio"
												aria-checked={isSelected}
												data-selected={isSelected ? "true" : "false"}
												onclick={() => selectOffer(offer.id)}
												class={`group relative flex cursor-pointer flex-col justify-between gap-5 border-b border-e border-border/50 bg-transparent p-5 text-start outline-none transition-[background-color] duration-200 hover:bg-foreground/[0.025] focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring data-[selected=true]:bg-foreground/[0.035] ${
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
															<div class="text-[16px] font-semibold tracking-[-0.015em] text-foreground rtl:tracking-normal" dir={getStoreDirection(locale)}>
																<bdi dir={getStoreDirection(locale)}>{localized(offer.name)}</bdi>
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

													{#if isAvailable && (colDealBadge || offer.badges?.length)}
														<div class="flex flex-wrap gap-2">
															{#if colDealBadge}
																<span class="border border-primary/25 bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-foreground">
																	{colDealBadge}
																</span>
															{/if}
															{#each offer.badges ?? [] as badge (badge)}
																<span class="border border-border bg-transparent px-2 py-0.5 text-[11px] font-medium text-foreground/78">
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

												<div class="space-y-1.5 border-t border-border/50 pt-4">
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
											class="border-t border-border/40 bg-foreground/[0.015]"
											role="group"
											aria-label={m.store_oos_section_toggle({}, { locale })}
										>
											{#each outOfStockOrderedOffers as offer (offer.id)}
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

					{#if shareMenuOpen && sharePayload && socialShareLinks}
						<!-- Interactive Social Share Drawer / Popover -->
						<div
							role="presentation"
							transition:fade={{ duration: reducedMotion ? 0 : 150 }}
							class="absolute inset-0 z-40 flex items-end justify-center bg-background/60 backdrop-blur-[2px] sm:items-center sm:p-5"
							onclick={(event) => {
								if (event.target === event.currentTarget) {
									shareMenuOpen = false;
								}
							}}
						>
							<div
								role="dialog"
								aria-modal="true"
								aria-label={m.store_share_product({}, { locale })}
								transition:fly={{
									y: reducedMotion ? 0 : 16,
									duration: reducedMotion ? 0 : 210,
									easing: cubicOut,
								}}
								class="w-full overflow-hidden rounded-t-2xl border border-border bg-card shadow-2xl sm:max-w-[27.5rem] sm:rounded-xl"
							>
								<!-- Share Sheet Header -->
								<div class="flex items-center justify-between border-b border-border/60 px-4 py-3 sm:px-5">
									<div class="flex items-center gap-2">
										<Share2 class="size-4 text-primary" aria-hidden="true" />
										<h3 class="text-[14px] font-semibold text-foreground">
											{m.store_share_product({}, { locale })}
										</h3>
									</div>
									<button
										type="button"
										class="grid size-7 cursor-pointer place-items-center rounded-md text-foreground/60 transition-colors hover:bg-secondary hover:text-foreground"
										aria-label={m.store_close_details({}, { locale })}
										onclick={() => {
											shareMenuOpen = false;
										}}
									>
										<X class="size-4" />
									</button>
								</div>

								<div class="space-y-4 p-4 sm:p-5">
									<!-- Shared Item Preview Card -->
									<div class="rounded-lg border border-border/60 bg-background/70 p-3">
										<div class="flex items-start gap-3">
											<div class="shrink-0 pt-0.5">
												<AppLogo {app} {locale} size={34} framed={false} decorative />
											</div>
											<div class="min-w-0 flex-1 space-y-1">
												<p class="text-[13.5px] font-semibold leading-snug text-foreground break-words" dir="auto">
													{sharePayload.title}
												</p>
												{#if sharePayload.priceText || sharePayload.durationText}
													<div class="flex flex-wrap items-center gap-1.5 text-[12px] text-foreground/72 tabular-nums">
														{#if sharePayload.priceText}
															<span class="font-semibold text-foreground" dir="ltr">
																<bdi>{sharePayload.priceText}</bdi>
															</span>
														{/if}
														{#if sharePayload.compareAtText}
															<span class="text-[11px] text-foreground/45 line-through" dir="ltr">
																<bdi>{sharePayload.compareAtText}</bdi>
															</span>
														{/if}
														{#if sharePayload.savingsPercent > 0}
															<Badge variant="success" dir="ltr" class="px-1.5 py-0 text-[10px]">
																-{sharePayload.savingsPercent}%
															</Badge>
														{/if}
														{#if sharePayload.durationText}
															<span class="text-foreground/55">· {sharePayload.durationText}</span>
														{/if}
													</div>
												{/if}
											</div>
										</div>

										<!-- Toggle Exact Plan vs Whole Product -->
										{#if selectedOffer}
											<div class="mt-2.5 grid grid-cols-2 gap-1 rounded-md bg-muted/70 p-1">
												<button
													type="button"
													class={`cursor-pointer rounded px-2 py-1 text-[11.5px] font-medium transition-colors ${
														shareIncludeOffer
															? "bg-card text-foreground shadow-xs"
															: "text-foreground/62 hover:text-foreground"
													}`}
													onclick={() => {
														shareIncludeOffer = true;
													}}
												>
													{locale === "ar" ? "الباقة المحددة الآن" : "Selected plan"}
												</button>
												<button
													type="button"
													class={`cursor-pointer rounded px-2 py-1 text-[11.5px] font-medium transition-colors ${
														!shareIncludeOffer
															? "bg-card text-foreground shadow-xs"
															: "text-foreground/62 hover:text-foreground"
													}`}
													onclick={() => {
														shareIncludeOffer = false;
													}}
												>
													{locale === "ar" ? "صفحة المنتج عامة" : "All product plans"}
												</button>
											</div>
										{/if}

										<!-- Clean Normalized URL + 1-Tap Copy Link -->
										<div class="mt-2.5 flex items-center gap-2 rounded-md border border-border/60 bg-card px-2.5 py-1.5">
											<span
												dir="ltr"
												class="min-w-0 flex-1 break-all font-mono text-[11.5px] leading-snug text-foreground/78 select-all"
											>
												{sharePayload.displayUrl}
											</span>
											<button
												type="button"
												class={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded px-2 py-1 text-[11.5px] font-semibold transition-colors ${
													copiedShareKind === "link"
														? "bg-primary/15 text-primary"
														: "bg-muted text-foreground hover:bg-secondary"
												}`}
												onclick={() => void copySharePayload("link")}
											>
												{#if copiedShareKind === "link"}
													<Check class="size-3.5" aria-hidden="true" />
													<span>{locale === "ar" ? "تم" : "Copied"}</span>
												{:else}
													<span>{locale === "ar" ? "نسخ الرابط" : "Copy link"}</span>
												{/if}
											</button>
										</div>
									</div>

									<!-- Social Platforms Row (Clean Links & Exact Shared Offer) -->
									<div class="grid grid-cols-4 gap-2">
										<a
											href={socialShareLinks.whatsapp}
											target="_blank"
											rel="noopener noreferrer"
											onclick={() => pulseMascot(240)}
											class="group flex flex-col items-center gap-1.5 rounded-lg border border-border/60 bg-background/60 px-2 py-2.5 text-center text-[11.5px] font-medium text-foreground no-underline transition-colors hover:border-primary/40 hover:bg-primary/[0.06]"
										>
											<span class="grid size-8 place-items-center rounded-full bg-[#25D366]/14 text-[#128C7E] dark:text-[#25D366]">
												<svg viewBox="0 0 24 24" class="size-4" fill="currentColor" aria-hidden="true">
													<path d="M12.04 2a9.9 9.9 0 0 0-8.44 15.08L2 22l5.06-1.56A9.92 9.92 0 1 0 12.04 2m5.74 14.07c-.24.68-1.42 1.29-1.97 1.37-.52.08-1.17.11-1.89-.12a17.2 17.2 0 0 1-1.72-.63c-3.03-1.31-5.01-4.38-5.16-4.58-.15-.21-1.23-1.64-1.23-3.13 0-1.48.78-2.21 1.05-2.52.27-.3.6-.38.8-.38h.58c.19 0 .44-.07.69.52.25.6.86 2.1.94 2.25.07.15.12.33.02.54-.1.2-.15.33-.3.51-.15.18-.32.4-.46.53-.15.15-.31.32-.13.62.18.3.8 1.32 1.72 2.14 1.18 1.06 2.18 1.39 2.48 1.54.3.15.48.13.66-.08.18-.2.75-.87.95-1.18.2-.3.4-.25.68-.15.27.1 1.75.83 2.05.98.3.15.5.22.58.35.07.13.07.75-.17 1.43" />
												</svg>
											</span>
											<span>{locale === "ar" ? "واتساب" : "WhatsApp"}</span>
										</a>

										<a
											href={socialShareLinks.telegram}
											target="_blank"
											rel="noopener noreferrer"
											onclick={() => pulseMascot(240)}
											class="group flex flex-col items-center gap-1.5 rounded-lg border border-border/60 bg-background/60 px-2 py-2.5 text-center text-[11.5px] font-medium text-foreground no-underline transition-colors hover:border-primary/40 hover:bg-primary/[0.06]"
										>
											<span class="grid size-8 place-items-center rounded-full bg-[#229ED9]/14 text-[#229ED9]">
												<svg viewBox="0 0 24 24" class="size-4" fill="currentColor" aria-hidden="true">
													<path d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z" />
												</svg>
											</span>
											<span>{locale === "ar" ? "تيليجرام" : "Telegram"}</span>
										</a>

										<a
											href={socialShareLinks.x}
											target="_blank"
											rel="noopener noreferrer"
											onclick={() => pulseMascot(240)}
											class="group flex flex-col items-center gap-1.5 rounded-lg border border-border/60 bg-background/60 px-2 py-2.5 text-center text-[11.5px] font-medium text-foreground no-underline transition-colors hover:border-primary/40 hover:bg-primary/[0.06]"
										>
											<span class="grid size-8 place-items-center rounded-full bg-foreground/10 text-foreground">
												<svg viewBox="0 0 24 24" class="size-3.5" fill="currentColor" aria-hidden="true">
													<path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
												</svg>
											</span>
											<span>X</span>
										</a>

										<a
											href={socialShareLinks.facebook}
											target="_blank"
											rel="noopener noreferrer"
											onclick={() => pulseMascot(240)}
											class="group flex flex-col items-center gap-1.5 rounded-lg border border-border/60 bg-background/60 px-2 py-2.5 text-center text-[11.5px] font-medium text-foreground no-underline transition-colors hover:border-primary/40 hover:bg-primary/[0.06]"
										>
											<span class="grid size-8 place-items-center rounded-full bg-[#1877F2]/14 text-[#1877F2]">
												<svg viewBox="0 0 24 24" class="size-4" fill="currentColor" aria-hidden="true">
													<path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95" />
												</svg>
											</span>
											<span>{locale === "ar" ? "فيسبوك" : "Facebook"}</span>
										</a>
									</div>

									<!-- Structured Text Copy & Native System Share -->
									<div class="flex flex-col gap-2 sm:flex-row">
										<Button
											variant="outline"
											class="flex-1 cursor-pointer justify-center gap-2 text-[12.5px] font-semibold"
											onclick={() => void copySharePayload("message")}
										>
											{#if copiedShareKind === "message"}
												<Check class="size-4 text-primary" aria-hidden="true" />
												<span>{locale === "ar" ? "تم نسخ التفاصيل والرابط" : "Copied invite & link"}</span>
											{:else}
												<span>{locale === "ar" ? "نسخ التفاصيل والرابط" : "Copy plan & link"}</span>
											{/if}
										</Button>

										{#if supportsNativeShare}
											<Button
												variant="default"
												class="flex-1 cursor-pointer justify-center gap-2 text-[12.5px] font-semibold"
												onclick={() => void triggerNativeDeviceShare()}
											>
												<Share2 class="size-4" aria-hidden="true" />
												<span>{locale === "ar" ? "تطبيقات أخرى" : "More apps"}</span>
											</Button>
										{/if}
									</div>
								</div>
							</div>
						</div>
					{/if}
				</div>
			{/if}
	</DialogContent>
</Dialog>
