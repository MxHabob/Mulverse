<script lang="ts">
import { afterNavigate, goto, replaceState } from "$app/navigation";
import { page } from "$app/state";
import {
  calculateOfferTotal,
  clampOrderQuantity,
  getApp,
  getMaxOrderQuantity,
  getMinOrderQuantity,
  getText,
  isOfferOrderable,
  starterCatalog,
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
  formatStoreWarranty,
} from "#lib/catalog-format.js";
import { getAppMetrics } from "#lib/catalog-helpers.js";
import AppLogo from "#lib/components/app-logo.svelte";
import StoreFooter from "#lib/components/store-footer.svelte";
import StoreHeader from "#lib/components/store-header.svelte";
import WalletMark from "#lib/components/wallet-mark.svelte";
import {
  defaultStoreOrderConfig,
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
  formatOrderSummaryMessage,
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

const app = $derived(appSlug ? getApp(appSlug) : undefined);
const category = $derived(
  app
    ? starterCatalog.categories.find((entry) => entry.id === app.categoryId)
    : undefined,
);
const appMetrics = $derived(app ? getAppMetrics(app) : undefined);
const appAccent = $derived(
  appMetrics?.isApiCategory
    ? "var(--store-api)"
    : (appMetrics?.accentColor ?? category?.accent ?? "#4f6ef7"),
);
const orderableOffers = $derived(
  (app?.subscriptions ?? [])
    .filter((offer) => app && isOfferOrderable(app, offer))
    .toSorted((left, right) => left.order - right.order),
);
const activeOfferId = $derived(selectedOfferOverride ?? urlOfferId);
const subscription = $derived(
  app?.subscriptions.find((entry) => entry.id === activeOfferId),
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
  subscription && subscriptionIsOrderable
    ? calculateOfferTotal(subscription, quantityState)
    : undefined,
);
const eligibility = $derived(
  evaluateOrderEligibility({
    app,
    offer: subscription,
    method: selectedMethod,
    config,
  }),
);
const primaryBlockReason = $derived(
  eligibility.blockReasons.length > 0
    ? formatEligibilityReason(eligibility.blockReasons[0], locale)
    : null,
);
const formattedWarranty = $derived(
  formatStoreWarranty(subscription?.warranty, locale),
);
const formattedDuration = $derived(
  formatStoreDuration(subscription?.duration, locale),
);
const whatsappMessage = $derived(
  app && subscription && calculation
    ? formatOrderSummaryMessage({
        app,
        offer: subscription,
        calculation,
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
  !eligibility.canSubmitFinancialOrder && eligibility.canInquireOnWhatsapp
    ? buildWhatsappOrderUrl(config.whatsapp.phoneE164, whatsappMessage)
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
    toast.error(successMessage);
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
	<title>{m.checkout_desk_brand({}, { locale })} — {m.store_title({}, { locale })}</title>
</svelte:head>

<div
	class="order-desk flex min-h-dvh flex-col bg-[var(--canvas)] text-foreground"
	style={`--desk-accent:${appAccent};`}
	lang={locale}
	dir={getStoreDirection(locale)}
>
	<StoreHeader />

	<main id="main-content" class="store-container flex-1 pb-20 pt-[calc(var(--store-header-height)+1.75rem)] sm:pt-[calc(var(--store-header-height)+2.5rem)]">
		<div class="mx-auto w-full max-w-[74rem]">
			<!-- 1. Architectural Order Desk Masthead -->
			<header class="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--store-hairline)] pb-4">
				<div class="flex flex-wrap items-center gap-3 sm:gap-4">
					<button
						type="button"
						class="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[var(--store-surface-elevated)] px-3.5 py-2 text-[13px] font-medium text-foreground transition-colors hover:bg-[var(--store-surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
						onclick={() => goto("/catalog")}
					>
						<ArrowRight class="size-3.5 rotate-180 rtl:rotate-0" aria-hidden="true" />
						<span>{m.store_nav_apps({}, { locale })}</span>
					</button>

					<span class="hidden h-4 w-px bg-[var(--store-hairline-strong)] sm:inline-block" aria-hidden="true"></span>

					<div class="flex items-baseline gap-2.5">
						<span class="font-mono text-[12px] font-semibold tracking-[0.06em] text-foreground uppercase">
							{m.checkout_desk_brand({}, { locale })}
						</span>
						{#if locale === "ar"}
							<span class="hidden text-[12.5px] font-medium text-foreground/55 sm:inline">
								· {m.checkout_desk_subtitle({}, { locale })}
							</span>
						{/if}
					</div>
				</div>

				{#if app}
					<button
						type="button"
						class="cursor-pointer text-[13px] font-medium text-foreground/65 underline decoration-foreground/20 underline-offset-4 transition-colors hover:text-foreground hover:decoration-foreground/60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
						onclick={() => goto(`/catalog?app=${encodeURIComponent(app.slug)}`)}
					>
						{m.checkout_change_plan({}, { locale })}
					</button>
				{/if}
			</header>

			{#if app && subscription && subscriptionIsOrderable && calculation}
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
											<span class={`text-[12px] font-semibold ${originStatusClasses()}`}>
												{formatOriginBadge(eligibility.offerOrigin, locale)}
											</span>
										</div>

										<p class="mt-0.5 text-[15px] font-medium text-foreground/82" dir="auto">
											{localized(subscription.name)}
										</p>

										{#if formattedDuration || formattedWarranty}
											<div class="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-foreground/65">
												{#if formattedDuration}
													<span class="font-medium">{formattedDuration}</span>
												{/if}
												{#if formattedDuration && formattedWarranty}
													<span class="text-foreground/22" aria-hidden="true">·</span>
												{/if}
												{#if formattedWarranty}
													<span class="inline-flex items-center gap-1 font-medium text-[var(--store-verified)]">
														<BadgeCheck class="size-3.75 shrink-0" aria-hidden="true" />
														<span>{formattedWarranty}</span>
													</span>
												{/if}
											</div>
										{/if}
									</div>
								</div>
							</div>

							<!-- Inline Plan Switcher (compact, zero clutter) -->
							{#if orderableOffers.length > 1}
								<div class="border-t border-[var(--store-hairline)] pt-4">
									<div class="scrollbar-none -mx-1 flex items-center gap-1.5 overflow-x-auto px-1 pb-1 sm:flex-wrap sm:overflow-visible">
										{#each orderableOffers as candidate (candidate.id)}
											{@const isSelected = candidate.id === subscription.id}
											{@const creditLabel = formatStoreCreditAmount(candidate.creditValue, locale)}
											{@const priceLabel = formatStorePrice(candidate.price, locale)}
											<button
												type="button"
												aria-pressed={isSelected}
												onclick={() => switchOffer(candidate.id)}
												class={`inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-full px-3.5 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring ${
													isSelected
														? "bg-foreground text-background font-semibold"
														: "bg-[var(--store-surface-subtle)] text-foreground/72 hover:bg-[var(--store-surface-hover)] hover:text-foreground"
												}`}
											>
												<span dir="auto" class="max-w-[12rem] truncate">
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
								</div>
							{/if}

							<!-- Precision Quantity & Bulk Tiers Bar -->
							<div class="border-y border-[var(--store-hairline)] py-4">
								<div class="flex flex-wrap items-center justify-between gap-4">
									<div class="flex items-center gap-3.5">
										<span class="text-[13.5px] font-semibold text-foreground">
											{m.checkout_quantity({}, { locale })}
										</span>
										<div class="inline-flex items-center rounded-full bg-[var(--store-surface-subtle)] p-1">
											<button
												type="button"
												disabled={quantityState <= minQty}
												onclick={() => adjustQuantity(-1)}
												aria-label={m.store_quantity_decrease({}, { locale })}
												class="grid size-8.5 cursor-pointer place-items-center rounded-full text-foreground transition-colors hover:bg-[var(--store-surface-hover)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
											>
												<Minus class="size-3.5" />
											</button>

											<div class="relative grid h-8 min-w-[2.75rem] place-items-center overflow-hidden">
												{#key calculation.quantity}
													<span
														class="store-nums col-start-1 row-start-1 text-[15px] font-bold text-foreground"
														in:fly={{
															y: reducedMotion ? 0 : qtyDirection * 8,
															duration: reducedMotion ? 0 : 170,
															easing: cubicOut,
														}}
													>
														{calculation.quantity}
													</span>
												{/key}
											</div>

											<button
												type="button"
												disabled={maxQty !== undefined && quantityState >= maxQty}
												onclick={() => adjustQuantity(1)}
												aria-label={m.store_quantity_increase({}, { locale })}
												class="grid size-8.5 cursor-pointer place-items-center rounded-full text-foreground transition-colors hover:bg-[var(--store-surface-hover)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
											>
												<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" class="size-3.5" aria-hidden="true">
													<path d="M8 3.25v9.5M3.25 8h9.5" />
												</svg>
											</button>
										</div>
									</div>

									<div class="store-nums flex items-center gap-2 text-[13.5px] text-foreground/70">
										<span>{m.store_unit_price_label({}, { locale })}:</span>
										<span dir="ltr" class="font-semibold text-foreground">
											<bdi>{formatMoney(calculation.unitPrice, calculation.currency)}</bdi>
										</span>
									</div>
								</div>

								{#if subscription.bulkDiscounts?.length}
									<div class="mt-3.5 flex flex-wrap items-center gap-1.5">
										<span class="me-1 text-[12px] font-medium text-foreground/55">
											{m.store_bulk_heading({}, { locale })}:
										</span>
										{#each subscription.bulkDiscounts as tier (tier.minQuantity)}
											{@const activeTier = calculation.quantity >= tier.minQuantity}
											<button
												type="button"
												onclick={() => setTargetQuantity(tier.minQuantity)}
												class={`store-nums cursor-pointer rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors ${
													activeTier
														? "desk-active-chip font-semibold"
														: "bg-[var(--store-surface-subtle)] text-foreground/72 hover:bg-[var(--store-surface-hover)] hover:text-foreground"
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
												onclick={() => setTargetQuantity(preset)}
												class={`store-nums cursor-pointer rounded-md px-3 py-1 text-[12px] font-semibold transition-colors ${
													calculation.quantity === preset
														? "bg-[var(--store-api-soft)] text-[var(--store-api)]"
														: "bg-[var(--store-surface-subtle)] text-foreground/70 hover:text-foreground"
												}`}
											>
												×{preset}
											</button>
										{/each}
									</div>
								{/if}
							</div>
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
								class="grid grid-cols-1 overflow-hidden border-t border-s border-[var(--store-hairline)] sm:grid-cols-2"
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
										class="desk-wallet-tile group relative flex cursor-pointer flex-col justify-between gap-4 border-b border-e border-[var(--store-hairline)] p-5 text-start outline-none transition-[background-color] duration-220 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring"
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
											<div
												class={`text-[12.5px] font-medium ${
													isConfigured
														? "text-[var(--store-verified)]"
														: "text-foreground/58"
												}`}
											>
												{isConfigured
													? m.checkout_wallet_configured({}, { locale })
													: m.checkout_wallet_pending({}, { locale })}
											</div>
										</div>
									</button>
								{/each}
							</div>

							<!-- Selected Wallet Transfer Fields (Verified accounts only — never fabricated) -->
							{#if selectedMethod}
								{#key selectedMethod.id}
									<div
										in:fly={{
											y: reducedMotion ? 0 : 5,
											duration: reducedMotion ? 0 : 180,
											easing: cubicOut,
										}}
									>
										{#if selectedMethodConfigured}
											<div class="grid grid-cols-1 border-t border-s border-[var(--store-hairline)] sm:grid-cols-3">
												{#each selectedMethod.fields as field (field.id)}
													{@const hasValue = Boolean(field.value?.trim())}
													{@const copyId = `${selectedMethod.id}-${field.id}`}
													{#if hasValue && field.value}
														<div class="flex items-center justify-between gap-2.5 border-b border-e border-[var(--store-hairline)] px-4 py-3.5">
															<div class="min-w-0">
																<span class="block text-[11.5px] font-medium text-foreground/55">
																	{localized(field.label)}
																</span>
																<p class="store-nums mt-0.5 truncate text-[13.5px] font-semibold text-foreground" dir={field.dir ?? "auto"}>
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
																	class="inline-flex h-7.5 shrink-0 cursor-pointer items-center gap-1 rounded-full bg-[var(--store-surface-subtle)] px-2.5 text-[11.5px] font-semibold text-foreground transition-colors hover:bg-[var(--store-surface-hover)]"
																>
																	{#if copiedKey === copyId}
																		<Check class="size-3 text-[var(--store-verified)]" aria-hidden="true" />
																		<span>{m.checkout_copied_action({}, { locale })}</span>
																	{:else}
																		<span>{m.checkout_copy_action({}, { locale })}</span>
																	{/if}
																</button>
															{/if}
														</div>
													{/if}
												{/each}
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

						<!-- C. Optional Activation Account & Note (Clean inline disclosure) -->
						<section>
							<Accordion type="single" class="border-y border-[var(--store-hairline)]">
								<AccordionItem value="optional-note" class="border-b-0">
									<AccordionTrigger class="py-4 text-[14px] font-semibold text-foreground hover:no-underline">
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
												placeholder={m.checkout_account_placeholder({}, { locale })}
												class="h-11 rounded-xl border-[var(--store-hairline-strong)] bg-[var(--store-surface-elevated)] text-sm shadow-none focus-visible:ring-2 focus-visible:ring-ring"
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
												placeholder={m.checkout_note_placeholder({}, { locale })}
												class="min-h-11 rounded-xl border-[var(--store-hairline-strong)] bg-[var(--store-surface-elevated)] text-sm shadow-none focus-visible:ring-2 focus-visible:ring-ring"
											/>
										</div>
									</AccordionContent>
								</AccordionItem>
							</Accordion>
						</section>
					</div>

					<!-- END WING (5 cols, sticky): Live Financial Summary Ledger & WhatsApp Dispatch Console -->
					<aside class="lg:sticky lg:top-[calc(var(--store-header-height)+1.5rem)] lg:col-span-5">
						<div class="desk-ledger relative overflow-hidden border border-[var(--store-hairline)] bg-[var(--store-surface-elevated)] p-6 sm:p-7">
							<!-- Top Calibrated Horizon Rule -->
							<span class="desk-ledger-beam pointer-events-none absolute inset-x-0 top-0 h-[2.5px]" aria-hidden="true"></span>

							<h2 class="text-[15px] font-semibold tracking-[-0.01em] text-foreground rtl:tracking-normal">
								{m.checkout_summary_heading({}, { locale })}
							</h2>

							<!-- Structured Ledger Rows -->
							<dl class="mt-4 divide-y divide-[var(--store-hairline)] text-[13.5px]">
								<div class="flex items-center justify-between gap-4 py-3">
									<dt class="text-foreground/60">{m.store_plan_label({}, { locale })}</dt>
									<dd class="truncate text-end font-semibold text-foreground" dir="auto">
										{localized(subscription.name)}
									</dd>
								</div>

								{#if formattedDuration}
									<div class="flex items-center justify-between gap-4 py-3">
										<dt class="text-foreground/60">{m.checkout_duration({}, { locale })}</dt>
										<dd class="font-medium text-foreground">{formattedDuration}</dd>
									</div>
								{/if}

								{#if formattedWarranty}
									<div class="flex items-center justify-between gap-4 py-3">
										<dt class="text-foreground/60">{m.checkout_warranty({}, { locale })}</dt>
										<dd class="inline-flex items-center gap-1 font-medium text-[var(--store-verified)]">
											<BadgeCheck class="size-3.5 shrink-0" aria-hidden="true" />
											<span>{formattedWarranty}</span>
										</dd>
									</div>
								{/if}

								<div class="flex items-center justify-between gap-4 py-3">
									<dt class="text-foreground/60">{m.checkout_quantity({}, { locale })}</dt>
									<dd class="store-nums flex items-center gap-2 font-semibold text-foreground">
										<span>{calculation.quantity}</span>
										{#if calculation.bonusUnits > 0}
											<span class="desk-ink-text text-[12px]">
												({m.store_bonus_units_applied({ count: calculation.bonusUnits }, { locale })})
											</span>
										{/if}
									</dd>
								</div>

								{#if calculation.discountAmount > 0}
									<div class="flex items-center justify-between gap-4 py-3">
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
									<div class="flex items-center justify-between gap-4 py-3">
										<dt class="text-foreground/60">{m.checkout_step_transfer({}, { locale })}</dt>
										<dd class="inline-flex items-center gap-2 font-semibold text-foreground">
											<WalletMark methodId={selectedMethod.id} size={18} />
											<span>{localized(selectedMethod.name)}</span>
										</dd>
									</div>
								{/if}
							</dl>

							<!-- Monumental Animated Total + Currency -->
							<div class="mt-4 flex items-end justify-between gap-4 border-t border-[var(--store-hairline-strong)] pt-4">
								<div>
									<span class="block text-[12px] font-medium text-foreground/60">
										{m.checkout_price({}, { locale })}
									</span>
									<span class="mt-0.5 inline-block font-mono text-[11.5px] font-semibold tracking-wide text-foreground/55 uppercase">
										{m.checkout_currency_label({}, { locale })}: {calculation.currency}
									</span>
								</div>

								<div class="relative overflow-hidden text-end">
									{#key calculation.total}
										<div
											dir="ltr"
											class="store-nums text-[1.9rem] font-bold leading-none tracking-[-0.03em] text-foreground sm:text-[2.1rem]"
											in:fly={{
												y: reducedMotion ? 0 : qtyDirection * 8,
												duration: reducedMotion ? 0 : 190,
												easing: cubicOut,
											}}
										>
											<bdi>{formatMoney(calculation.total, calculation.currency)}</bdi>
										</div>
									{/key}
								</div>
							</div>

							<!-- WhatsApp Dispatch Console (Strict financial gatekeeping + WhatsApp inquiry fallback) -->
							<div class="mt-6 space-y-3">
								{#if eligibility.canSubmitFinancialOrder && whatsappOrderUrl}
									<Button
										href={whatsappOrderUrl}
										target="_blank"
										rel="noopener noreferrer"
										class="desk-wa-cta group h-12 w-full cursor-pointer rounded-full text-[14.5px] font-semibold shadow-none"
									>
										<svg viewBox="0 0 24 24" fill="currentColor" class="me-2 size-4.5 shrink-0" aria-hidden="true">
											<path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm5.82 14.02c-.25.7-1.45 1.34-2.01 1.42-.52.08-1.18.11-1.9-.12-.44-.14-1-.33-1.72-.64-3.03-1.31-5.01-4.37-5.16-4.57-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.52.28-.3.6-.38.8-.38h.58c.19 0 .44-.07.69.52.25.6.86 2.1.94 2.25.07.15.12.33.02.53-.1.2-.15.33-.3.5-.15.18-.32.4-.45.53-.15.15-.31.31-.13.62.18.3.8 1.32 1.72 2.14 1.18 1.05 2.18 1.38 2.48 1.53.3.15.48.13.65-.08.18-.2.75-.88.95-1.18.2-.3.4-.25.68-.15.28.1 1.76.83 2.06.98.3.15.5.23.58.35.07.13.07.73-.18 1.43Z" />
										</svg>
										<span>{m.checkout_whatsapp_send_cta({}, { locale })}</span>
										<ArrowUpRight class="ms-1.5 size-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" aria-hidden="true" />
									</Button>

									<p class="text-[12.5px] leading-[1.6] text-foreground/65">
										{m.checkout_receipt_reminder({}, { locale })}
									</p>
								{:else}
									<!-- Honest Direct-Transfer Blocked Status -->
									<div class="flex items-start gap-2.5 border border-[var(--store-hairline-strong)] bg-[var(--canvas)] px-3.5 py-3 text-[12.5px] leading-[1.55] text-foreground/74">
										<CircleAlert class="mt-0.5 size-4 shrink-0 text-[var(--store-signal)]" aria-hidden="true" />
										<div class="space-y-0.5">
											<p class="font-semibold text-foreground">
												{m.checkout_whatsapp_send_blocked_cta({}, { locale })}
											</p>
											<p class="text-foreground/65">
												{primaryBlockReason ?? m.checkout_transfer_disabled_note({}, { locale })}
											</p>
										</div>
									</div>

									<!-- WhatsApp Direct Inquiry Action -->
									{#if whatsappInquiryUrl}
										<Button
											href={whatsappInquiryUrl}
											target="_blank"
											rel="noopener noreferrer"
											class="desk-wa-cta group h-12 w-full cursor-pointer rounded-full text-[14.5px] font-semibold shadow-none"
										>
											<svg viewBox="0 0 24 24" fill="currentColor" class="me-2 size-4.5 shrink-0" aria-hidden="true">
												<path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm5.82 14.02c-.25.7-1.45 1.34-2.01 1.42-.52.08-1.18.11-1.9-.12-.44-.14-1-.33-1.72-.64-3.03-1.31-5.01-4.37-5.16-4.57-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.52.28-.3.6-.38.8-.38h.58c.19 0 .44-.07.69.52.25.6.86 2.1.94 2.25.07.15.12.33.02.53-.1.2-.15.33-.3.5-.15.18-.32.4-.45.53-.15.15-.31.31-.13.62.18.3.8 1.32 1.72 2.14 1.18 1.05 2.18 1.38 2.48 1.53.3.15.48.13.65-.08.18-.2.75-.88.95-1.18.2-.3.4-.25.68-.15.28.1 1.76.83 2.06.98.3.15.5.23.58.35.07.13.07.73-.18 1.43Z" />
											</svg>
											<span>{m.checkout_whatsapp_inquiry_cta({}, { locale })}</span>
											<ArrowUpRight class="ms-1.5 size-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" aria-hidden="true" />
										</Button>
									{/if}

									<p class="text-[12px] leading-[1.55] text-foreground/60">
										{m.checkout_not_payment_confirmation({}, { locale })}
									</p>
								{/if}

								<!-- Direct Copy Summary Utility -->
								<button
									type="button"
									onclick={() =>
										copyText(
											"wa-message",
											whatsappMessage,
											m.checkout_whatsapp_copied_toast({}, { locale }),
										)}
									class="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[var(--store-hairline-strong)] bg-transparent px-4 text-[13px] font-medium text-foreground/80 transition-colors hover:bg-[var(--store-surface-hover)] hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
								>
									{#if copiedKey === "wa-message"}
										<Check class="size-3.75 text-[var(--store-verified)]" aria-hidden="true" />
										<span>{m.checkout_copied_action({}, { locale })}</span>
									{:else}
										<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="size-3.75" aria-hidden="true">
											<rect x="5.25" y="5.25" width="8" height="8" rx="1.5" />
											<path d="M10.75 5.25V3.75a1.5 1.5 0 0 0-1.5-1.5h-5.5a1.5 1.5 0 0 0-1.5 1.5v5.5a1.5 1.5 0 0 0 1.5 1.5h1.5" />
										</svg>
										<span>{m.checkout_copy_order_summary({}, { locale })}</span>
									{/if}
								</button>
							</div>

							<!-- Compact Message Preview & Readiness Disclosure -->
							<div class="mt-5 border-t border-[var(--store-hairline)] pt-1">
								<Accordion type="single" class="w-full">
									<AccordionItem value="message-preview" class="border-b-0">
										<AccordionTrigger class="py-3 text-[12.5px] font-semibold text-foreground/75 hover:text-foreground hover:no-underline">
											{m.checkout_whatsapp_preview_heading({}, { locale })}
										</AccordionTrigger>
										<AccordionContent class="space-y-4 pb-2 text-[12.5px]">
											<pre class="whitespace-pre-wrap border border-[var(--store-hairline)] bg-[var(--canvas)] p-3.5 font-sans text-[12.5px] leading-[1.65] text-foreground/85">{whatsappMessage}</pre>

											{#if selectedMethod}
												<div class="space-y-1.5">
													<h3 class="font-semibold text-foreground">
														{m.checkout_transfer_steps_heading({}, { locale })}
													</h3>
													<ol class="space-y-1.5 leading-relaxed text-foreground/68">
														{#each selectedMethod.instructions[locale] as stepText, index}
															<li class="flex items-start gap-2">
																<span class="store-nums font-mono text-[11px] font-semibold text-foreground/50">
																	{index + 1}.
																</span>
																<span>{stepText}</span>
															</li>
														{/each}
													</ol>
												</div>
											{/if}
										</AccordionContent>
									</AccordionItem>
								</Accordion>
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
	.order-desk {
		--desk-ink: color-mix(in oklch, var(--desk-accent, var(--primary)) 64%, var(--foreground));
		--desk-tint: color-mix(in oklch, var(--desk-accent, var(--primary)) 12%, var(--store-surface-elevated));
	}

	:global(.dark) .order-desk {
		--desk-ink: color-mix(in oklch, var(--desk-accent, var(--primary)) 78%, white);
		--desk-tint: color-mix(in oklch, var(--desk-accent, var(--primary)) 18%, var(--store-surface-elevated));
	}

	.desk-ink-text {
		color: var(--desk-ink);
	}

	.desk-active-chip {
		background-color: var(--desk-tint);
		color: var(--desk-ink);
	}

	.desk-ledger-beam {
		background-color: var(--desk-ink);
	}

	/* Wallet Selector Precision Motion */
	.desk-wallet-tile {
		--wallet-ink: color-mix(in oklch, var(--wallet-accent, var(--primary)) 72%, var(--foreground));
		--wallet-wash: color-mix(in oklch, var(--wallet-accent, var(--primary)) 5%, var(--canvas));
		background-color: var(--canvas);
	}

	:global(.dark) .desk-wallet-tile {
		--wallet-ink: color-mix(in oklch, var(--wallet-accent, var(--primary)) 82%, white);
		--wallet-wash: color-mix(in oklch, var(--wallet-accent, var(--primary)) 9%, var(--canvas));
	}

	.desk-wallet-tile:hover {
		background-color: color-mix(in oklch, var(--foreground) 2.5%, var(--canvas));
	}

	.desk-wallet-tile[data-selected="true"] {
		background-color: var(--wallet-wash);
	}

	.desk-wallet-beam {
		background-color: var(--wallet-accent, var(--primary));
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
		border-color: var(--wallet-accent, var(--primary));
		background-color: var(--wallet-accent, var(--primary));
		color: white;
	}

	@media (prefers-reduced-motion: reduce) {
		.desk-wallet-tile,
		.desk-wallet-beam,
		.desk-wallet-logo {
			transition: none !important;
			transform: none !important;
		}
	}
</style>
