<script lang="ts">
import { afterNavigate, goto, replaceState } from "$app/navigation";
import { page } from "$app/state";
import type { App } from "@mulverse/catalog";
import {
  calculateOfferTotal,
  clampOrderQuantity,
  getCompareAtSavingsPercent,
  getMaxOrderQuantity,
  getMinOrderQuantity,
  getText,
  isOfferOrderable,
} from "@mulverse/catalog";
import { observeReducedMotion, toast } from "@mulverse/ui";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@mulverse/ui/components/ui/accordion";
import { Button } from "@mulverse/ui/components/ui/button";
import { Badge } from "@mulverse/ui/components/ui/badge";
import { Input } from "@mulverse/ui/components/ui/input";
import { Label } from "@mulverse/ui/components/ui/label";
import { Textarea } from "@mulverse/ui/components/ui/textarea";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Check,
  CircleAlert,
  Info,
  Minus,
  Package,
} from "@mulverse/ui/icons";
import { onDestroy, onMount, tick } from "svelte";
import { cubicOut } from "svelte/easing";
import { fly } from "svelte/transition";
import { getLocalizedStoreHref } from "#lib/i18n.js";
import {
  formatOriginBadge,
  formatStoreBulkTier,
  formatStoreCreditAmount,
  formatStoreDuration,
  formatStorePrice,
  formatStoreSavedBadge,
  formatStoreStock,
  formatStoreWarranty,
  resolveOfferDataOrigin,
} from "#lib/catalog-format.js";
import { findStoreApp, sortOffersByLowestPrice } from "#lib/catalog-helpers.js";
import AppLogo from "#lib/components/app-logo.svelte";
import MarkdownContent from "#lib/components/markdown-content.svelte";
import StoreFooter from "#lib/components/store-footer.svelte";
import StoreHeader from "#lib/components/store-header.svelte";
import WalletMark from "#lib/components/wallet-mark.svelte";
import PaymentMethodSelector from "#lib/features/checkout/payment-method-selector.svelte";
import {
  type CurrencyPriceMatrix,
  getStoreCurrency,
  type StoreDisplayFxRates,
  withOfferDisplayCurrency,
} from "#lib/currency.svelte.js";
import {
  defaultStoreOrderConfig,
  getWalletNumber,
  isPaymentMethodConfigured,
} from "#lib/config/order-config.js";
import {
  getStoreDirection,
  getStoreLocale,
  STORE_LOCALE_CHANGE_EVENT,
  type StoreLocale,
} from "#lib/i18n.js";
import { storeClient } from "#lib/client/store-client.js";
import {
  buildWhatsappOrderUrl,
  evaluateOrderEligibility,
  formatEligibilityReason,
  formatEligibilityStatusTitle,
  formatOrderInquiryMessage,
  formatOrderSummaryMessage,
  formatTransferDetailsText,
  openWhatsappDirect,
} from "#lib/order/order-flow.js";
import { m } from "#lib/paraglide/messages.js";

const config = defaultStoreOrderConfig;
const enabledMethods = config.paymentMethods.filter((method) => method.enabled);

let locale = $state<StoreLocale>(getStoreLocale());
let reducedMotion = $state(false);
let selectedOfferOverride = $state<string | null>(null);
let tierAccordionValue = $state("");
let detailsAccordionValue = $state("");
let quantityOverride = $state<number | null>(null);
let qtyDirection = $state<1 | -1>(1);
let methodOverride = $state<string | null>(null);
let accountHandle = $state("");
let customerNote = $state("");
let copiedKey = $state<string | null>(null);
let copyResetTimer = 0;

let isSubmittingOrder = $state(false);
let signedOrderUrl = $state<string | null>(null);

const appSlug = $derived(page.url.searchParams.get("app"));
const urlOfferId = $derived(page.url.searchParams.get("offer"));
const urlQty = $derived.by(() => {
  const raw = Number.parseInt(page.url.searchParams.get("qty") ?? "1", 10);
  return Number.isFinite(raw) && raw > 0 ? raw : 1;
});
const urlMethodId = $derived.by(() => {
  const fromUrl = page.url.searchParams.get("method");
  if (fromUrl && enabledMethods.some((entry) => entry.id === fromUrl)) {
    return fromUrl;
  }
  return enabledMethods[0]?.id ?? "jeeb";
});

const apps = $derived((page.data.apps as readonly App[] | undefined) ?? []);
const isPreviewMode = $derived(Boolean(page.data.isPreviewMode));
const allowSampleOrders = $derived(Boolean(page.data.allowSampleOrders));
const activeCurrency = $derived(
  getStoreCurrency(page.data.visitorCurrency as string | undefined),
);
const fxRates = $derived(page.data.fxRates as StoreDisplayFxRates | undefined);
const currencyMatrix = $derived(
  page.data.currencyMatrix as CurrencyPriceMatrix | undefined,
);
const app = $derived(appSlug ? findStoreApp(apps, appSlug) : undefined);
const orderedOffers = $derived(
  sortOffersByLowestPrice(app?.subscriptions ?? []),
);
const activeOfferId = $derived(
  selectedOfferOverride ?? urlOfferId ?? orderedOffers[0]?.id,
);
const subscription = $derived(
  orderedOffers.find((entry) => entry.id === activeOfferId) ?? orderedOffers[0],
);
const currencySubscription = $derived(
  subscription && app
    ? withOfferDisplayCurrency({
        appId: app.id,
        offer: subscription,
        targetCurrency: activeCurrency,
        matrix: currencyMatrix,
        fxRates,
      })
    : subscription,
);
const subscriptionIsOrderable = $derived(
  Boolean(app && subscription && isOfferOrderable(app, subscription)),
);

const selectedMethodId = $derived(methodOverride ?? urlMethodId);
const selectedMethod = $derived(
  enabledMethods.find((entry) => entry.id === selectedMethodId) ??
    enabledMethods[0],
);
const selectedMethodConfigured = $derived(
  selectedMethod ? isPaymentMethodConfigured(selectedMethod) : false,
);

const quantityState = $derived.by(() => {
  const desired = quantityOverride ?? urlQty;
  return subscription ? clampOrderQuantity(subscription, desired) : desired;
});

afterNavigate(() => {
  selectedOfferOverride = null;
  quantityOverride = null;
  methodOverride = null;
});

const minQty = $derived(subscription ? getMinOrderQuantity(subscription) : 1);
const maxQty = $derived(
  subscription ? getMaxOrderQuantity(subscription) : undefined,
);
const calculation = $derived(
  currencySubscription &&
    subscriptionIsOrderable &&
    (resolveOfferDataOrigin(currencySubscription) === "confirmed" ||
      (isPreviewMode &&
        resolveOfferDataOrigin(currencySubscription) === "sample"))
    ? calculateOfferTotal(currencySubscription, quantityState)
    : undefined,
);
const displayCurrency = $derived(
  (
    calculation?.currency ?? currencySubscription?.price?.currency
  )?.toUpperCase(),
);
const offerDiscountPercent = $derived(
  currencySubscription ? getCompareAtSavingsPercent(currencySubscription) : 0,
);
const formattedCompareAtTotal = $derived(
  calculation &&
    currencySubscription?.compareAtPrice &&
    offerDiscountPercent > 0
    ? formatMoney(
        currencySubscription.compareAtPrice.amount * calculation.quantity,
        currencySubscription.compareAtPrice.currency,
      )
    : undefined,
);
const eligibility = $derived(
  evaluateOrderEligibility({
    app,
    offer: subscription,
    method: selectedMethod,
    config,
    allowSampleOrders,
  }),
);
const hasOrderablePrice = $derived(
  Boolean(
    calculation &&
      (eligibility.isOfferConfirmed ||
        (allowSampleOrders && eligibility.offerOrigin === "sample")),
  ),
);
const primaryBlockReasonKey = $derived(eligibility.blockReasons[0]);
const primaryBlockTitle = $derived(
  primaryBlockReasonKey
    ? formatEligibilityStatusTitle(primaryBlockReasonKey, locale)
    : null,
);
// Never display unconfirmed warranties
const formattedWarranty = $derived(
  eligibility.isOfferConfirmed
    ? formatStoreWarranty(subscription?.warranty, locale)
    : undefined,
);
const formattedDuration = $derived(
  formatStoreDuration(subscription?.duration, locale),
);
const showSeparateDuration = $derived(
  Boolean(
    formattedDuration &&
      subscription &&
      !localized(subscription.name).includes(formattedDuration),
  ),
);
const selectedStockInfo = $derived(
  subscription ? formatStoreStock(subscription, locale) : undefined,
);
const planDetailAttributes = $derived.by(() => {
  const attrs = [
    ...(subscription?.attributes ?? []),
    ...(app?.attributes ?? []),
  ];
  const seen = new Set<string>();
  return attrs.filter((attr) => {
    if (attr.id === "category" || attr.id === "data-mode") return false;
    if (seen.has(attr.id)) return false;
    seen.add(attr.id);
    return true;
  });
});
const transferDetailsText = $derived(
  formatTransferDetailsText({
    method: selectedMethod,
    calculation,
    isOfferConfirmed: eligibility.isOfferConfirmed,
    allowSampleOrders,
    locale,
  }),
);
const activeOrderUrl = $derived(
  signedOrderUrl ??
    (app && subscription && typeof window !== "undefined"
      ? `${window.location.origin}${getLocalizedStoreHref(`/order?a=${encodeURIComponent(app.slug)}&o=${encodeURIComponent(subscription.id)}&q=${quantityState}&c=${displayCurrency ?? activeCurrency}`, locale)}`
      : undefined),
);
const checkoutShareUrl = $derived.by(() => {
  if (!app || !subscription) return undefined;
  const origin =
    (page.data.siteOrigin as string | undefined) ??
    (typeof window !== "undefined" ? window.location.origin : "");
  if (!origin) return undefined;
  const cleanOrigin = origin.replace(/\/+$/, "");
  const params = new URLSearchParams({
    app: app.slug,
    offer: subscription.id,
  });
  if (quantityState > 1) params.set("qty", String(quantityState));
  return `${cleanOrigin}${getLocalizedStoreHref(`/checkout?${params.toString()}`, locale)}`;
});
const whatsappMessage = $derived(
  app && (currencySubscription ?? subscription)
    ? formatOrderSummaryMessage({
        app,
        offer: (currencySubscription ?? subscription)!,
        calculation,
        quantity: quantityState,
        method: selectedMethod,
        accountHandle,
        note: customerNote,
        orderUrl: activeOrderUrl,
        allowSampleOrders,
        locale,
        config,
      })
    : "",
);
const whatsappInquiryMessage = $derived(
  app && subscription
    ? formatOrderInquiryMessage({
        app,
        offer: subscription,
        quantity: quantityState,
        method: selectedMethod,
        accountHandle,
        note: customerNote,
        inquiryUrl: checkoutShareUrl,
        locale,
        config,
      })
    : "",
);
const whatsappOrderUrl = $derived(
  eligibility.canSubmitFinancialOrder
    ? buildWhatsappOrderUrl(config.whatsapp.phoneE164, whatsappMessage)
    : null,
);
const whatsappInquiryUrl = $derived(
  eligibility.canInquireOnWhatsapp
    ? buildWhatsappOrderUrl(config.whatsapp.phoneE164, whatsappInquiryMessage)
    : null,
);
onMount(() => {
  const updateLocale = () => {
    locale = getStoreLocale();
  };
  const stopMotionObserver = observeReducedMotion((reduced) => {
    reducedMotion = reduced;
  });
  window.addEventListener(STORE_LOCALE_CHANGE_EVENT, updateLocale);

  return () => {
    stopMotionObserver();
    window.removeEventListener(STORE_LOCALE_CHANGE_EVENT, updateLocale);
    window.clearTimeout(copyResetTimer);
  };
});

$effect(() => {
  if (typeof window === "undefined" || !app || !subscription) {
    signedOrderUrl = null;
    return;
  }
  const appSlugVal = app.slug;
  const offerIdVal = subscription.id;
  const qtyVal = quantityState;
  const curVal = displayCurrency ?? activeCurrency;
  const controller = new AbortController();
  const timer = window.setTimeout(() => {
    void storeClient
      .createSignedOrderLink(
        {
          app: appSlugVal,
          offer: offerIdVal,
          qty: qtyVal,
          currency: curVal,
        },
        { signal: controller.signal },
      )
      .then((data) => {
        if (!controller.signal.aborted && data?.url) {
          signedOrderUrl = data.url;
        }
      })
      .catch(() => {});
  }, 60);
  return () => {
    window.clearTimeout(timer);
    controller.abort();
  };
});

onDestroy(() => {
  if (typeof window !== "undefined") {
    window.clearTimeout(copyResetTimer);
  }
});

function syncUrlQuery(
  nextOfferId?: string,
  nextQty?: number,
  nextMethodId?: string,
): void {
  if (typeof window === "undefined" || !app) return;
  const url = new URL(window.location.href);
  url.searchParams.set("app", app.slug);
  if (nextOfferId) url.searchParams.set("offer", nextOfferId);
  if (nextQty !== undefined) {
    if (nextQty > 1) url.searchParams.set("qty", String(nextQty));
    else url.searchParams.delete("qty");
  }
  url.searchParams.set("method", nextMethodId ?? selectedMethodId);
  void tick().then(() => {
    replaceState(`${url.pathname}${url.search}`, {});
  });
}

function resetCheckoutAfterDispatch(): void {
  accountHandle = "";
  customerNote = "";
  quantityOverride = null;
}

async function openWhatsappOrder(): Promise<void> {
  if (
    isSubmittingOrder ||
    !app ||
    !currencySubscription ||
    !eligibility.canSubmitFinancialOrder
  ) {
    return;
  }

  isSubmittingOrder = true;
  try {
    let finalOrderUrl = signedOrderUrl ?? activeOrderUrl;
    if (!signedOrderUrl) {
      const signed = await storeClient
        .createSignedOrderLink({
          app: app.slug,
          offer: currencySubscription.id,
          qty: quantityState,
          currency: displayCurrency ?? activeCurrency,
        })
        .catch(() => null);
      if (signed?.url) {
        finalOrderUrl = signed.url;
        signedOrderUrl = signed.url;
      }
    }

    const finalMessage = formatOrderSummaryMessage({
      app,
      offer: currencySubscription,
      quantity: quantityState,
      calculation,
      method: selectedMethod,
      accountHandle,
      note: customerNote,
      orderUrl: finalOrderUrl,
      allowSampleOrders: isPreviewMode && allowSampleOrders,
      locale,
      config,
    });

    toast.success(m.checkout_order_ready_to_whatsapp({}, { locale }));

    resetCheckoutAfterDispatch();

    openWhatsappDirect(config.whatsapp.phoneE164, finalMessage);
  } finally {
    isSubmittingOrder = false;
  }
}

function handleWhatsappInquiryClick(event: MouseEvent): void {
  if (!whatsappInquiryMessage) return;
  event.preventDefault();
  openWhatsappDirect(config.whatsapp.phoneE164, whatsappInquiryMessage);
}

function switchOffer(offerId: string): void {
  const target = app?.subscriptions.find((entry) => entry.id === offerId);
  if (!target) return;
  selectedOfferOverride = offerId;
  tierAccordionValue = "";
  detailsAccordionValue = "";
  const clamped = clampOrderQuantity(target, quantityState);
  qtyDirection = 1;
  quantityOverride = clamped;
  syncUrlQuery(offerId, clamped);
}

function adjustQuantity(delta: number): void {
  if (!subscription) return;
  const clamped = clampOrderQuantity(subscription, quantityState + delta);
  if (clamped === quantityState) return;
  qtyDirection = delta > 0 ? 1 : -1;
  quantityOverride = clamped;
  syncUrlQuery(subscription.id, clamped);
}

function setTargetQuantity(targetQty: number): void {
  if (!subscription) return;
  const clamped = clampOrderQuantity(subscription, targetQty);
  qtyDirection = clamped >= quantityState ? 1 : -1;
  quantityOverride = clamped;
  syncUrlQuery(subscription.id, clamped);
}

function selectMethod(methodId: string): void {
  if (methodId === selectedMethodId) return;
  methodOverride = methodId;
  syncUrlQuery(subscription?.id, quantityState, methodId);
}

async function copyText(
  key: string,
  text: string,
  successMessage: string,
): Promise<void> {
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    copiedKey = key;
    toast.success(successMessage);
    window.clearTimeout(copyResetTimer);
    copyResetTimer = window.setTimeout(() => {
      if (copiedKey === key) copiedKey = null;
    }, 2000);
  } catch {
    toast.error(m.checkout_copy_failed({}, { locale }));
  }
}

function localized(value: Parameters<typeof getText>[0]): string {
  return getText(value, locale);
}

function formatMoney(amount: number, currency: string): string {
  return (
    formatStorePrice({ amount, currency }, locale) ?? `${amount} ${currency}`
  );
}

function formatTotalParts(
  amount: number,
  currency: string,
): { numberText: string; unitText: string | null } {
  const upper = currency.trim().toUpperCase();
  if (upper === "YER" || upper === "SAR") {
    const isWhole = Number.isInteger(amount);
    return {
      numberText: new Intl.NumberFormat("en-US", {
        minimumFractionDigits: isWhole ? 0 : 2,
        maximumFractionDigits: isWhole ? 0 : 2,
      }).format(amount),
      unitText:
        upper === "YER"
          ? m.store_currency_yer_short({}, { locale })
          : m.store_currency_sar_short({}, { locale }),
    };
  }
  return {
    numberText: formatMoney(amount, currency),
    unitText: null,
  };
}

function formatCopyAmount(amount: number): string {
  return Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
}

function originStatusClasses(): string {
  if (eligibility.isOfferConfirmed) {
    return "text-primary";
  }
  if (eligibility.offerOrigin === "reference") {
    return "text-foreground";
  }
  return "text-foreground/58";
}
</script>

<div
	class="order-desk flex min-h-dvh flex-col bg-transparent text-foreground"
	lang={locale}
	dir={getStoreDirection(locale)}
>
	<StoreHeader />

	<main id="main-content" class="mx-auto w-full flex-1 pb-20 pt-[calc(var(--store-header-height)+1.75rem)] [max-width:min(92rem,calc(100%_-_2_*_var(--layout-margin)))] sm:pt-[calc(var(--store-header-height)+2.5rem)]">
		<div class="mx-auto w-full max-w-[74rem]">
			<!-- 1. Clean Checkout Header (Catalog Back) -->
			<header class="flex flex-wrap items-center justify-between gap-4 border-b border-border/50 pb-4">
				<div class="flex flex-wrap items-center gap-3 sm:gap-4">
					<button
						type="button"
						class="inline-flex cursor-pointer items-center gap-2 rounded-full border border-border/70 bg-background/50 px-3.5 py-2 text-[13px] font-medium text-foreground backdrop-blur-md transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
						onclick={() => goto(getLocalizedStoreHref("/catalog", locale))}
					>
						<ArrowRight class="size-3.5 bg-transparent rotate-180 rtl:rotate-0" aria-hidden="true" />
						<span>{m.store_nav_apps({}, { locale })}</span>
					</button>
				</div>
			</header>

			{#if app && subscription}
				<!-- 2. Two-Wing Architectural Order Desk Grid -->
				<div class="mt-7 grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
					<!-- START WING (7 cols): Product Configuration · Quantity · Local Transfer Wallets · Optional Notes -->
					<div class="space-y-8 lg:col-span-7">
						<!-- A. Product & Plan Identity + Inline Switcher + Quantity -->
						<section class="space-y-6">
							<div class="flex items-start justify-between gap-4">
								<div class="flex min-w-0 items-center gap-4 sm:gap-5">
									<div class="shrink-0">
										<AppLogo {app} {locale} size={52} framed={false} decorative />
									</div>
									<div class="min-w-0">
										<div class="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
											<h1 class="truncate text-[1.45rem] font-bold tracking-[-0.025em] text-foreground rtl:tracking-normal sm:text-[1.75rem]" dir="auto">
												{localized(app.name)}
											</h1>
											{#if !isPreviewMode && !eligibility.isOfferConfirmed}
												<span class={`text-[12px] font-semibold ${originStatusClasses()}`}>
													{formatOriginBadge(eligibility.offerOrigin, locale)}
												</span>
											{/if}
										</div>
										<p class="mt-0.5 text-[15px] font-medium text-foreground/82" dir={getStoreDirection(locale)}>
											{localized(subscription.name)}
										</p>

										{#if showSeparateDuration || formattedWarranty}
											<div class="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-foreground/65">
												{#if showSeparateDuration}
													<span class="font-medium">{formattedDuration}</span>
												{/if}
												{#if showSeparateDuration && formattedWarranty}
													<span class="text-foreground/22" aria-hidden="true">·</span>
												{/if}
												{#if formattedWarranty}
													<span class="inline-flex items-center gap-1 font-medium text-primary">
														<BadgeCheck class="size-3.75 shrink-0 bg-transparent" aria-hidden="true" />
														<span>{formattedWarranty}</span>
													</span>
												{/if}
											</div>
										{/if}
									</div>
								</div>
							</div>

							<!-- Matching Frosted Accordions right at the Top: (1) Switch Tier + (2) Full Subscription Details & Availability -->
							<div class="space-y-2.5">
								{#if orderedOffers.length > 1}
									<section class="rounded-2xl border border-border/70 bg-card/70 px-4 shadow-sm backdrop-blur-xl" data-checkout-tier-accordion>
										<Accordion type="single" bind:value={tierAccordionValue}>
											<AccordionItem value="switch-plan" class="border-b-0">
												<AccordionTrigger class="w-full py-3.5 text-[13.5px] font-semibold text-foreground hover:text-foreground hover:no-underline">
													<span class="flex flex-wrap items-center gap-2">
														<span>
															{m.checkout_switch_plan_for({}, { locale })}
															{" "}<bdi dir="auto">{localized(app.name)}</bdi>
														</span>
														<span class="rounded-full bg-foreground/[0.07] px-2 py-0.5 font-mono text-[11px] font-semibold text-foreground/70">
															{orderedOffers.length}
														</span>
													</span>
												</AccordionTrigger>
												<AccordionContent class="pb-5">
													<div class="grid grid-cols-1 gap-2">
														{#each orderedOffers as candidate (candidate.id)}
															{@const isSelected = candidate.id === subscription.id}
															{@const candidateOrigin = resolveOfferDataOrigin(candidate)}
															{@const showCandidatePrice =
																candidate.price !== undefined &&
																(candidateOrigin === "confirmed" ||
																	(isPreviewMode && candidateOrigin === "sample"))}
															{@const candidateCurrencyPrice =
																showCandidatePrice && app
																	? withOfferDisplayCurrency({
																			appId: app.id,
																			offer: candidate,
																			targetCurrency: activeCurrency,
																			matrix: currencyMatrix,
																			fxRates,
																		}).price
																	: candidate.price}
															{@const priceLabel = showCandidatePrice
																? formatStorePrice(candidateCurrencyPrice, locale)
																: undefined}
															{@const candidateSupplier = candidate.attributes?.find((a) => a.id === "supplier-code")}
															{@const candidateSupplierCode = candidateSupplier ? localized(candidateSupplier.value) : undefined}
															<button
																type="button"
																aria-pressed={isSelected}
																onclick={() => switchOffer(candidate.id)}
																class={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-start text-[13px] transition-all duration-200 focus-visible:outline-2 focus-visible:outline-ring ${
																	isSelected
																		? "border-foreground bg-foreground font-semibold text-background shadow-sm"
																		: "rounded-lg border border-border/70 bg-background/40 font-medium text-foreground/84 backdrop-blur hover:bg-accent hover:text-foreground"
																}`}
															>
																<span class="min-w-0 flex-1 leading-snug">
																	<span class="block" dir={getStoreDirection(locale)}>
																		{localized(candidate.name)}
																	</span>
																	{#if candidateSupplierCode}
																		<span dir="ltr" class="mt-0.5 block font-mono text-[10.5px] opacity-65">
																			{candidateSupplierCode}
																		</span>
																	{/if}
																</span>
																{#if priceLabel}
																	<span dir="ltr" class="tabular-nums lining-nums shrink-0 whitespace-nowrap font-semibold opacity-90">
																		{priceLabel}
																	</span>
																{/if}
															</button>
														{/each}
													</div>
												</AccordionContent>
											</AccordionItem>
										</Accordion>
									</section>
								{/if}

								<section class="rounded-2xl border border-border/70 bg-card/70 px-4 shadow-sm backdrop-blur-xl" data-checkout-plan-details-accordion>
									<Accordion type="single" bind:value={detailsAccordionValue}>
										<AccordionItem value="plan-details" class="border-b-0">
											<AccordionTrigger
												data-checkout-plan-details-toggle
												class="w-full py-3.5 text-[13.5px] font-semibold text-foreground hover:text-foreground hover:no-underline"
											>
												<span class="flex flex-wrap items-center gap-x-2 gap-y-0.5">
													<span>
														{m.checkout_subscription_details({}, { locale })}
													</span>
													<span class="text-[11.5px] font-normal text-foreground/52">
														· {m.checkout_availability_activation({}, { locale })}
													</span>
												</span>
											</AccordionTrigger>
											<AccordionContent data-checkout-plan-details-panel class="space-y-4 pb-5">
												<dl class="grid grid-cols-1 gap-x-6 gap-y-3 border-b border-border/50 pb-4 text-[13px] sm:grid-cols-2">
													{#if formattedDuration}
														<div>
															<dt class="text-[11.5px] font-medium text-foreground/55">{m.checkout_duration({}, { locale })}</dt>
															<dd class="mt-0.5 font-semibold text-foreground">{formattedDuration}</dd>
														</div>
													{/if}
													{#if formattedWarranty}
														<div>
															<dt class="text-[11.5px] font-medium text-foreground/55">{m.checkout_warranty({}, { locale })}</dt>
															<dd class="mt-0.5 inline-flex items-center gap-1 font-semibold text-primary">
																<BadgeCheck class="size-3.5 shrink-0 bg-transparent" aria-hidden="true" />
																<span>{formattedWarranty}</span>
															</dd>
														</div>
													{/if}
													{#if selectedStockInfo}
														<div>
															<dt class="text-[11.5px] font-medium text-foreground/55">
																{m.checkout_availability({}, { locale })}
															</dt>
															<dd
																class={`mt-0.5 inline-flex items-center gap-1.5 font-semibold ${
																	selectedStockInfo.state === "out-of-stock"
																		? "text-destructive"
																		: selectedStockInfo.state === "low-stock"
																			? "text-primary"
																			: "text-primary"
																}`}
															>
																{#if selectedStockInfo.state === "low-stock" || selectedStockInfo.state === "out-of-stock"}
																	<CircleAlert class="size-3.5 shrink-0 bg-transparent" aria-hidden="true" />
																{:else}
																	<Package class="size-3.5 shrink-0 bg-transparent" aria-hidden="true" />
																{/if}
																<span>{selectedStockInfo.label}</span>
															</dd>
														</div>
													{/if}
													{#each planDetailAttributes as attr (attr.id)}
														<div class="sm:col-span-2">
															<dt class="text-[11.5px] font-medium text-foreground/55">{localized(attr.label)}</dt>
															<dd class="mt-0.5 font-medium text-foreground" dir="auto">{localized(attr.value)}</dd>
														</div>
													{/each}
												</dl>

												{#if subscription.description || app.description}
													<p class="text-[13px] leading-[1.65] text-foreground/78" dir="auto">
														{localized(subscription.description ?? app.description)}
													</p>
												{/if}

												{#if subscription.features?.length}
													<ul class="space-y-2">
														{#each subscription.features as feature}
															<li class="flex items-start gap-2 text-[13px] leading-[1.55] text-foreground/86">
																<Check class="mt-0.5 size-3.5 shrink-0 bg-transparent text-primary" aria-hidden="true" />
																<span dir="auto">{localized(feature)}</span>
															</li>
														{/each}
													</ul>
												{/if}

												{#if subscription.details || subscription.fulfillment || subscription.terms || app.details}
													<div class="space-y-2.5 border-t border-border/50 pt-3.5 text-[12.5px] leading-[1.65] text-foreground/74">
														<p class="text-[12.5px] font-semibold text-foreground">
															{m.checkout_how_to_activate({}, { locale })}
														</p>
														{#if subscription.details}
															<MarkdownContent content={subscription.details} {locale} hideFirstHeading />
														{:else if subscription.fulfillment}
															<ul class="space-y-1 text-foreground/80">
																{#if subscription.fulfillment.activation}
																	<li>{localized(subscription.fulfillment.activation)}</li>
																{/if}
																{#if subscription.fulfillment.delivery}
																	<li>{localized(subscription.fulfillment.delivery)}</li>
																{/if}
																{#if eligibility.isOfferConfirmed && subscription.fulfillment.compensation}
																	<li>{localized(subscription.fulfillment.compensation)}</li>
																{/if}
															</ul>
														{/if}
														{#if subscription.terms}
															<MarkdownContent content={subscription.terms} {locale} hideFirstHeading />
														{/if}
														{#if app.details}
															<div class={subscription.terms || subscription.details ? "border-t border-border/50 pt-2.5" : ""}>
																<MarkdownContent content={app.details} {locale} hideFirstHeading />
															</div>
														{/if}
													</div>
												{/if}
											</AccordionContent>
										</AccordionItem>
									</Accordion>
								</section>
							</div>

							<!-- Precision Quantity & Bulk Tiers Bar -->
							<div class="border-y border-border/50 py-4">
								<div class="flex flex-wrap items-center justify-between gap-4">
									<div class="flex items-center gap-3.5">
										<span class="text-[13.5px] font-semibold text-foreground">
											{m.checkout_quantity({}, { locale })}
										</span>
										<div class="inline-flex items-center rounded-full border border-border/70 bg-background/50 p-1 backdrop-blur-md">
											<button
												type="button"
												disabled={!eligibility.isInStock || quantityState <= minQty}
												onclick={() => adjustQuantity(-1)}
												aria-label={m.store_quantity_decrease({}, { locale })}
												class="grid size-8.5 cursor-pointer place-items-center rounded-full bg-transparent text-foreground transition-colors hover:bg-foreground/[0.08] active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
											>
												<Minus class="size-3.5 bg-transparent" />
											</button>

											<div class="relative grid h-8 min-w-[2.75rem] place-items-center overflow-hidden">
												{#key calculation?.quantity ?? quantityState}
													<span
														class="tabular-nums lining-nums col-start-1 row-start-1 text-[15px] font-bold text-foreground"
														in:fly={{
															y: reducedMotion ? 0 : qtyDirection * 8,
															duration: reducedMotion ? 0 : 170,
															easing: cubicOut,
														}}
													>
														{calculation?.quantity ?? quantityState}
													</span>
												{/key}
											</div>

											<button
												type="button"
												disabled={!eligibility.isInStock || (maxQty !== undefined && quantityState >= maxQty)}
												onclick={() => adjustQuantity(1)}
												aria-label={m.store_quantity_increase({}, { locale })}
												class="grid size-8.5 cursor-pointer place-items-center rounded-full bg-transparent text-foreground transition-colors hover:bg-foreground/[0.08] active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
											>
												<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" class="size-3.5 bg-transparent" aria-hidden="true">
													<path d="M8 3.25v9.5M3.25 8h9.5" />
												</svg>
											</button>
										</div>
									</div>

									<div class="tabular-nums lining-nums flex items-center gap-2 text-[13.5px] text-foreground/70">
										<span>{m.store_unit_price_label({}, { locale })}:</span>
										{#if calculation}
											<span dir="ltr" class="font-semibold text-foreground">
												<bdi>{formatMoney(calculation.unitPrice, calculation.currency)}</bdi>
											</span>
										{:else}
											<span class="font-medium text-foreground/62">
												{m.store_price_pending({}, { locale })}
											</span>
										{/if}
									</div>
								</div>

								{#if hasOrderablePrice && subscription.bulkDiscounts?.length}
									<div class="mt-3.5 flex flex-wrap items-center gap-1.5">
										<span class="me-1 text-[12px] font-medium text-foreground/55">
											{m.store_bulk_heading({}, { locale })}:
										</span>
										{#each subscription.bulkDiscounts as tier (tier.minQuantity)}
											{@const activeTier = (calculation?.quantity ?? quantityState) >= tier.minQuantity}
											<button
												type="button"
												disabled={!eligibility.isInStock}
												onclick={() => setTargetQuantity(tier.minQuantity)}
												class={`tabular-nums lining-nums cursor-pointer border px-2.5 py-1 text-[12px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
													activeTier
														? "border-foreground bg-transparent font-semibold text-foreground"
														: "border-border/50 bg-transparent text-foreground/65 hover:border-border hover:text-foreground"
												}`}
											>
												{formatStoreBulkTier(tier, locale)}
											</button>
										{/each}
									</div>
								{:else if subscription.creditValue !== undefined && (maxQty === undefined || maxQty >= 10)}
									<div class="mt-3.5 flex items-center gap-1.5">
										{#each [1, 5, 10] as preset (preset)}
											<button
												type="button"
												disabled={!eligibility.isInStock}
												onclick={() => setTargetQuantity(preset)}
												class={`tabular-nums lining-nums cursor-pointer border px-3 py-1 text-[12px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
													(calculation?.quantity ?? quantityState) === preset
														? "border-foreground bg-transparent text-foreground"
														: "border-border/50 bg-transparent text-foreground/62 hover:border-border hover:text-foreground"
												}`}
											>
												×{preset}
											</button>
										{/each}
									</div>
								{/if}
							</div>
						</section>

						<!-- Architectural 3-Step Order Guide -->
						<section class="space-y-3" aria-label={m.checkout_how_to_order({}, { locale })}>
							<h2 class="text-[14px] font-semibold tracking-[-0.01em] text-foreground/85 rtl:tracking-normal">
								{m.checkout_how_to_order({}, { locale })}
							</h2>
							<ol class="grid grid-cols-1 divide-y divide-border/50 overflow-hidden rounded-2xl border border-border/70 bg-card/70 shadow-sm backdrop-blur-xl sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:rtl:divide-x-reverse">
								<li class="flex items-start gap-2.5 px-4 py-3.5">
									<span class="tabular-nums lining-nums font-mono text-[11px] font-bold text-foreground/45">01</span>
									<span class="text-[12.5px] font-medium leading-snug text-foreground/82">
										{m.checkout_order_step_choose_wallet({}, { locale })}
									</span>
								</li>
								<li class="flex items-start gap-2.5 px-4 py-3.5">
									<span class="tabular-nums lining-nums font-mono text-[11px] font-bold text-foreground/45">02</span>
									<span class="text-[12.5px] font-medium leading-snug text-foreground/82">
										{m.checkout_order_step_attach_receipt({}, { locale })}
									</span>
								</li>
								<li class="flex items-start gap-2.5 px-4 py-3.5">
									<span class="tabular-nums lining-nums font-mono text-[11px] font-bold text-foreground/45">03</span>
									<span class="text-[12.5px] font-medium leading-snug text-foreground/82">
										{m.checkout_order_step_send_whatsapp({}, { locale })}
									</span>
								</li>
							</ol>
						</section>

						<!-- B. Local Transfer Method Console (Official Jaib & Jawali Vector Marks) -->
						<section class="space-y-4">
							<div class="flex items-baseline justify-between gap-3">
								<h2 class="text-[15.5px] font-semibold tracking-[-0.01em] text-foreground rtl:tracking-normal">
									{m.checkout_wallet_heading({}, { locale })}
								</h2>
							</div>

							<PaymentMethodSelector
								methods={enabledMethods}
								selectedMethodId={selectedMethod?.id ?? null}
								{locale}
								onSelect={selectMethod}
							/>

							<!-- Selected Wallet Transfer Fields (Verified account numbers only — never fabricated) -->
							{#if selectedMethod}
								{#key selectedMethod.id}
									<div
										class="space-y-3"
										in:fly={{
											y: reducedMotion ? 0 : 5,
											duration: reducedMotion ? 0 : 180,
											easing: cubicOut,
										}}
									>
										{#if selectedMethodConfigured}
											{@const walletNumber = getWalletNumber(selectedMethod)}
											{@const extraFields = (selectedMethod.fields ?? []).filter(
												(field) => field.id !== "wallet-number" && Boolean(field.value?.trim()),
											)}
											<div 											class="overflow-hidden rounded-2xl border border-border/70 bg-card/70 shadow-sm backdrop-blur-xl">
												<div class="grid grid-cols-1 divide-y divide-border/50 sm:grid-cols-2 sm:divide-x sm:divide-y-0 sm:rtl:divide-x-reverse">
													{#if walletNumber}
														{@const copyId = `${selectedMethod.id}-wallet-number`}
														<div class="flex items-center justify-between gap-2.5 px-4 py-3.5">
															<div class="min-w-0">
																<span class="block text-[11.5px] font-medium text-foreground/55">
																	{localized(selectedMethod.accountLabel)}
																</span>
																<p class="tabular-nums lining-nums mt-0.5 truncate text-[14px] font-bold text-foreground" dir="ltr">
																	{walletNumber}
																</p>
															</div>
															<button
																type="button"
																onclick={() =>
																	void copyText(
																		copyId,
																		walletNumber,
																		m.checkout_copied_toast({ label: localized(selectedMethod.accountLabel) }, { locale }),
																	)}
																class="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-full border border-border/70 bg-background/50 px-3 text-[11.5px] font-semibold text-foreground backdrop-blur-md transition-colors hover:bg-accent"
															>
																{#if copiedKey === copyId}
																	<Check class="size-3 bg-transparent text-primary" aria-hidden="true" />
																	<span>{m.checkout_copied_action({}, { locale })}</span>
																{:else}
																	<span>{m.checkout_copy_action({}, { locale })}</span>
																{/if}
															</button>
														</div>
													{/if}

													{#each extraFields as field (field.id)}
														{@const copyId = `${selectedMethod.id}-${field.id}`}
														{#if field.value}
															<div class="flex items-center justify-between gap-2.5 px-4 py-3.5">
																<div class="min-w-0">
																	<span class="block text-[11.5px] font-medium text-foreground/55">
																		{localized(field.label)}
																	</span>
																	<p class="tabular-nums lining-nums mt-0.5 truncate text-[14px] font-bold text-foreground" dir={field.dir ?? "auto"}>
																		{field.value}
																	</p>
																</div>
																{#if field.copyable}
																	<button
																		type="button"
																		onclick={() => {
																			if (field.value) {
																				void copyText(
																					copyId,
																					field.value,
																					m.checkout_copied_toast({ label: localized(field.label) }, { locale }),
																				);
																			}
																		}}
																		class="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-full border border-border/70 bg-background/50 px-3 text-[11.5px] font-semibold text-foreground backdrop-blur-md transition-colors hover:bg-accent"
																	>
																		{#if copiedKey === copyId}
																			<Check class="size-3 bg-transparent text-primary" aria-hidden="true" />
																			<span>{m.checkout_copied_action({}, { locale })}</span>
																		{:else}
																			<span>{m.checkout_copy_action({}, { locale })}</span>
																		{/if}
																	</button>
																{/if}
															</div>
														{/if}
													{/each}

													{#if calculation && hasOrderablePrice}
														{@const formattedTotal = formatMoney(calculation.total, calculation.currency)}
														{@const upperCurrency = calculation.currency.toUpperCase()}
														<div class="flex items-center justify-between gap-2.5 px-4 py-3.5">
															<div class="min-w-0">
																<span class="block text-[11.5px] font-medium text-foreground/55">
																	{m.checkout_price({}, { locale })}
																</span>
																<p class="tabular-nums lining-nums mt-0.5 truncate text-[14px] font-bold text-foreground">
																	<bdi>{formattedTotal}</bdi>
																	{#if !formattedTotal.toUpperCase().includes(upperCurrency)}
																		{" "}<span class="text-[11.5px] font-semibold text-foreground/58 uppercase">({upperCurrency})</span>
																	{/if}
																</p>
															</div>
															<button
																type="button"
																onclick={() =>
																	void copyText(
																		"transfer-amount",
																		formatCopyAmount(calculation.total),
																		m.checkout_amount_copied_toast({ amount: formattedTotal }, { locale }),
																	)}
																class="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-full border border-border/70 bg-background/50 px-3 text-[11.5px] font-semibold text-foreground backdrop-blur-md transition-colors hover:bg-accent"
															>
																{#if copiedKey === "transfer-amount"}
																	<Check class="size-3 bg-transparent text-primary" aria-hidden="true" />
																	<span>{m.checkout_copied_action({}, { locale })}</span>
																{:else}
																	<span>{m.checkout_copy_amount_action({}, { locale })}</span>
																{/if}
															</button>
														</div>
													{:else if walletNumber}
														<div class="flex items-center justify-between gap-2.5 px-4 py-3.5">
															<div class="min-w-0">
																<span class="block text-[11.5px] font-medium text-foreground/55">
																	{m.checkout_price({}, { locale })}
																</span>
																<p class="mt-0.5 truncate text-[13px] font-semibold text-foreground/65">
																	{m.store_price_pending({}, { locale })}
																</p>
															</div>
														</div>
													{/if}
												</div>
											</div>
										{:else}
											<p class="flex items-start gap-2.5 border-b border-border/50 pb-4 text-[13px] leading-relaxed text-foreground/65">
												<Info class="mt-0.5 size-4 shrink-0 text-foreground/55" aria-hidden="true" />
												<span>{m.checkout_block_payment_unconfigured({}, { locale })}</span>
											</p>
										{/if}
									</div>
								{/key}
							{/if}
						</section>

						<!-- C. Optional Activation Account & Note (Frosted disclosure) -->
						<section class="rounded-2xl border border-border/70 bg-card/70 px-4 shadow-sm backdrop-blur-xl">
							<Accordion type="single">
								<AccordionItem value="optional-note" class="border-b-0">
									<AccordionTrigger class="w-full py-3.5 text-[13.5px] font-semibold text-foreground hover:text-foreground hover:no-underline">
										<span class="flex flex-wrap items-center gap-2">
											<span>
												{m.checkout_add_activation_note({}, { locale })}
											</span>
											<span class="rounded-lg border border-border bg-transparent px-2 py-0.5 text-[11px] font-medium text-foreground/72">
												{m.checkout_optional({}, { locale })}
											</span>
										</span>
									</AccordionTrigger>
									<AccordionContent class="grid grid-cols-1 gap-4 pb-5 sm:grid-cols-2">
										<div class="space-y-1.5">
											<Label for="checkout-account-handle" class="text-[12.5px] font-medium text-foreground/70">
												{m.checkout_account_label({}, { locale })}
											</Label>
											<Input
												id="checkout-account-handle"
												bind:value={accountHandle}
												maxlength={160}
												placeholder={m.checkout_account_placeholder({}, { locale })}
												class="h-11 rounded-xl border-border bg-transparent text-sm backdrop-blur-sm shadow-none focus-visible:ring-2 focus-visible:ring-ring"
											/>
										</div>

										<div class="space-y-1.5">
											<Label for="checkout-customer-note" class="text-[12.5px] font-medium text-foreground/70">
												{m.checkout_note_label({}, { locale })}
											</Label>
											<Textarea
												id="checkout-customer-note"
												bind:value={customerNote}
												rows={1}
												maxlength={500}
												placeholder={m.checkout_note_placeholder({}, { locale })}
												class="min-h-11 rounded-xl border-border bg-transparent text-sm backdrop-blur-sm shadow-none focus-visible:ring-2 focus-visible:ring-ring"
											/>
										</div>
									</AccordionContent>
								</AccordionItem>
							</Accordion>
						</section>
					</div>

					<!-- END WING (5 cols, sticky): Sculptural Frosted-Glass Summary Card & Action Console -->
					<aside class="lg:sticky lg:top-[calc(var(--store-header-height)+1.5rem)] lg:col-span-5">
						<div class="relative overflow-hidden rounded-[1.75rem] border border-border/80 bg-card/80 p-6 shadow-lg backdrop-blur-xl sm:p-7">

							<!-- Balanced Product + Plan Identity Strip (Pure Transparent Logo) -->
							<div class="relative flex items-center gap-3.5 border-b border-border/50 pb-4">
								<div class="shrink-0 bg-transparent">
									<AppLogo {app} {locale} size={42} framed={false} decorative />
								</div>
								<div class="min-w-0 flex-1">
									<div class="flex items-center justify-between gap-2">
										<p class="truncate text-[15px] font-bold tracking-[-0.015em] text-foreground rtl:tracking-normal" dir="auto">
											{localized(app.name)}
										</p>
										{#if showSeparateDuration}
											<span class="shrink-0 rounded-full border border-border/70 bg-background/50 px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-foreground/70 backdrop-blur-md">
												{formattedDuration}
											</span>
										{/if}
									</div>
									<p class="mt-0.5 truncate text-[13px] font-medium text-foreground/72" dir={getStoreDirection(locale)}>
										{localized(subscription.name)}
									</p>
								</div>
							</div>

							<!-- Concise Summary Rows -->
							<dl class="relative mt-1 divide-y divide-border/50 text-[13.5px]">
								{#if formattedWarranty}
									<div class="flex items-center justify-between gap-4 py-3.5">
										<dt class="text-foreground/60">{m.checkout_warranty({}, { locale })}</dt>
										<dd class="inline-flex items-center gap-1 font-medium text-primary">
											<BadgeCheck class="size-3.5 shrink-0 bg-transparent" aria-hidden="true" />
											<span>{formattedWarranty}</span>
										</dd>
									</div>
								{/if}

								<div class="flex items-center justify-between gap-4 py-3.5">
									<dt class="text-foreground/60">{m.checkout_quantity({}, { locale })}</dt>
									<dd class="tabular-nums lining-nums flex items-center gap-2 font-semibold text-foreground">
										<span>×{calculation?.quantity ?? quantityState}</span>
										{#if calculation && calculation.quantity > 1}
											<span class="text-[12px] font-normal text-foreground/58">
												(<bdi>{formatMoney(calculation.unitPrice, calculation.currency)}</bdi>)
											</span>
										{/if}
										{#if calculation && calculation.bonusUnits > 0}
											<span class="text-[12px] text-foreground">
												+{calculation.bonusUnits}
											</span>
										{/if}
									</dd>
								</div>

								{#if calculation && calculation.discountAmount > 0}
									<div class="flex items-center justify-between gap-4 py-3.5">
										<dt class="text-foreground/60">{m.store_bulk_heading({}, { locale })}</dt>
										<dd class="tabular-nums lining-nums font-semibold text-primary">
											<bdi>{formatStoreSavedBadge(
												formatMoney(calculation.discountAmount, calculation.currency),
												locale,
											)}</bdi>
										</dd>
									</div>
								{/if}

								{#if selectedMethod}
									<div class="flex items-center justify-between gap-4 py-3.5">
										<dt class="text-foreground/60">{m.checkout_step_transfer({}, { locale })}</dt>
										<dd data-summary-wallet class="inline-flex items-center gap-2 font-semibold text-foreground ltr:flex-row-reverse">
											<span>{localized(selectedMethod.name)}</span>
											<WalletMark methodId={selectedMethod.id} size={18} class="bg-transparent" />
										</dd>
									</div>
								{/if}
							</dl>

							<!-- Monumental Final Total + Currency -->
							<div class="relative mt-2 flex items-end justify-between gap-4 border-t border-border pt-4">
								<div>
									<span class="block text-[13px] font-semibold text-foreground/78">
										{m.checkout_price({}, { locale })}
									</span>
									{#if displayCurrency}
										<span class="mt-0.5 inline-block font-mono text-[11px] font-semibold tracking-wide text-foreground/52 uppercase">
											{displayCurrency}
										</span>
									{/if}
								</div>

								<div class="relative overflow-hidden text-end">
									{#if calculation}
										{@const totalParts = formatTotalParts(calculation.total, calculation.currency)}
										{#if formattedCompareAtTotal && offerDiscountPercent > 0}
											<div class="tabular-nums lining-nums mb-1 flex items-center justify-end gap-1.5">
												<span dir="ltr" class="text-[12.5px] font-medium text-foreground/45 line-through">
													<bdi>{formattedCompareAtTotal}</bdi>
												</span>
												<Badge
													variant="success"
													dir="ltr"
													class="px-1.5 py-[0.1875rem] font-mono text-[10.5px] tabular-nums lining-nums"
												>
													-{offerDiscountPercent}%
												</Badge>
											</div>
										{/if}
										{#key calculation.total}
											<div
												class="flex items-baseline gap-1.5 font-bold leading-none text-foreground"
												in:fly={{
													y: reducedMotion ? 0 : qtyDirection * 8,
													duration: reducedMotion ? 0 : 190,
													easing: cubicOut,
												}}
											>
												<span dir="ltr" class="tabular-nums lining-nums text-[2rem] tracking-[-0.03em] sm:text-[2.25rem]">
													{totalParts.numberText}
												</span>
												{#if totalParts.unitText}
													<span class="text-[0.95rem] font-semibold text-foreground/72">
														{totalParts.unitText}
													</span>
												{/if}
											</div>
										{/key}
									{:else}
										<div class="text-[15px] font-semibold text-foreground/72">
											{m.store_price_pending({}, { locale })}
										</div>
									{/if}
								</div>
							</div>

							<!-- Dispatch Console: Primary Submit via WhatsApp + Independent Inquiry -->
							<div class="relative mt-6 space-y-2.5">
								{#if eligibility.canSubmitFinancialOrder && whatsappOrderUrl}
									<Button
										type="button"
										data-checkout-submit-order
										disabled={isSubmittingOrder}
										onclick={() => void openWhatsappOrder()}
										class="mulverse-ink-pill group h-12 w-full cursor-pointer rounded-full border border-foreground bg-foreground text-[14px] font-semibold text-background shadow-none hover:bg-foreground disabled:cursor-wait disabled:opacity-75"
									>
										<svg viewBox="0 0 24 24" fill="currentColor" class="me-2 size-4.5 shrink-0 bg-transparent" aria-hidden="true">
											<path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm5.82 14.02c-.25.7-1.45 1.34-2.01 1.42-.52.08-1.18.11-1.9-.12-.44-.14-1-.33-1.72-.64-3.03-1.31-5.01-4.37-5.16-4.57-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.52.28-.3.6-.38.8-.38h.58c.19 0 .44-.07.69.52.25.6.86 2.1.94 2.25.07.15.12.33.02.53-.1.2-.15.33-.3.5-.15.18-.32.4-.45.53-.15.15-.31.31-.13.62.18.3.8 1.32 1.72 2.14 1.18 1.05 2.18 1.38 2.48 1.53.3.15.48.13.65-.08.18-.2.75-.88.95-1.18.2-.3.4-.25.68-.15.28.1 1.76.83 2.06.98.3.15.5.23.58.35.07.13.07.73-.18 1.43Z" />
										</svg>
										<span>
											{isSubmittingOrder
												? m.checkout_preparing_order({}, { locale })
												: m.checkout_send_order_whatsapp({}, { locale })}
										</span>
										<ArrowUpRight class="ms-1.5 size-4 bg-transparent transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" aria-hidden="true" />
									</Button>

									<p class="pt-0.5 text-[12px] leading-[1.6] text-foreground/65">
										{m.checkout_order_whatsapp_description({}, { locale })}
									</p>
								{:else}
									<!-- Honest Direct-Transfer Blocked Status (Distinct reasons: Stock vs Unconfirmed Price vs Incomplete Transfer Details) -->
									<div class="flex items-start gap-2.5 rounded-xl border border-border bg-transparent px-3.5 py-3 text-[12.5px] leading-[1.55] text-foreground/74 backdrop-blur-sm">
										<CircleAlert class="mt-0.5 size-4 shrink-0 bg-transparent text-primary" aria-hidden="true" />
										<div class="space-y-1">
											<p class="font-semibold text-foreground">
												{primaryBlockTitle ?? m.checkout_whatsapp_send_blocked_cta({}, { locale })}
											</p>
											{#each eligibility.blockReasons as reason (reason)}
												<p class="text-foreground/65">
													{formatEligibilityReason(reason, locale)}
												</p>
											{/each}
										</div>
									</div>

									<button
										type="button"
										disabled
										aria-disabled="true"
										class="inline-flex h-11 w-full cursor-not-allowed items-center justify-center rounded-full border border-border/70 bg-background/50 px-5 text-[13.5px] font-semibold text-foreground/42 opacity-85 backdrop-blur-md"
									>
										<span>
											{!eligibility.isInStock
												? m.store_stock_out({}, { locale })
												: m.checkout_whatsapp_send_cta({}, { locale })}
										</span>
									</button>
								{/if}

								<!-- Independent Secondary Inquiry & Support CTA (No receipt required, transparent glass & icons) -->
								{#if whatsappInquiryUrl}
									<Button
										href={whatsappInquiryUrl}
										target="_blank"
										rel="noopener noreferrer"
										variant="outline"
										onclick={handleWhatsappInquiryClick}
										class={eligibility.canSubmitFinancialOrder
											? "h-10.5 w-full cursor-pointer rounded-full border border-border/70 bg-background/50 text-[13px] font-medium text-foreground/88 shadow-none backdrop-blur-md hover:bg-accent hover:text-foreground"
											: "mulverse-ink-pill group h-12 w-full cursor-pointer rounded-full border border-foreground bg-foreground text-[14.5px] font-semibold text-background shadow-none hover:bg-foreground"}
									>
										<span>{m.checkout_whatsapp_support_cta({}, { locale })}</span>
										<ArrowUpRight class="ms-1.5 size-3.5 bg-transparent rtl:-scale-x-100" aria-hidden="true" />
									</Button>
								{/if}
							</div>
						</div>
					</aside>
				</div>
			{:else}
				<div class="mx-auto mt-14 max-w-xl border-y border-border/50 px-4 py-12 text-center">
					<h1 class="text-xl font-bold text-foreground">
						{m.checkout_offer_missing({}, { locale })}
					</h1>
					<p class="mt-2.5 text-[14px] leading-relaxed text-foreground/68">
						{m.checkout_payment_unavailable_description({}, { locale })}
					</p>
					<div class="mt-7">
						<Button
							class="h-11 cursor-pointer rounded-full px-7 text-[13.5px] font-semibold"
							onclick={() => goto(getLocalizedStoreHref("/catalog", locale))}
						>
							{m.store_explore_full_catalog({}, { locale })}
						</Button>
					</div>
				</div>
			{/if}
		</div>
	</main>

	<StoreFooter {locale} showPlayground={false} />
</div>
