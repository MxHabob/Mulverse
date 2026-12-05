<script lang="ts">
import { afterNavigate, goto, replaceState } from "$app/navigation";
import { page } from "$app/state";
import type { App } from "@mulverse/catalog";
import {
  calculateOfferTotal,
  clampOrderQuantity,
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
  X,
} from "@mulverse/ui/icons";
import { onDestroy, onMount, tick } from "svelte";
import { cubicOut } from "svelte/easing";
import { fly } from "svelte/transition";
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
import { findStoreApp } from "#lib/catalog-helpers.js";
import AppLogo from "#lib/components/app-logo.svelte";
import MarkdownContent from "#lib/components/markdown-content.svelte";
import StoreFooter from "#lib/components/store-footer.svelte";
import StoreHeader from "#lib/components/store-header.svelte";
import WalletMark from "#lib/components/wallet-mark.svelte";
import {
  type CurrencyPriceMatrix,
  getStoreCurrency,
  setStoreCurrency,
  STORE_CURRENCY_OPTIONS,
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
import {
  buildWhatsappOrderUrl,
  evaluateOrderEligibility,
  formatEligibilityReason,
  formatEligibilityStatusTitle,
  formatOrderInquiryMessage,
  formatOrderSummaryMessage,
  formatReceiptFileSize,
  formatTransferDetailsText,
  validateReceiptImageFile,
} from "#lib/order/order-flow.js";
import { m } from "#lib/paraglide/messages.js";

const config = defaultStoreOrderConfig;
const enabledMethods = config.paymentMethods.filter((method) => method.enabled);

let locale = $state<StoreLocale>(getStoreLocale());
let reducedMotion = $state(false);
let selectedOfferOverride = $state<string | null>(null);
let quantityOverride = $state<number | null>(null);
let qtyDirection = $state<1 | -1>(1);
let methodOverride = $state<string | null>(null);
let accountHandle = $state("");
let customerNote = $state("");
let copiedKey = $state<string | null>(null);
let copyResetTimer = 0;

let receiptFile = $state<File | null>(null);
let receiptPreviewUrl = $state<string | null>(null);
let receiptError = $state<string | null>(null);
let isDraggingReceipt = $state(false);
let receiptInputEl = $state<HTMLInputElement | null>(null);
let isMounted = $state(false);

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
  (app?.subscriptions ?? []).toSorted((left, right) => left.order - right.order),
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

let lastNavigatedAppSlug: string | null = null;

afterNavigate(({ to }) => {
  selectedOfferOverride = null;
  quantityOverride = null;
  methodOverride = null;
  const nextSlug = to?.url.searchParams.get("app") ?? null;
  if (lastNavigatedAppSlug !== null && nextSlug !== lastNavigatedAppSlug) {
    removeReceiptFile();
  }
  lastNavigatedAppSlug = nextSlug;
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
  (calculation?.currency ?? currencySubscription?.price?.currency)?.toUpperCase(),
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
        hasReceiptImage: Boolean(receiptFile),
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
const canShareReceiptFiles = $derived.by(() => {
  if (!isMounted || !receiptFile) return false;
  if (
    typeof navigator === "undefined" ||
    typeof navigator.share !== "function" ||
    typeof navigator.canShare !== "function"
  ) {
    return false;
  }
  try {
    return (
      navigator.canShare({ files: [receiptFile], text: whatsappMessage }) ||
      navigator.canShare({ files: [receiptFile] })
    );
  } catch {
    return false;
  }
});

onMount(() => {
  isMounted = true;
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
    revokeReceiptPreview();
  };
});

onDestroy(() => {
  if (typeof window !== "undefined") {
    window.clearTimeout(copyResetTimer);
  }
  revokeReceiptPreview();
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

function revokeReceiptPreview(): void {
  if (receiptPreviewUrl) {
    URL.revokeObjectURL(receiptPreviewUrl);
    receiptPreviewUrl = null;
  }
}

function applyReceiptFile(file: File | null | undefined): void {
  if (!file) return;
  const check = validateReceiptImageFile(file);
  if (!check.valid) {
    receiptError =
      check.reason === "invalid-type"
        ? m.checkout_receipt_invalid_type({}, { locale })
        : m.checkout_receipt_too_large({}, { locale });
    toast.error(receiptError);
    return;
  }
  revokeReceiptPreview();
  receiptError = null;
  receiptFile = file;
  receiptPreviewUrl = URL.createObjectURL(file);
}

function handleReceiptInputChange(event: Event): void {
  const input = event.currentTarget as HTMLInputElement;
  applyReceiptFile(input.files?.[0]);
}

function handleReceiptDrop(event: DragEvent): void {
  event.preventDefault();
  isDraggingReceipt = false;
  applyReceiptFile(event.dataTransfer?.files?.[0]);
}

function removeReceiptFile(): void {
  revokeReceiptPreview();
  receiptFile = null;
  receiptError = null;
  if (receiptInputEl) {
    receiptInputEl.value = "";
  }
}

function handleReceiptImageError(): void {
  revokeReceiptPreview();
  receiptFile = null;
  receiptError = m.checkout_receipt_invalid_type({}, { locale });
  if (receiptInputEl) {
    receiptInputEl.value = "";
  }
  toast.error(receiptError);
}

async function shareReceiptAndOrder(): Promise<void> {
  if (!receiptFile || !canShareReceiptFiles || !app) return;
  try {
    await navigator.share({
      files: [receiptFile],
      title: `${localized(app.name)} — ${m.store_brand({}, { locale })}`,
      text: whatsappMessage,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return;
    }
    toast.error(m.checkout_receipt_share_failed({}, { locale }));
  }
}

function switchOffer(offerId: string): void {
  const target = app?.subscriptions.find((entry) => entry.id === offerId);
  if (!target) return;
  selectedOfferOverride = offerId;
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
          ? locale === "ar"
            ? "ر.ي"
            : "YER"
          : locale === "ar"
            ? "ر.س"
            : "SAR",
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
    return "text-[var(--store-verified)]";
  }
  if (eligibility.offerOrigin === "reference") {
    return "desk-ink-text";
  }
  return "text-foreground/58";
}
</script>

<svelte:head>
	<title>{app ? localized(app.name) : m.checkout_title({}, { locale })} — {m.store_title({}, { locale })}</title>
	<meta name="description" content={m.store_description({}, { locale })} />
	<meta property="og:title" content={`${app ? localized(app.name) : m.checkout_title({}, { locale })} — ${m.store_title({}, { locale })}`} />
	<meta property="og:description" content={m.store_description({}, { locale })} />
</svelte:head>

<div
	class="order-desk flex min-h-dvh flex-col bg-transparent text-foreground"
	lang={locale}
	dir={getStoreDirection(locale)}
>
	<StoreHeader />

	<main id="main-content" class="store-container flex-1 pb-20 pt-[calc(var(--store-header-height)+1.75rem)] sm:pt-[calc(var(--store-header-height)+2.5rem)]">
		<div class="mx-auto w-full max-w-[74rem]">
			<!-- 1. Clean Checkout Header (Catalog Back + Instant Currency Switcher) -->
			<header class="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--store-hairline)] pb-4">
				<div class="flex flex-wrap items-center gap-3 sm:gap-4">
					<button
						type="button"
						class="desk-glass-pill inline-flex cursor-pointer items-center gap-2 rounded-full px-3.5 py-2 text-[13px] font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
						onclick={() => goto("/catalog")}
					>
						<ArrowRight class="size-3.5 bg-transparent rotate-180 rtl:rotate-0" aria-hidden="true" />
						<span>{m.store_nav_apps({}, { locale })}</span>
					</button>
				</div>

				<!-- Instant Checkout Currency Switcher (0ms) -->
				<div
					role="group"
					aria-label={locale === "ar" ? "عملة الدفع" : "Checkout currency"}
					class="inline-flex items-center gap-3.5 border-b border-[var(--store-hairline)] pb-1"
				>
					{#each STORE_CURRENCY_OPTIONS as item (item.code)}
						{@const isCurrent = activeCurrency === item.code}
						<button
							type="button"
							data-checkout-currency={item.code}
							aria-pressed={isCurrent}
							onclick={() => setStoreCurrency(item.code)}
							class={`store-nums cursor-pointer border-b-[1.5px] bg-transparent px-0.5 py-0.5 text-[12.5px] leading-none whitespace-nowrap transition-colors ${
								isCurrent
									? "border-foreground font-semibold text-foreground"
									: "border-transparent font-medium text-foreground/52 hover:text-foreground"
							}`}
						>
							{locale === "ar" ? item.stripLabelAr : item.stripLabelEn}
						</button>
					{/each}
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
										<AppLogo {app} {locale} size={52} framed={false} animated={false} decorative />
									</div>
									<div class="min-w-0">
										<div class="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
											<h1 class="truncate text-[1.45rem] font-bold tracking-[-0.025em] text-foreground rtl:tracking-normal sm:text-[1.75rem]" dir="auto">
												{localized(app.name)}
											</h1>
											{#if !isPreviewMode}
												<span class={`text-[12px] font-semibold ${originStatusClasses()}`}>
													{formatOriginBadge(eligibility.offerOrigin, locale)}
												</span>
											{/if}
										</div>

										<p class="mt-0.5 text-[15px] font-medium text-foreground/82" dir={locale === "ar" ? "rtl" : "ltr"}>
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
													<span class="inline-flex items-center gap-1 font-medium text-[var(--store-verified)]">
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
									<section class="desk-glass-panel rounded-2xl px-4" data-checkout-tier-accordion>
										<Accordion type="single">
											<AccordionItem value="switch-plan" class="border-b-0">
												<AccordionTrigger class="py-3.5 text-[13.5px] font-semibold text-foreground hover:no-underline">
													<span>
														{locale === "ar"
															? `اختيار باقة أو فئة أخرى من ${localized(app.name)} (${orderedOffers.length})`
															: `Switch ${localized(app.name)} plan or tier (${orderedOffers.length})`}
													</span>
												</AccordionTrigger>
												<AccordionContent class="pb-5">
													<div class="flex flex-wrap gap-2">
														{#each orderedOffers as candidate (candidate.id)}
															{@const isSelected = candidate.id === subscription.id}
															{@const creditLabel = formatStoreCreditAmount(candidate.creditValue, locale)}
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
															<button
																type="button"
																aria-pressed={isSelected}
																onclick={() => switchOffer(candidate.id)}
																class={`inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-xl border px-3.5 text-[13px] font-medium transition-all duration-200 focus-visible:outline-2 focus-visible:outline-ring ${
																	isSelected
																		? "border-foreground bg-foreground text-background font-semibold shadow-sm"
																		: "desk-glass-chip text-foreground/78 hover:text-foreground"
																}`}
															>
																<span dir="auto" class="max-w-[14rem] truncate">
																	{creditLabel ?? localized(candidate.name)}
																</span>
																{#if priceLabel}
																	<span dir="ltr" class="store-nums font-semibold opacity-80">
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

								<section class="desk-glass-panel rounded-2xl px-4" data-checkout-plan-details-accordion>
									<Accordion type="single">
										<AccordionItem value="plan-details" class="border-b-0">
											<AccordionTrigger
												data-checkout-plan-details-toggle
												class="py-3.5 text-[13.5px] font-semibold text-foreground hover:no-underline"
											>
												<span>
													{locale === "ar"
														? "تفاصيل الباقة والاشتراك (الحالة وطريقة التفعيل)"
														: "Subscription details (availability & activation guide)"}
												</span>
											</AccordionTrigger>
											<AccordionContent data-checkout-plan-details-panel class="space-y-4 pb-5">
												<dl class="grid grid-cols-1 gap-x-6 gap-y-3 border-b border-[var(--store-hairline)] pb-4 text-[13px] sm:grid-cols-2">
													{#if formattedDuration}
														<div>
															<dt class="text-[11.5px] font-medium text-foreground/55">{m.checkout_duration({}, { locale })}</dt>
															<dd class="mt-0.5 font-semibold text-foreground">{formattedDuration}</dd>
														</div>
													{/if}
													{#if formattedWarranty}
														<div>
															<dt class="text-[11.5px] font-medium text-foreground/55">{m.checkout_warranty({}, { locale })}</dt>
															<dd class="mt-0.5 inline-flex items-center gap-1 font-semibold text-[var(--store-verified)]">
																<BadgeCheck class="size-3.5 shrink-0 bg-transparent" aria-hidden="true" />
																<span>{formattedWarranty}</span>
															</dd>
														</div>
													{/if}
													{#if selectedStockInfo}
														<div>
															<dt class="text-[11.5px] font-medium text-foreground/55">
																{locale === "ar" ? "الحالة والتوفر" : "Availability"}
															</dt>
															<dd
																class={`mt-0.5 inline-flex items-center gap-1.5 font-semibold ${
																	selectedStockInfo.state === "out-of-stock"
																		? "text-destructive"
																		: selectedStockInfo.state === "low-stock"
																			? "text-amber-700 dark:text-amber-300"
																			: "text-[var(--store-verified)]"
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
																<Check class="mt-0.5 size-3.5 shrink-0 bg-transparent text-[var(--store-verified)]" aria-hidden="true" />
																<span dir="auto">{localized(feature)}</span>
															</li>
														{/each}
													</ul>
												{/if}

												{#if subscription.details || subscription.fulfillment || subscription.terms || app.details}
													<div class="space-y-2.5 border-t border-[var(--store-hairline)] pt-3.5 text-[12.5px] leading-[1.65] text-foreground/74">
														<p class="text-[12.5px] font-semibold text-foreground">
															{locale === "ar" ? "طريقة الاستخدام والتفعيل" : "How to Use & Activate"}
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
															<div class={subscription.terms || subscription.details ? "border-t border-[var(--store-hairline)] pt-2.5" : ""}>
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
							<div class="border-y border-[var(--store-hairline)] py-4">
								<div class="flex flex-wrap items-center justify-between gap-4">
									<div class="flex items-center gap-3.5">
										<span class="text-[13.5px] font-semibold text-foreground">
											{m.checkout_quantity({}, { locale })}
										</span>
										<div class="desk-glass-pill inline-flex items-center rounded-full p-1">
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
														class="store-nums col-start-1 row-start-1 text-[15px] font-bold text-foreground"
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

									<div class="store-nums flex items-center gap-2 text-[13.5px] text-foreground/70">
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
												class={`store-nums cursor-pointer border px-2.5 py-1 text-[12px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
													activeTier
														? "border-foreground bg-transparent font-semibold text-foreground"
														: "border-[var(--store-hairline)] bg-transparent text-foreground/65 hover:border-[var(--store-hairline-strong)] hover:text-foreground"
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
												class={`store-nums cursor-pointer border px-3 py-1 text-[12px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
													(calculation?.quantity ?? quantityState) === preset
														? "border-foreground bg-transparent text-foreground"
														: "border-[var(--store-hairline)] bg-transparent text-foreground/62 hover:border-[var(--store-hairline-strong)] hover:text-foreground"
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
						<section class="space-y-3" aria-label={locale === "ar" ? "كيفية الطلب" : "How to order"}>
							<h2 class="text-[14px] font-semibold tracking-[-0.01em] text-foreground/85 rtl:tracking-normal">
								{locale === "ar" ? "كيفية الطلب" : "How to Order"}
							</h2>
							<ol class="desk-glass-panel grid grid-cols-1 divide-y divide-[var(--store-hairline)] overflow-hidden rounded-2xl sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:rtl:divide-x-reverse">
								<li class="flex items-start gap-2.5 px-4 py-3.5">
									<span class="store-nums font-mono text-[11px] font-bold text-foreground/45">01</span>
									<span class="text-[12.5px] font-medium leading-snug text-foreground/82">
										{locale === "ar"
											? "اختر المحفظة وحوّل الإجمالي"
											: "Select a wallet and transfer total"}
									</span>
								</li>
								<li class="flex items-start gap-2.5 px-4 py-3.5">
									<span class="store-nums font-mono text-[11px] font-bold text-foreground/45">02</span>
									<span class="text-[12.5px] font-medium leading-snug text-foreground/82">
										{locale === "ar"
											? "أرفق صورة سند التحويل"
											: "Attach your transfer receipt"}
									</span>
								</li>
								<li class="flex items-start gap-2.5 px-4 py-3.5">
									<span class="store-nums font-mono text-[11px] font-bold text-foreground/45">03</span>
									<span class="text-[12.5px] font-medium leading-snug text-foreground/82">
										{locale === "ar"
											? "أرسل الطلب عبر واتساب للتفعيل"
											: "Send via WhatsApp to activate"}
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

							<div
								role="radiogroup"
								aria-label={m.checkout_wallet_heading({}, { locale })}
								class="desk-glass-panel grid grid-cols-1 overflow-hidden rounded-2xl sm:grid-cols-2 sm:divide-x sm:divide-[var(--store-hairline)] sm:rtl:divide-x-reverse"
							>
								{#each enabledMethods as method (method.id)}
									{@const isSelected = selectedMethod?.id === method.id}
									{@const isConfigured = isPaymentMethodConfigured(method)}
									<button
										type="button"
										role="radio"
										aria-checked={isSelected}
										data-selected={isSelected ? "true" : "false"}
										style={`--wallet-accent:${method.accent};`}
										onclick={() => selectMethod(method.id)}
										class="desk-wallet-tile group relative flex cursor-pointer flex-col justify-between gap-4 border-b border-[var(--store-hairline)] p-5 text-start outline-none transition-[background-color] duration-220 last:border-b-0 sm:border-b-0 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring"
									>
										<!-- Precision Top Wallet Brand Beam -->
										<span
											class="desk-wallet-beam pointer-events-none absolute inset-x-0 top-0 h-[2.5px]"
											aria-hidden="true"
										></span>

										<div class="flex items-center justify-between gap-3">
											<div class="desk-wallet-logo">
												<WalletMark methodId={method.id} size={30} />
											</div>

											<span
												class={`grid size-5 shrink-0 place-items-center rounded-full border transition-all duration-220 ${
													isSelected
														? "desk-wallet-check scale-100"
														: "border-[var(--store-hairline-strong)] bg-transparent group-hover:border-foreground/45"
												}`}
												aria-hidden="true"
											>
												{#if isSelected}
													<Check class="size-3 stroke-[3]" />
												{/if}
											</span>
										</div>

										<div class="space-y-0.5">
											<div class="text-[15px] font-semibold text-foreground">
												{localized(method.name)}
											</div>
											{#if !isConfigured}
												<div class="text-[12.5px] font-medium text-foreground/58">
													{m.checkout_wallet_pending({}, { locale })}
												</div>
											{/if}
										</div>
									</button>
								{/each}
							</div>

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
											<div class="desk-glass-panel overflow-hidden rounded-2xl">
												<div class="grid grid-cols-1 divide-y divide-[var(--store-hairline)] sm:grid-cols-2 sm:divide-x sm:divide-y-0 sm:rtl:divide-x-reverse">
													{#if walletNumber}
														{@const copyId = `${selectedMethod.id}-wallet-number`}
														<div class="flex items-center justify-between gap-2.5 px-4 py-3.5">
															<div class="min-w-0">
																<span class="block text-[11.5px] font-medium text-foreground/55">
																	{localized(selectedMethod.accountLabel)}
																</span>
																<p class="store-nums mt-0.5 truncate text-[14px] font-bold text-foreground" dir="ltr">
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
																class="desk-glass-pill inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-full px-3 text-[11.5px] font-semibold text-foreground"
															>
																{#if copiedKey === copyId}
																	<Check class="size-3 bg-transparent text-[var(--store-verified)]" aria-hidden="true" />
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
																	<p class="store-nums mt-0.5 truncate text-[14px] font-bold text-foreground" dir={field.dir ?? "auto"}>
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
																		class="desk-glass-pill inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-full px-3 text-[11.5px] font-semibold text-foreground"
																	>
																		{#if copiedKey === copyId}
																			<Check class="size-3 bg-transparent text-[var(--store-verified)]" aria-hidden="true" />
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
																<p class="store-nums mt-0.5 truncate text-[14px] font-bold text-foreground">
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
																class="desk-glass-pill inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-full px-3 text-[11.5px] font-semibold text-foreground"
															>
																{#if copiedKey === "transfer-amount"}
																	<Check class="size-3 bg-transparent text-[var(--store-verified)]" aria-hidden="true" />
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

												{#if transferDetailsText}
													<div class="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--store-hairline)] px-4 py-3">
														<p class="text-[12px] text-foreground/60">
															{hasOrderablePrice
																? localized(selectedMethod.shortDescription)
																: m.checkout_transfer_unconfirmed_note({}, { locale })}
														</p>
														<button
															type="button"
															onclick={() => {
																if (transferDetailsText) {
																	void copyText(
																		"transfer-details",
																		transferDetailsText,
																		m.checkout_transfer_details_copied_toast({}, { locale }),
																	);
																}
															}}
															class="desk-glass-pill inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[11.5px] font-semibold text-foreground"
														>
															{#if copiedKey === "transfer-details"}
																<Check class="size-3 bg-transparent text-[var(--store-verified)]" aria-hidden="true" />
																<span>{m.checkout_copied_action({}, { locale })}</span>
															{:else}
																<span>{m.checkout_copy_transfer_details({}, { locale })}</span>
															{/if}
														</button>
													</div>
												{/if}
											</div>
										{:else}
											<p class="flex items-start gap-2.5 border-b border-[var(--store-hairline)] pb-4 text-[13px] leading-relaxed text-foreground/65">
												<Info class="mt-0.5 size-4 shrink-0 text-foreground/55" aria-hidden="true" />
												<span>{m.checkout_block_payment_unconfigured({}, { locale })}</span>
											</p>
										{/if}
									</div>
								{/key}
							{/if}
						</section>

						<!-- C. Receipt Image Picker & Preview (Client-only) -->
						<section class="space-y-3">
							<div class="flex flex-wrap items-center justify-between gap-2">
								<h2 class="text-[15.5px] font-semibold tracking-[-0.01em] text-foreground rtl:tracking-normal">
									{m.checkout_receipt_heading({}, { locale })}
								</h2>
								{#if receiptFile}
									<span class="desk-glass-pill inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-semibold text-[var(--store-verified)]">
										<Check class="size-3 bg-transparent" aria-hidden="true" />
										<span>{locale === "ar" ? "تم إرفاق السند" : "Receipt attached"}</span>
									</span>
								{/if}
							</div>

							<input
								bind:this={receiptInputEl}
								type="file"
								accept="image/*"
								class="sr-only"
								aria-label={m.checkout_receipt_select_cta({}, { locale })}
								onchange={handleReceiptInputChange}
							/>

							{#if receiptFile && receiptPreviewUrl}
								<div class="desk-glass-panel rounded-2xl p-4">
									<div class="overflow-hidden rounded-xl border border-[var(--store-hairline)] bg-transparent">
										<img
											src={receiptPreviewUrl}
											alt={m.checkout_receipt_preview_alt({}, { locale })}
											class="max-h-56 w-full object-contain"
											onerror={handleReceiptImageError}
										/>
									</div>

									<div class="mt-3.5 flex flex-wrap items-center justify-between gap-3">
										<div class="min-w-0">
											<p class="truncate text-[13px] font-semibold text-foreground" dir="auto">
												{receiptFile.name}
											</p>
											<p class="store-nums text-[11.5px] text-foreground/58">
												{formatReceiptFileSize(receiptFile.size, locale)}
											</p>
										</div>

										<div class="flex flex-wrap items-center gap-2">
											<button
												type="button"
												onclick={() => receiptInputEl?.click()}
												class="desk-glass-pill inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold text-foreground"
											>
												<span>{m.checkout_receipt_replace_cta({}, { locale })}</span>
											</button>

											<button
												type="button"
												onclick={removeReceiptFile}
												class="desk-glass-pill inline-flex h-8 cursor-pointer items-center gap-1 rounded-full px-3 text-[12px] font-semibold text-foreground/80 hover:text-foreground"
											>
												<X class="size-3.5 bg-transparent" aria-hidden="true" />
												<span>{m.checkout_receipt_remove_cta({}, { locale })}</span>
											</button>
										</div>
									</div>

									{#if !eligibility.canSubmitFinancialOrder}
										<p class="mt-3 border-t border-[var(--store-hairline)] pt-2.5 text-[12px] leading-relaxed text-foreground/62">
											{m.checkout_receipt_unconfirmed_hint({}, { locale })}
										</p>
									{/if}
								</div>
							{:else}
								<button
									type="button"
									onclick={() => receiptInputEl?.click()}
									ondragover={(event) => {
										event.preventDefault();
										isDraggingReceipt = true;
									}}
									ondragleave={() => {
										isDraggingReceipt = false;
									}}
									ondrop={handleReceiptDrop}
									class={`desk-glass-panel flex w-full cursor-pointer flex-col items-center justify-center gap-2.5 rounded-2xl border-dashed px-5 py-7 text-center transition-all duration-200 ${
										isDraggingReceipt
											? "border-foreground/55 scale-[1.005]"
											: "hover:border-foreground/35"
									}`}
								>
									<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="size-6 bg-transparent text-foreground/65" aria-hidden="true">
										<path d="M12 16V4m0 0-4 4m4-4 4 4" />
										<path d="M4 16.5v1.75A1.75 1.75 0 0 0 5.75 20h12.5A1.75 1.75 0 0 0 20 18.25V16.5" />
									</svg>
									<span class="desk-glass-pill inline-flex h-9 items-center gap-2 rounded-full px-4 text-[13px] font-semibold text-foreground">
										{m.checkout_receipt_select_cta({}, { locale })}
									</span>
								</button>
							{/if}

							{#if receiptError}
								<p class="flex items-center gap-1.5 text-[12px] font-medium text-[var(--store-signal)]" role="alert">
									<CircleAlert class="size-3.5 shrink-0" aria-hidden="true" />
									<span>{receiptError}</span>
								</p>
							{/if}
						</section>

						<!-- D. Optional Activation Account & Note (Frosted disclosure) -->
						<section class="desk-glass-panel rounded-2xl px-4">
							<Accordion type="single">
								<AccordionItem value="optional-note" class="border-b-0">
									<AccordionTrigger class="py-3.5 text-[13.5px] font-semibold text-foreground hover:no-underline">
										{m.checkout_optional_details_heading({}, { locale })}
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
												class="h-11 rounded-xl border-[var(--store-hairline-strong)] bg-transparent text-sm backdrop-blur-sm shadow-none focus-visible:ring-2 focus-visible:ring-ring"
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
												class="min-h-11 rounded-xl border-[var(--store-hairline-strong)] bg-transparent text-sm backdrop-blur-sm shadow-none focus-visible:ring-2 focus-visible:ring-ring"
											/>
										</div>
									</AccordionContent>
								</AccordionItem>
							</Accordion>
						</section>
					</div>

					<!-- END WING (5 cols, sticky): Sculptural Frosted-Glass Summary Card & Action Console -->
					<aside class="lg:sticky lg:top-[calc(var(--store-header-height)+1.5rem)] lg:col-span-5">
						<div class="desk-glass-ledger relative overflow-hidden rounded-[1.75rem] p-6 sm:p-7">
							<!-- Subtle Glass Specular Top Edge Sheen -->
							<span class="desk-glass-sheen pointer-events-none absolute inset-x-0 top-0 h-28" aria-hidden="true"></span>

							<!-- Balanced Product + Plan Identity Strip (Pure Transparent Logo) -->
							<div class="relative flex items-center gap-3.5 border-b border-[var(--store-hairline)] pb-4">
								<div class="shrink-0 bg-transparent">
									<AppLogo {app} {locale} size={42} framed={false} animated={false} decorative />
								</div>
								<div class="min-w-0 flex-1">
									<div class="flex items-center justify-between gap-2">
										<p class="truncate text-[15px] font-bold tracking-[-0.015em] text-foreground rtl:tracking-normal" dir="auto">
											{localized(app.name)}
										</p>
										{#if showSeparateDuration}
											<span class="desk-glass-pill shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-foreground/70">
												{formattedDuration}
											</span>
										{/if}
									</div>
									<p class="mt-0.5 truncate text-[13px] font-medium text-foreground/72" dir={locale === "ar" ? "rtl" : "ltr"}>
										{localized(subscription.name)}
									</p>
								</div>
							</div>

							<!-- Concise Summary Rows -->
							<dl class="relative mt-1 divide-y divide-[var(--store-hairline)] text-[13.5px]">
								{#if formattedWarranty}
									<div class="flex items-center justify-between gap-4 py-3.5">
										<dt class="text-foreground/60">{m.checkout_warranty({}, { locale })}</dt>
										<dd class="inline-flex items-center gap-1 font-medium text-[var(--store-verified)]">
											<BadgeCheck class="size-3.5 shrink-0 bg-transparent" aria-hidden="true" />
											<span>{formattedWarranty}</span>
										</dd>
									</div>
								{/if}

								<div class="flex items-center justify-between gap-4 py-3.5">
									<dt class="text-foreground/60">{m.checkout_quantity({}, { locale })}</dt>
									<dd class="store-nums flex items-center gap-2 font-semibold text-foreground">
										<span>×{calculation?.quantity ?? quantityState}</span>
										{#if calculation && calculation.quantity > 1}
											<span class="text-[12px] font-normal text-foreground/58">
												(<bdi>{formatMoney(calculation.unitPrice, calculation.currency)}</bdi>)
											</span>
										{/if}
										{#if calculation && calculation.bonusUnits > 0}
											<span class="desk-ink-text text-[12px]">
												+{calculation.bonusUnits}
											</span>
										{/if}
									</dd>
								</div>

								{#if calculation && calculation.discountAmount > 0}
									<div class="flex items-center justify-between gap-4 py-3.5">
										<dt class="text-foreground/60">{m.store_bulk_heading({}, { locale })}</dt>
										<dd class="store-nums font-semibold text-[var(--store-verified)]">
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
							<div class="relative mt-2 flex items-end justify-between gap-4 border-t border-[var(--store-hairline-strong)] pt-4">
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
										{#key calculation.total}
											<div
												class="flex items-baseline gap-1.5 font-bold leading-none text-foreground"
												in:fly={{
													y: reducedMotion ? 0 : qtyDirection * 8,
													duration: reducedMotion ? 0 : 190,
													easing: cubicOut,
												}}
											>
												<span dir="ltr" class="store-nums text-[2rem] tracking-[-0.03em] sm:text-[2.25rem]">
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

							<!-- Dispatch Console: Primary Submit (Requires Receipt) + Independent Inquiry + Copy Details -->
							<div class="relative mt-6 space-y-2.5">
								{#if eligibility.canSubmitFinancialOrder && whatsappOrderUrl}
									{#if receiptFile}
										{#if canShareReceiptFiles}
											<Button
												type="button"
												onclick={() => void shareReceiptAndOrder()}
												class="mulverse-ink-pill group h-12 w-full cursor-pointer rounded-full border border-foreground bg-foreground text-[14px] font-semibold text-background shadow-none hover:bg-foreground"
											>
												<svg viewBox="0 0 24 24" fill="currentColor" class="me-2 size-4.5 shrink-0 bg-transparent" aria-hidden="true">
													<path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm5.82 14.02c-.25.7-1.45 1.34-2.01 1.42-.52.08-1.18.11-1.9-.12-.44-.14-1-.33-1.72-.64-3.03-1.31-5.01-4.37-5.16-4.57-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.52.28-.3.6-.38.8-.38h.58c.19 0 .44-.07.69.52.25.6.86 2.1.94 2.25.07.15.12.33.02.53-.1.2-.15.33-.3.5-.15.18-.32.4-.45.53-.15.15-.31.31-.13.62.18.3.8 1.32 1.72 2.14 1.18 1.05 2.18 1.38 2.48 1.53.3.15.48.13.65-.08.18-.2.75-.88.95-1.18.2-.3.4-.25.68-.15.28.1 1.76.83 2.06.98.3.15.5.23.58.35.07.13.07.73-.18 1.43Z" />
												</svg>
												<span>{m.checkout_whatsapp_send_cta({}, { locale })}</span>
												<ArrowUpRight class="ms-1.5 size-4 bg-transparent transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" aria-hidden="true" />
											</Button>

											<p class="pt-0.5 text-[12px] leading-[1.6] text-foreground/65">
												{m.checkout_receipt_share_ready_note({}, { locale })}
												{" "}
												<a
													href={whatsappOrderUrl}
													target="_blank"
													rel="noopener noreferrer"
													class="font-medium text-foreground underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground"
												>
													{m.checkout_whatsapp_direct_link({}, { locale })}
												</a>
											</p>
										{:else}
											<Button
												href={whatsappOrderUrl}
												target="_blank"
												rel="noopener noreferrer"
												class="mulverse-ink-pill group h-12 w-full cursor-pointer rounded-full border border-foreground bg-foreground text-[14px] font-semibold text-background shadow-none hover:bg-foreground"
											>
												<svg viewBox="0 0 24 24" fill="currentColor" class="me-2 size-4.5 shrink-0 bg-transparent" aria-hidden="true">
													<path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm5.82 14.02c-.25.7-1.45 1.34-2.01 1.42-.52.08-1.18.11-1.9-.12-.44-.14-1-.33-1.72-.64-3.03-1.31-5.01-4.37-5.16-4.57-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.52.28-.3.6-.38.8-.38h.58c.19 0 .44-.07.69.52.25.6.86 2.1.94 2.25.07.15.12.33.02.53-.1.2-.15.33-.3.5-.15.18-.32.4-.45.53-.15.15-.31.31-.13.62.18.3.8 1.32 1.72 2.14 1.18 1.05 2.18 1.38 2.48 1.53.3.15.48.13.65-.08.18-.2.75-.88.95-1.18.2-.3.4-.25.68-.15.28.1 1.76.83 2.06.98.3.15.5.23.58.35.07.13.07.73-.18 1.43Z" />
												</svg>
												<span>{m.checkout_whatsapp_send_cta({}, { locale })}</span>
												<ArrowUpRight class="ms-1.5 size-4 bg-transparent transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" aria-hidden="true" />
											</Button>

											<p class="pt-0.5 text-[12px] leading-[1.6] text-foreground/65">
												{m.checkout_receipt_manual_attach_note({}, { locale })}
											</p>
										{/if}
									{:else}
										<button
											type="button"
											disabled
											aria-disabled="true"
											class="desk-glass-pill inline-flex h-12 w-full cursor-not-allowed items-center justify-center rounded-full px-5 text-[14px] font-semibold text-foreground/42 opacity-85"
										>
											<span>{m.checkout_whatsapp_send_cta({}, { locale })}</span>
										</button>

										<p class="pt-0.5 text-[12px] leading-[1.6] text-foreground/65">
											{m.checkout_receipt_missing_hint({}, { locale })}
										</p>
									{/if}
								{:else}
									<!-- Honest Direct-Transfer Blocked Status (Distinct reasons: Stock vs Unconfirmed Price vs Incomplete Transfer Details) -->
									<div class="flex items-start gap-2.5 rounded-xl border border-[var(--store-hairline-strong)] bg-transparent px-3.5 py-3 text-[12.5px] leading-[1.55] text-foreground/74 backdrop-blur-sm">
										<CircleAlert class="mt-0.5 size-4 shrink-0 bg-transparent text-[var(--store-signal)]" aria-hidden="true" />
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
										class="desk-glass-pill inline-flex h-11 w-full cursor-not-allowed items-center justify-center rounded-full px-5 text-[13.5px] font-semibold text-foreground/42 opacity-85"
									>
										<span>{m.checkout_whatsapp_send_cta({}, { locale })}</span>
									</button>
								{/if}

								<!-- Independent Secondary Inquiry & Support CTA (No receipt required, transparent glass & icons) -->
								{#if whatsappInquiryUrl}
									<Button
										href={whatsappInquiryUrl}
										target="_blank"
										rel="noopener noreferrer"
										variant="outline"
										class={eligibility.canSubmitFinancialOrder
											? "desk-glass-pill h-10.5 w-full cursor-pointer rounded-full bg-transparent text-[13px] font-medium text-foreground/88 shadow-none hover:text-foreground"
											: "mulverse-ink-pill group h-12 w-full cursor-pointer rounded-full border border-foreground bg-foreground text-[14.5px] font-semibold text-background shadow-none hover:bg-foreground"}
									>
										<span>{m.checkout_whatsapp_support_cta({}, { locale })}</span>
										<ArrowUpRight class="ms-1.5 size-3.5 bg-transparent rtl:-scale-x-100" aria-hidden="true" />
									</Button>
								{/if}

								<!-- Direct Copy Order Summary Utility -->
								<button
									type="button"
									onclick={() =>
										copyText(
											"wa-message",
											whatsappMessage,
											m.checkout_whatsapp_copied_toast({}, { locale }),
										)}
									class="desk-glass-pill inline-flex h-10.5 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-transparent px-4 text-[13px] font-medium text-foreground/82 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
								>
									{#if copiedKey === "wa-message"}
										<Check class="size-3.75 bg-transparent text-[var(--store-verified)]" aria-hidden="true" />
										<span>{m.checkout_copied_action({}, { locale })}</span>
									{:else}
										<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="size-3.75 bg-transparent" aria-hidden="true">
											<rect x="5.25" y="5.25" width="8" height="8" rx="1.5" />
											<path d="M10.75 5.25V3.75a1.5 1.5 0 0 0-1.5-1.5h-5.5a1.5 1.5 0 0 0-1.5 1.5v5.5a1.5 1.5 0 0 0 1.5 1.5h1.5" />
										</svg>
										<span>{m.checkout_copy_order_summary({}, { locale })}</span>
									{/if}
								</button>
							</div>
						</div>
					</aside>
				</div>
			{:else}
				<div class="mx-auto mt-14 max-w-xl border-y border-[var(--store-hairline)] px-4 py-12 text-center">
					<h1 class="text-xl font-bold text-foreground">
						{m.checkout_offer_missing({}, { locale })}
					</h1>
					<p class="mt-2.5 text-[14px] leading-relaxed text-foreground/68">
						{m.checkout_payment_unavailable_description({}, { locale })}
					</p>
					<div class="mt-7">
						<Button
							class="h-11 cursor-pointer rounded-full px-7 text-[13.5px] font-semibold"
							onclick={() => goto("/catalog")}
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

<style>
	.desk-ink-text {
		color: var(--foreground);
	}

	/* Frosted-Glass Surfaces (Adaptive Light & Deep Dark Monochrome Depth) */
	.desk-glass-panel {
		background-color: color-mix(in oklch, var(--canvas) 72%, transparent);
		border: 1px solid color-mix(in oklch, var(--foreground) 12%, transparent);
		backdrop-filter: blur(18px) saturate(155%);
		-webkit-backdrop-filter: blur(18px) saturate(155%);
		box-shadow:
			inset 0 1px 0 color-mix(in oklch, #ffffff 65%, transparent),
			0 12px 30px -18px color-mix(in oklch, #000000 10%, transparent);
	}

	:global(.dark) .desk-glass-panel {
		background-color: color-mix(in oklch, #0c0c10 74%, transparent);
		border-color: oklch(1 0 0 / 12%);
		box-shadow:
			inset 0 1px 0 oklch(1 0 0 / 10%),
			0 16px 36px -18px oklch(0 0 0 / 55%);
	}

	.desk-glass-ledger {
		background-color: color-mix(in oklch, var(--canvas) 68%, transparent);
		border: 1px solid color-mix(in oklch, var(--foreground) 14%, transparent);
		backdrop-filter: blur(26px) saturate(175%);
		-webkit-backdrop-filter: blur(26px) saturate(175%);
		box-shadow:
			inset 0 1px 0 color-mix(in oklch, #ffffff 80%, transparent),
			0 24px 52px -20px color-mix(in oklch, #000000 14%, transparent);
	}

	:global(.dark) .desk-glass-ledger {
		background-color: color-mix(in oklch, #0a0a0e 74%, transparent);
		border-color: oklch(1 0 0 / 14%);
		box-shadow:
			inset 0 1px 0 oklch(1 0 0 / 13%),
			0 28px 56px -18px oklch(0 0 0 / 68%);
	}

	.desk-glass-sheen {
		background: radial-gradient(
			ellipse 90% 60% at 50% 0%,
			color-mix(in oklch, #ffffff 55%, transparent) 0%,
			transparent 75%
		);
	}

	:global(.dark) .desk-glass-sheen {
		background: radial-gradient(
			ellipse 90% 60% at 50% 0%,
			oklch(1 0 0 / 8%) 0%,
			transparent 75%
		);
	}

	.desk-glass-pill {
		background-color: color-mix(in oklch, var(--foreground) 4.5%, transparent);
		border: 1px solid color-mix(in oklch, var(--foreground) 13%, transparent);
		backdrop-filter: blur(12px);
		-webkit-backdrop-filter: blur(12px);
		transition:
			background-color 180ms cubic-bezier(0.22, 1, 0.36, 1),
			border-color 180ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.desk-glass-pill:hover:not(:disabled) {
		background-color: color-mix(in oklch, var(--foreground) 8%, transparent);
		border-color: color-mix(in oklch, var(--foreground) 24%, transparent);
	}

	.desk-glass-chip {
		background-color: color-mix(in oklch, var(--canvas) 55%, transparent);
		border-color: color-mix(in oklch, var(--foreground) 12%, transparent);
		backdrop-filter: blur(10px);
		-webkit-backdrop-filter: blur(10px);
	}

	.desk-glass-chip:hover {
		background-color: color-mix(in oklch, var(--foreground) 5%, transparent);
		border-color: color-mix(in oklch, var(--foreground) 22%, transparent);
	}

	/* Wallet Selector Precision Motion (Transparent Glass Framing around Real Jaib & Jawali Marks) */
	.desk-wallet-tile {
		background-color: transparent;
	}

	.desk-wallet-tile:hover {
		background-color: color-mix(in oklch, var(--foreground) 3%, transparent);
	}

	.desk-wallet-tile[data-selected="true"] {
		background-color: color-mix(in oklch, var(--foreground) 5%, transparent);
	}

	.desk-wallet-beam {
		background-color: var(--foreground);
		transform-origin: left center;
		transform: scaleX(0);
		transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	:global([dir="rtl"]) .desk-wallet-beam {
		transform-origin: right center;
	}

	.desk-wallet-tile[data-selected="true"] .desk-wallet-beam {
		transform: scaleX(1);
	}

	.desk-wallet-logo {
		transition: transform 260ms cubic-bezier(0.22, 1, 0.36, 1);
	}

	.desk-wallet-tile[data-selected="true"] .desk-wallet-logo,
	.desk-wallet-tile:hover .desk-wallet-logo {
		transform: translateY(-1px) scale(1.04);
	}

	.desk-wallet-check {
		border-color: var(--foreground);
		background-color: var(--foreground);
		color: var(--canvas);
	}

	@media (prefers-reduced-motion: reduce) {
		.desk-wallet-tile,
		.desk-wallet-beam,
		.desk-wallet-logo,
		.desk-glass-pill {
			transition: none !important;
			transform: none !important;
		}
	}
</style>
