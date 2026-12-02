<script lang="ts">
import { afterNavigate, goto, replaceState } from "$app/navigation";
import { page } from "$app/state";
import { prefersReducedMotion, toast } from "@mulverse/ui";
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
import { onDestroy, onMount, tick } from "svelte";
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
import { pulseMascot, setMascotMood } from "#lib/mascot.svelte.js";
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
let selectedOfferOverride = $state<string | null>(null);
let quantityOverride = $state<number | null>(null);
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
  appMetrics?.accentColor ?? category?.accent ?? "#4f6ef7",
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
const whatsappLaunchUrl = $derived(
  eligibility.canSubmitFinancialOrder
    ? buildWhatsappOrderUrl(config.whatsapp.phoneE164, whatsappMessage)
    : null,
);

onMount(() => {
  const updateLocale = () => {
    locale = getStoreLocale();
  };
  window.addEventListener(STORE_LOCALE_CHANGE_EVENT, updateLocale);
  setMascotMood("curious");

  return () => {
    window.removeEventListener(STORE_LOCALE_CHANGE_EVENT, updateLocale);
    window.clearTimeout(copyResetTimer);
    setMascotMood("idle");
  };
});

onDestroy(() => {
  if (typeof window !== "undefined") {
    window.clearTimeout(copyResetTimer);
  }
});

function syncUrlQuery(nextOfferId?: string, nextQty?: number): void {
  if (typeof window === "undefined" || !app) return;
  const url = new URL(window.location.href);
  url.searchParams.set("app", app.slug);
  if (nextOfferId) url.searchParams.set("offer", nextOfferId);
  if (nextQty !== undefined) {
    if (nextQty > 1) url.searchParams.set("qty", String(nextQty));
    else url.searchParams.delete("qty");
  }
  url.searchParams.set("method", selectedMethodId);
  void tick().then(() => {
    replaceState(`${url.pathname}${url.search}`, {});
  });
}

function switchOffer(offerId: string): void {
  const target = app?.subscriptions.find((entry) => entry.id === offerId);
  if (!target) return;
  selectedOfferOverride = offerId;
  const clamped = clampOrderQuantity(target, quantityState);
  quantityOverride = clamped;
  pulseMascot(420);
  syncUrlQuery(offerId, clamped);
}

function adjustQuantity(delta: number): void {
  if (!subscription) return;
  const clamped = clampOrderQuantity(subscription, quantityState + delta);
  quantityOverride = clamped;
  syncUrlQuery(subscription.id, clamped);
}

function setTargetQuantity(targetQty: number): void {
  if (!subscription) return;
  const clamped = clampOrderQuantity(subscription, targetQty);
  quantityOverride = clamped;
  setMascotMood("wink");
  syncUrlQuery(subscription.id, clamped);
}

function selectMethod(methodId: string): void {
  methodOverride = methodId;
  pulseMascot(420);
  syncUrlQuery(subscription?.id, quantityState);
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
    pulseMascot(650);
    toast.success(successMessage);
    window.clearTimeout(copyResetTimer);
    copyResetTimer = window.setTimeout(() => {
      if (copiedKey === key) copiedKey = null;
    }, 2000);
  } catch {
    toast.error(successMessage);
  }
}

function updateInkOrigin(event: PointerEvent): void {
  if (prefersReducedMotion()) return;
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

function originBadgeClasses(): string {
  if (eligibility.isOfferConfirmed) {
    return "bg-[color-mix(in_oklch,var(--store-verified)_14%,transparent)] text-[var(--store-verified)]";
  }
  if (eligibility.offerOrigin === "reference") {
    return "bg-primary/12 text-primary dark:bg-[#7da6ff]/14 dark:text-[#a8c5ff]";
  }
  return "bg-[var(--canvas)]/70 text-muted-foreground";
}
</script>

<svelte:head>
	<title>{m.checkout_title({}, { locale })} — {m.store_title({}, { locale })}</title>
</svelte:head>

<div
	class="flex min-h-dvh flex-col bg-transparent text-foreground"
	lang={locale}
	dir={getStoreDirection(locale)}
>
	<StoreHeader />

	<main id="main-content" class="store-page-main flex-1">
		<div class="mx-auto w-full max-w-[44rem] space-y-5 sm:space-y-6">
			<!-- Minimal Top Navigation -->
			<div class="flex items-center justify-between gap-3">
				<button
					type="button"
					class="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[var(--store-surface-elevated)] px-3.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-[var(--store-surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
					onclick={() => goto("/")}
				>
					<ArrowRight class="size-3.5 rotate-180 rtl:rotate-0" aria-hidden="true" />
					<span>{m.checkout_back_to_store({}, { locale })}</span>
				</button>

				{#if app}
					<button
						type="button"
						class="cursor-pointer rounded-full px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
						onclick={() => goto(`/?app=${encodeURIComponent(app.slug)}`)}
					>
						{m.checkout_change_plan({}, { locale })}
					</button>
				{/if}
			</div>

			{#if app && subscription && subscriptionIsOrderable && calculation}
				<!-- 1. Unified Order Core: Product + Plan + Quantity + Live Total -->
				<section
					style={`--checkout-accent:${appAccent}`}
					class="relative overflow-hidden rounded-3xl bg-[var(--store-surface-elevated)] p-5 sm:p-7"
				>
					<div
						class="pointer-events-none absolute inset-x-0 top-0 h-32 opacity-60"
						style={`background: radial-gradient(ellipse 65% 95% at 16% 0%, color-mix(in oklch, ${appAccent} 15%, transparent), transparent 72%);`}
						aria-hidden="true"
					></div>

					<!-- Product & Plan Identity -->
					<div class="relative z-[1] flex items-start justify-between gap-4">
						<div class="flex min-w-0 items-center gap-4">
							<AppLogo {app} {locale} size={58} framed={false} decorative />
							<div class="min-w-0 space-y-1">
								<h1 class="truncate text-xl font-bold tracking-tight text-foreground sm:text-2xl" dir="auto">
									{localized(app.name)}
								</h1>
								<p class="text-sm font-medium text-foreground/85" dir="auto">
									{localized(subscription.name)}
								</p>
								{#if formattedDuration || formattedWarranty}
									<div class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
										{#if formattedDuration}
											<span>{formattedDuration}</span>
										{/if}
										{#if formattedDuration && formattedWarranty}
											<span aria-hidden="true">·</span>
										{/if}
										{#if formattedWarranty}
											<span class="inline-flex items-center gap-1 font-medium text-[var(--store-verified)]">
												<BadgeCheck class="size-3.5" aria-hidden="true" />
												<span>{formattedWarranty}</span>
											</span>
										{/if}
									</div>
								{/if}
							</div>
						</div>

						<span class={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ${originBadgeClasses()}`}>
							{formatOriginBadge(eligibility.offerOrigin, locale)}
						</span>
					</div>

					<!-- Inline Plan Switcher (only when multiple plans exist) -->
					{#if orderableOffers.length > 1}
						<div class="relative z-[1] mt-5">
							<div class="scrollbar-none -mx-1 flex items-center gap-1.5 overflow-x-auto px-1 pb-1 sm:flex-wrap sm:overflow-visible">
								{#each orderableOffers as candidate (candidate.id)}
									{@const isSelected = candidate.id === subscription.id}
									{@const creditLabel = formatStoreCreditAmount(candidate.creditValue, locale)}
									{@const priceLabel = formatStorePrice(candidate.price, locale)}
									<button
										type="button"
										aria-pressed={isSelected}
										onclick={() => switchOffer(candidate.id)}
										class={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-2 rounded-full px-3 text-xs font-medium transition-colors ${
											isSelected
												? "bg-foreground text-background"
												: "bg-[var(--canvas)]/70 text-muted-foreground hover:bg-[var(--canvas)] hover:text-foreground"
										}`}
									>
										<span dir="auto" class="max-w-[11rem] truncate">
											{creditLabel ?? localized(candidate.name)}
										</span>
										{#if priceLabel}
											<span dir="ltr" class="store-nums font-semibold opacity-85">
												{priceLabel}
											</span>
										{/if}
									</button>
								{/each}
							</div>
						</div>
					{/if}

					<!-- Quantity & Monumental Total Strip -->
					<div class="relative z-[1] mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[var(--canvas)]/72 px-4 py-4 sm:px-5">
						<div class="space-y-2">
							<div class="flex items-center gap-3">
								<span class="text-xs font-medium text-muted-foreground">
									{m.checkout_quantity({}, { locale })}
								</span>
								<div class="inline-flex items-center rounded-full bg-[var(--store-surface-elevated)] p-0.5">
									<button
										type="button"
										disabled={quantityState <= minQty}
										onclick={() => adjustQuantity(-1)}
										aria-label={m.store_quantity_decrease({}, { locale })}
										class="grid size-8 cursor-pointer place-items-center rounded-full text-foreground transition-colors hover:bg-[var(--store-surface-hover)] disabled:cursor-not-allowed disabled:opacity-35"
									>
										<Minus class="size-3.5" />
									</button>
									<span class="store-nums min-w-[2.5rem] text-center text-sm font-bold text-foreground">
										{calculation.quantity}
									</span>
									<button
										type="button"
										disabled={maxQty !== undefined && quantityState >= maxQty}
										onclick={() => adjustQuantity(1)}
										aria-label={m.store_quantity_increase({}, { locale })}
										class="grid size-8 cursor-pointer place-items-center rounded-full text-foreground transition-colors hover:bg-[var(--store-surface-hover)] disabled:cursor-not-allowed disabled:opacity-35"
									>
										<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" class="size-3.5" aria-hidden="true">
											<path d="M8 3.25v9.5M3.25 8h9.5" />
										</svg>
									</button>
								</div>
							</div>

							{#if subscription.bulkDiscounts?.length}
								<div class="flex flex-wrap items-center gap-1.5">
									{#each subscription.bulkDiscounts as tier (tier.minQuantity)}
										{@const activeTier = calculation.quantity >= tier.minQuantity}
										<button
											type="button"
											onclick={() => setTargetQuantity(tier.minQuantity)}
											class={`store-nums cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
												activeTier
													? "bg-primary/16 text-primary dark:bg-[#7da6ff]/18 dark:text-[#a8c5ff]"
													: "bg-[var(--store-surface-elevated)] text-muted-foreground hover:text-foreground"
											}`}
										>
											{formatStoreBulkTier(tier, locale)}
										</button>
									{/each}
								</div>
							{:else if subscription.creditValue !== undefined && (maxQty === undefined || maxQty >= 10)}
								<div class="flex items-center gap-1.5">
									{#each [1, 5, 10] as preset (preset)}
										<button
											type="button"
											onclick={() => setTargetQuantity(preset)}
											class={`store-nums cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
												calculation.quantity === preset
													? "bg-primary/16 text-primary"
													: "bg-[var(--store-surface-elevated)] text-muted-foreground hover:text-foreground"
											}`}
										>
											×{preset}
										</button>
									{/each}
								</div>
							{/if}
						</div>

						<div class="store-nums flex flex-col items-end text-end">
							<span class="text-[11px] font-medium text-muted-foreground">
								{m.checkout_price({}, { locale })}
							</span>
							<span dir="ltr" class="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
								<bdi>{formatMoney(calculation.total, calculation.currency)}</bdi>
							</span>
							{#if calculation.discountAmount > 0}
								<span class="mt-0.5 text-[11px] font-semibold text-[var(--store-verified)]">
									<bdi>{formatStoreSavedBadge(
										formatMoney(calculation.discountAmount, calculation.currency),
										locale,
									)}</bdi>
								</span>
							{:else if calculation.bonusUnits > 0}
								<span class="mt-0.5 text-[11px] font-semibold text-primary">
									<bdi>{m.store_bonus_units_applied({ count: calculation.bonusUnits }, { locale })}</bdi>
								</span>
							{:else if calculation.quantity > 1}
								<span dir="ltr" class="mt-0.5 text-[11px] text-muted-foreground">
									<bdi>{formatMoney(calculation.unitPrice, calculation.currency)} × {calculation.quantity}</bdi>
								</span>
							{/if}
						</div>
					</div>
				</section>

				<!-- 2. Local Transfer Wallet Selector & Compact Transfer Details -->
				<section class="rounded-3xl bg-[var(--store-surface-elevated)] p-5 sm:p-6">
					<h2 class="text-sm font-bold text-foreground sm:text-base">
						{m.checkout_wallet_heading({}, { locale })}
					</h2>

					<div role="radiogroup" aria-label={m.checkout_wallet_heading({}, { locale })} class="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
						{#each enabledMethods as method (method.id)}
							{@const isSelected = selectedMethod?.id === method.id}
							{@const isConfigured = isPaymentMethodConfigured(method)}
							<button
								type="button"
								role="radio"
								aria-checked={isSelected}
								onclick={() => selectMethod(method.id)}
								class={`group relative flex cursor-pointer items-center gap-3 rounded-2xl p-3.5 text-start transition-[background-color,box-shadow,transform] duration-150 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
									isSelected
										? "bg-[color-mix(in_srgb,var(--canvas)_84%,var(--primary)_16%)] ring-1.5 ring-primary/65"
										: "bg-[var(--canvas)]/65 hover:bg-[var(--canvas)]/90"
								}`}
							>
								<WalletMark methodId={method.id} size={38} />
								<div class="min-w-0 flex-1">
									<div class="flex items-center justify-between gap-2">
										<span class="text-sm font-bold text-foreground">
											{localized(method.name)}
										</span>
										{#if isSelected}
											<span class="grid size-4.5 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
												<Check class="size-2.5 stroke-[3]" />
											</span>
										{/if}
									</div>
									<span
										class={`mt-0.5 block text-[11px] font-medium ${
											isConfigured
												? "text-[var(--store-verified)]"
												: "text-muted-foreground"
										}`}
									>
										{isConfigured
											? m.checkout_wallet_configured({}, { locale })
											: m.checkout_wallet_pending({}, { locale })}
									</span>
								</div>
							</button>
						{/each}
					</div>

					<!-- Show transfer fields cleanly when configured, or one crisp line when pending -->
					{#if selectedMethod}
						{#if selectedMethodConfigured}
							<div class="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
								{#each selectedMethod.fields as field (field.id)}
									{@const hasValue = Boolean(field.value?.trim())}
									{@const copyId = `${selectedMethod.id}-${field.id}`}
									{#if hasValue && field.value}
										<div class="flex items-center justify-between gap-2 rounded-xl bg-[var(--canvas)]/70 px-3.5 py-2.5">
											<div class="min-w-0">
												<span class="block text-[10px] text-muted-foreground">
													{localized(field.label)}
												</span>
												<p class="store-nums truncate text-xs font-bold text-foreground" dir={field.dir ?? "auto"}>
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
													class="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-full bg-[var(--store-surface-elevated)] px-2.5 text-[10px] font-semibold text-foreground transition-colors hover:bg-[var(--store-surface-hover)]"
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
							<p class="mt-3.5 flex items-center gap-2 rounded-xl bg-[var(--canvas)]/60 px-3.5 py-2.5 text-xs text-muted-foreground">
								<Info class="size-3.5 shrink-0 text-primary" aria-hidden="true" />
								<span>{m.checkout_block_payment_unconfigured({}, { locale })}</span>
							</p>
						{/if}
					{/if}
				</section>

				<!-- 3. Primary WhatsApp Action & Direct Copy -->
				<section class="space-y-3">
					{#if eligibility.canSubmitFinancialOrder && whatsappLaunchUrl}
						<Button
							href={whatsappLaunchUrl}
							target="_blank"
							rel="noopener noreferrer"
							onpointerenter={updateInkOrigin}
							class="mulverse-ink-pill h-13 w-full cursor-pointer rounded-2xl text-sm font-semibold sm:text-base"
						>
							<span>{m.checkout_whatsapp_send_cta({}, { locale })}</span>
							<ArrowUpRight class="ms-1.5 size-4 rtl:-scale-x-100" aria-hidden="true" />
						</Button>
					{:else}
						<Button
							disabled
							class="h-13 w-full rounded-2xl text-sm font-semibold sm:text-base"
						>
							<span>{m.checkout_whatsapp_send_blocked_cta({}, { locale })}</span>
						</Button>
					{/if}

					<div class="flex flex-wrap items-center justify-between gap-3 px-1">
						<p class="flex min-w-0 flex-1 items-center gap-1.5 text-xs text-muted-foreground">
							{#if primaryBlockReason}
								<CircleAlert class="size-3.5 shrink-0 text-[var(--store-signal)]" aria-hidden="true" />
								<span>{primaryBlockReason}</span>
							{:else}
								<Info class="size-3.5 shrink-0 text-primary" aria-hidden="true" />
								<span>{m.checkout_receipt_reminder({}, { locale })}</span>
							{/if}
						</p>

						<button
							type="button"
							onclick={() =>
								copyText(
									"wa-message",
									whatsappMessage,
									m.checkout_whatsapp_copied_toast({}, { locale }),
								)}
							class="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[var(--store-surface-elevated)] px-3 text-xs font-medium text-foreground transition-colors hover:bg-[var(--store-surface-hover)]"
						>
							{#if copiedKey === "wa-message"}
								<Check class="size-3.5 text-[var(--store-verified)]" aria-hidden="true" />
								<span>{m.checkout_copied_action({}, { locale })}</span>
							{:else}
								<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="size-3.5" aria-hidden="true">
									<rect x="5.25" y="5.25" width="8" height="8" rx="1.5" />
									<path d="M10.75 5.25V3.75a1.5 1.5 0 0 0-1.5-1.5h-5.5a1.5 1.5 0 0 0-1.5 1.5v5.5a1.5 1.5 0 0 0 1.5 1.5h1.5" />
								</svg>
								<span>{m.checkout_copy_order_summary({}, { locale })}</span>
							{/if}
						</button>
					</div>
				</section>

				<!-- 4. Collapsible Secondary Details (Hidden cleanly until needed) -->
				<Accordion type="multiple" class="space-y-2.5">
					<AccordionItem value="optional-note" class="overflow-hidden rounded-2xl border-b-0 bg-[var(--store-surface-elevated)]">
						<AccordionTrigger class="px-5 py-3.5 text-xs font-semibold text-foreground hover:no-underline sm:text-[13px]">
							{m.checkout_optional_details_heading({}, { locale })}
						</AccordionTrigger>
						<AccordionContent class="space-y-3.5 px-5 pb-5">
							<div class="space-y-1.5">
								<Label for="checkout-account-handle" class="text-xs font-medium text-muted-foreground">
									{m.checkout_account_label({}, { locale })}
								</Label>
								<Input
									id="checkout-account-handle"
									bind:value={accountHandle}
									placeholder={m.checkout_account_placeholder({}, { locale })}
									class="h-11 rounded-xl border-0 bg-[var(--canvas)]/75 text-sm shadow-none focus-visible:ring-2 focus-visible:ring-ring"
								/>
							</div>

							<div class="space-y-1.5">
								<Label for="checkout-customer-note" class="text-xs font-medium text-muted-foreground">
									{m.checkout_note_label({}, { locale })}
								</Label>
								<Textarea
									id="checkout-customer-note"
									bind:value={customerNote}
									rows={2}
									placeholder={m.checkout_note_placeholder({}, { locale })}
									class="min-h-[4rem] rounded-xl border-0 bg-[var(--canvas)]/75 text-sm shadow-none focus-visible:ring-2 focus-visible:ring-ring"
								/>
							</div>
						</AccordionContent>
					</AccordionItem>

					<AccordionItem value="transfer-readiness" class="overflow-hidden rounded-2xl border-b-0 bg-[var(--store-surface-elevated)]">
						<AccordionTrigger class="px-5 py-3.5 text-xs font-semibold text-foreground hover:no-underline sm:text-[13px]">
							{m.checkout_secondary_details_heading({}, { locale })}
						</AccordionTrigger>
						<AccordionContent class="space-y-4 px-5 pb-5 text-xs">
							{#if selectedMethod}
								<div class="space-y-2">
									<h3 class="font-semibold text-foreground">
										{m.checkout_transfer_steps_heading({}, { locale })}
									</h3>
									<ol class="space-y-1.5 leading-5 text-muted-foreground">
										{#each selectedMethod.instructions[locale] as stepText, index}
											<li class="flex items-start gap-2">
												<span class="store-nums mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-[var(--canvas)]/75 text-[10px] font-semibold text-foreground">
													{index + 1}
												</span>
												<span>{stepText}</span>
											</li>
										{/each}
									</ol>
								</div>
							{/if}

							<div class="space-y-2 pt-1">
								<h3 class="font-semibold text-foreground">
									{m.checkout_checklist_heading({}, { locale })}
								</h3>
								<ul class="space-y-1.5 text-[11px]">
									<li class="flex items-center gap-2">
										{#if eligibility.isOfferConfirmed}
											<Check class="size-3.5 shrink-0 text-[var(--store-verified)]" aria-hidden="true" />
											<span class="text-foreground">{m.checkout_check_offer_confirmed({}, { locale })}</span>
										{:else}
											<CircleAlert class="size-3.5 shrink-0 text-[var(--store-signal)]" aria-hidden="true" />
											<span class="text-muted-foreground">{formatEligibilityReason("offer-not-confirmed", locale)}</span>
										{/if}
									</li>
									<li class="flex items-center gap-2">
										{#if eligibility.isWhatsappConfigured}
											<Check class="size-3.5 shrink-0 text-[var(--store-verified)]" aria-hidden="true" />
											<span class="text-foreground">{m.checkout_check_whatsapp_ready({}, { locale })}</span>
										{:else}
											<CircleAlert class="size-3.5 shrink-0 text-[var(--store-signal)]" aria-hidden="true" />
											<span class="text-muted-foreground">{formatEligibilityReason("whatsapp-unconfigured", locale)}</span>
										{/if}
									</li>
									<li class="flex items-center gap-2">
										{#if eligibility.isMethodConfigured}
											<Check class="size-3.5 shrink-0 text-[var(--store-verified)]" aria-hidden="true" />
											<span class="text-foreground">{m.checkout_check_wallet_ready({}, { locale })}</span>
										{:else}
											<CircleAlert class="size-3.5 shrink-0 text-[var(--store-signal)]" aria-hidden="true" />
											<span class="text-muted-foreground">{formatEligibilityReason("payment-method-unconfigured", locale)}</span>
										{/if}
									</li>
								</ul>
							</div>
						</AccordionContent>
					</AccordionItem>
				</Accordion>
			{:else}
				<div class="rounded-3xl bg-[var(--store-surface-elevated)] p-6 text-center sm:p-8">
					<h1 class="text-lg font-bold text-foreground">
						{m.checkout_offer_missing({}, { locale })}
					</h1>
					<p class="mt-2 text-sm leading-6 text-muted-foreground">
						{m.checkout_payment_unavailable_description({}, { locale })}
					</p>
					<div class="mt-6">
						<Button
							class="h-10 cursor-pointer rounded-full px-6 text-xs font-semibold"
							onclick={() => goto("/")}
						>
							{m.checkout_back_to_store({}, { locale })}
						</Button>
					</div>
				</div>
			{/if}
		</div>
	</main>

	<StoreFooter {locale} />
</div>
