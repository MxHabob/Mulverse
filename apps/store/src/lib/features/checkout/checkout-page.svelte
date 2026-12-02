<script lang="ts">
import { afterNavigate, goto, replaceState } from "$app/navigation";
import { page } from "$app/state";
import { prefersReducedMotion, toast } from "@mulverse/ui";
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
  formatStoreStock,
  formatStoreWarranty,
} from "#lib/catalog-format.js";
import { getAppMetrics } from "#lib/catalog-helpers.js";
import AppLogo from "#lib/components/app-logo.svelte";
import CategoryIcon from "#lib/components/category-icon.svelte";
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
const formattedWarranty = $derived(
  formatStoreWarranty(subscription?.warranty, locale),
);
const formattedDuration = $derived(
  formatStoreDuration(subscription?.duration, locale),
);
const stockInfo = $derived(
  subscription ? formatStoreStock(subscription, locale) : undefined,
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
    return "border-[color-mix(in_oklch,var(--store-verified)_40%,transparent)] bg-[color-mix(in_oklch,var(--store-verified)_12%,transparent)] text-[var(--store-verified)]";
  }
  if (eligibility.offerOrigin === "reference") {
    return "border-primary/35 bg-primary/10 text-primary dark:border-[#7da6ff]/40 dark:bg-[#7da6ff]/12 dark:text-[#a8c5ff]";
  }
  return "border-dashed border-[var(--store-hairline-strong)] bg-[var(--store-surface-subtle)] text-muted-foreground";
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
		<div class="space-y-6 sm:space-y-8">
			<!-- Editorial Breadcrumb & Progress Bar -->
			<div class="flex flex-wrap items-center justify-between gap-3">
				<div class="flex flex-wrap items-center gap-2">
					<Button
						variant="outline"
						size="sm"
						class="h-9 cursor-pointer rounded-full border-[var(--store-hairline-strong)] bg-[var(--store-surface-elevated)] px-4 text-xs font-medium shadow-none"
						onclick={() => goto("/")}
					>
						<ArrowRight class="me-1.5 size-3.5 rotate-180 rtl:rotate-0" aria-hidden="true" />
						<span>{m.checkout_back_to_store({}, { locale })}</span>
					</Button>

					{#if app}
						<Button
							variant="ghost"
							size="sm"
							class="h-9 cursor-pointer rounded-full px-3.5 text-xs font-medium text-muted-foreground hover:text-foreground"
							onclick={() => goto(`/?app=${encodeURIComponent(app.slug)}`)}
						>
							<span>{m.checkout_change_plan({}, { locale })}</span>
						</Button>
					{/if}
				</div>

				{#if subscriptionIsOrderable}
					<ol class="hidden items-center gap-2 text-xs font-medium sm:flex">
						<li class="inline-flex items-center gap-1.5 rounded-full border border-[var(--store-hairline-strong)] bg-[var(--store-surface-elevated)] px-3 py-1 text-foreground">
							<span class="grid size-4 place-items-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">1</span>
							<span>{m.checkout_step_plan({}, { locale })}</span>
						</li>
						<span class="text-muted-foreground/45" aria-hidden="true">→</span>
						<li class="inline-flex items-center gap-1.5 rounded-full border border-[var(--store-hairline-strong)] bg-[var(--store-surface-elevated)] px-3 py-1 text-foreground">
							<span class="grid size-4 place-items-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">2</span>
							<span>{m.checkout_step_transfer({}, { locale })}</span>
						</li>
						<span class="text-muted-foreground/45" aria-hidden="true">→</span>
						<li class="inline-flex items-center gap-1.5 rounded-full border border-[var(--store-hairline)] bg-[var(--store-surface-subtle)] px-3 py-1 text-muted-foreground">
							<span class="grid size-4 place-items-center rounded-full border border-[var(--store-hairline-strong)] text-[10px] font-bold">3</span>
							<span>{m.checkout_step_whatsapp({}, { locale })}</span>
						</li>
					</ol>
				{/if}
			</div>

			<!-- Editorial Hero Heading -->
			<header class="space-y-2.5 border-b border-[var(--store-hairline)] pb-6">
				<span class="inline-flex items-center gap-2 rounded-full border border-[var(--store-hairline-strong)] bg-[var(--store-surface-elevated)] px-3 py-1 text-xs font-medium text-foreground/90">
					<span class="size-1.5 rounded-full bg-primary" aria-hidden="true"></span>
					<span>{m.checkout_eyebrow({}, { locale })}</span>
				</span>
				<h1 class="text-2xl font-bold tracking-tight text-foreground sm:text-4xl">
					{m.checkout_title({}, { locale })}
				</h1>
				<p class="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
					{m.checkout_description({}, { locale })}
				</p>
			</header>

			{#if app && subscription && subscriptionIsOrderable && calculation}
				<div class="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
					<!-- START COLUMN: Plan / Quantity Adjuster + Wallet Transfer + Activation Notes -->
					<div class="space-y-6 lg:col-span-7">
						<!-- 1. Selected App, Plan Switcher & Quantity Builder -->
						<section
							style={`--checkout-accent:${appAccent}`}
							class="relative overflow-hidden rounded-2xl border border-[var(--store-hairline-strong)] bg-[var(--store-surface-elevated)] p-5 shadow-[var(--store-specular)] sm:p-6"
						>
							<div
								class="pointer-events-none absolute inset-x-0 top-0 h-28 opacity-55"
								style={`background: radial-gradient(ellipse 60% 90% at 15% 0%, color-mix(in oklch, ${appAccent} 14%, transparent), transparent 70%);`}
								aria-hidden="true"
							></div>

							<div class="relative z-[1] flex flex-wrap items-start justify-between gap-4">
								<div class="flex min-w-0 items-center gap-4">
									<AppLogo {app} {locale} size={56} framed={false} decorative />
									<div class="min-w-0 space-y-1">
										<div class="flex flex-wrap items-center gap-2">
											<h2 class="truncate text-lg font-bold text-foreground sm:text-xl" dir="auto">
												{localized(app.name)}
											</h2>
											{#if category}
												<span class="inline-flex items-center gap-1.5 rounded-md border border-[var(--store-hairline)] bg-[var(--store-surface-subtle)] px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
													<span style={`color:${category.accent}`} class="inline-flex items-center">
														<CategoryIcon categoryId={category.id} size={12} />
													</span>
													<span>{localized(category.name)}</span>
												</span>
											{/if}
										</div>
										<p class="text-sm font-semibold text-foreground/90" dir="auto">
											{localized(subscription.name)}
										</p>
									</div>
								</div>

								<span class={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold ${originBadgeClasses()}`}>
									{formatOriginBadge(eligibility.offerOrigin, locale)}
								</span>
							</div>

							<!-- Quick inline plan switcher for offers within same app -->
							{#if orderableOffers.length > 1}
								<div class="relative z-[1] mt-5 border-t border-[var(--store-hairline)] pt-4">
									<div class="mb-2 flex items-center justify-between gap-2">
										<span class="text-xs font-semibold text-foreground">
											{m.checkout_plan_selector_heading({}, { locale })}
										</span>
										<span class="text-[11px] text-muted-foreground">
											{m.checkout_switch_offer_hint({}, { locale })}
										</span>
									</div>

									<div class="scrollbar-none -mx-1 flex items-center gap-1.5 overflow-x-auto px-1 pb-1 sm:flex-wrap sm:overflow-visible">
										{#each orderableOffers as candidate (candidate.id)}
											{@const isSelected = candidate.id === subscription.id}
											{@const creditLabel = formatStoreCreditAmount(candidate.creditValue, locale)}
											{@const priceLabel = formatStorePrice(candidate.price, locale)}
											<button
												type="button"
												aria-pressed={isSelected}
												onclick={() => switchOffer(candidate.id)}
												class={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-2 rounded-full border px-3 text-xs font-medium transition-colors ${
													isSelected
														? "border-primary/70 bg-primary/12 text-foreground ring-1 ring-primary/25"
														: "border-[var(--store-hairline)] bg-[var(--store-surface)] text-muted-foreground hover:border-foreground/30 hover:text-foreground"
												}`}
											>
												<span dir="auto" class="max-w-[11rem] truncate">
													{creditLabel ?? localized(candidate.name)}
												</span>
												{#if priceLabel}
													<span dir="ltr" class="store-nums font-semibold text-foreground/85">
														{priceLabel}
													</span>
												{/if}
											</button>
										{/each}
									</div>
								</div>
							{/if}

							<!-- Live Quantity & Bulk Tiers Controls -->
							<div class="relative z-[1] mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--store-hairline)] pt-4">
								<div class="flex items-center gap-3">
									<span class="text-xs font-semibold text-foreground">
										{m.checkout_quantity({}, { locale })}
									</span>
									<div class="inline-flex items-center rounded-full border border-[var(--store-hairline-strong)] bg-[var(--store-surface)] p-0.5">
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
												class={`store-nums cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
													activeTier
														? "border-primary/60 bg-primary/14 text-primary dark:border-[#7da6ff]/55 dark:bg-[#7da6ff]/16 dark:text-[#a8c5ff]"
														: "border-[var(--store-hairline)] bg-[var(--store-surface)] text-muted-foreground hover:border-primary/40 hover:text-foreground"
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
												class={`store-nums cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
													calculation.quantity === preset
														? "border-primary/60 bg-primary/14 text-primary"
														: "border-[var(--store-hairline)] bg-[var(--store-surface)] text-muted-foreground hover:text-foreground"
												}`}
											>
												×{preset}
											</button>
										{/each}
									</div>
								{/if}
							</div>
						</section>

						<!-- 2. Local Transfer Methods (Jeeb / Jawali) -->
						<section class="rounded-2xl border border-[var(--store-hairline-strong)] bg-[var(--store-surface-elevated)] p-5 shadow-[var(--store-specular)] sm:p-6">
							<div class="space-y-1">
								<h2 class="text-base font-bold text-foreground sm:text-lg">
									{m.checkout_wallet_heading({}, { locale })}
								</h2>
								<p class="text-xs leading-5 text-muted-foreground sm:text-[13px]">
									{m.checkout_wallet_subheading({}, { locale })}
								</p>
							</div>

							<div role="radiogroup" aria-label={m.checkout_wallet_heading({}, { locale })} class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
								{#each enabledMethods as method (method.id)}
									{@const isSelected = selectedMethod?.id === method.id}
									{@const isConfigured = isPaymentMethodConfigured(method)}
									<button
										type="button"
										role="radio"
										aria-checked={isSelected}
										onclick={() => selectMethod(method.id)}
										class={`group relative flex cursor-pointer items-start gap-3.5 rounded-xl border p-4 text-start transition-[border-color,background-color,box-shadow,transform] duration-150 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
											isSelected
												? "border-primary/70 bg-[color-mix(in_srgb,var(--store-surface-elevated)_92%,var(--primary)_8%)] ring-1 ring-primary/25"
												: "border-[var(--store-hairline-strong)] bg-[var(--store-surface)] hover:border-foreground/30 hover:bg-[var(--store-surface-hover)]"
										}`}
									>
										<WalletMark methodId={method.id} size={40} />
										<div class="min-w-0 flex-1 space-y-1">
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
											<p class="text-xs leading-5 text-muted-foreground">
												{localized(method.shortDescription)}
											</p>
											<span
												class={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium ${
													isConfigured
														? "border-[color-mix(in_oklch,var(--store-verified)_35%,transparent)] bg-[color-mix(in_oklch,var(--store-verified)_10%,transparent)] text-[var(--store-verified)]"
														: "border-[var(--store-hairline)] bg-[var(--store-surface-subtle)] text-muted-foreground"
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

							<!-- Selected Wallet Transfer Details + Copy Buttons + Manual Receipt Instructions -->
							{#if selectedMethod}
								<div class="mt-5 space-y-4 rounded-xl border border-[var(--store-hairline)] bg-[var(--store-surface)] p-4 sm:p-5">
									<div class="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
										{#each selectedMethod.fields as field (field.id)}
											{@const hasValue = Boolean(field.value?.trim())}
											{@const copyId = `${selectedMethod.id}-${field.id}`}
											<div class="flex flex-col justify-between gap-2 rounded-xl border border-[var(--store-hairline)] bg-[var(--store-surface-elevated)] p-3">
												<div class="space-y-1">
													<span class="block text-[10px] font-medium text-muted-foreground">
														{localized(field.label)}
													</span>
													{#if hasValue && field.value}
														<p class="store-nums break-all text-xs font-bold text-foreground" dir={field.dir ?? "auto"}>
															{field.value}
														</p>
													{:else}
														<p class="text-[11px] font-medium text-muted-foreground/85">
															{m.checkout_field_pending({}, { locale })}
														</p>
													{/if}
												</div>

												{#if field.copyable}
													<button
														type="button"
														disabled={!hasValue}
														onclick={() => {
															if (field.value) {
																void copyText(
																	copyId,
																	field.value,
																	m.checkout_copied_toast({ label: localized(field.label) }, { locale }),
																);
															}
														}}
														class="inline-flex h-7 w-fit cursor-pointer items-center gap-1 rounded-full border border-[var(--store-hairline-strong)] bg-[var(--store-surface)] px-2.5 text-[10px] font-semibold text-foreground transition-colors hover:border-foreground/35 disabled:cursor-not-allowed disabled:opacity-40"
													>
														{#if copiedKey === copyId}
															<Check class="size-3 text-[var(--store-verified)]" aria-hidden="true" />
															<span>{m.checkout_copied_action({}, { locale })}</span>
														{:else}
															<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="size-3" aria-hidden="true">
																<rect x="5.25" y="5.25" width="8" height="8" rx="1.5" />
																<path d="M10.75 5.25V3.75a1.5 1.5 0 0 0-1.5-1.5h-5.5a1.5 1.5 0 0 0-1.5 1.5v5.5a1.5 1.5 0 0 0 1.5 1.5h1.5" />
															</svg>
															<span>{m.checkout_copy_action({}, { locale })}</span>
														{/if}
													</button>
												{/if}
											</div>
										{/each}
									</div>

									<div class="space-y-2 border-t border-[var(--store-hairline)] pt-3.5">
										<h3 class="text-xs font-semibold text-foreground">
											{m.checkout_transfer_steps_heading({}, { locale })}
										</h3>
										<ol class="space-y-1.5 text-xs leading-5 text-muted-foreground">
											{#each selectedMethod.instructions[locale] as stepText, index}
												<li class="flex items-start gap-2">
													<span class="store-nums mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border border-[var(--store-hairline-strong)] bg-[var(--store-surface-elevated)] text-[10px] font-semibold text-foreground">
														{index + 1}
													</span>
													<span>{stepText}</span>
												</li>
											{/each}
										</ol>
									</div>
								</div>
							{/if}
						</section>

						<!-- 3. Optional Activation Target & Note -->
						<section class="rounded-2xl border border-[var(--store-hairline-strong)] bg-[var(--store-surface-elevated)] p-5 shadow-[var(--store-specular)] sm:p-6">
							<h2 class="text-base font-bold text-foreground sm:text-lg">
								{m.checkout_optional_details_heading({}, { locale })}
							</h2>

							<div class="mt-4 grid grid-cols-1 gap-4">
								<div class="space-y-1.5">
									<Label for="checkout-account-handle" class="text-xs font-medium text-foreground">
										{m.checkout_account_label({}, { locale })}
									</Label>
									<Input
										id="checkout-account-handle"
										bind:value={accountHandle}
										placeholder={m.checkout_account_placeholder({}, { locale })}
										class="h-10 rounded-xl border-[var(--store-hairline-strong)] bg-[var(--store-surface)] text-sm shadow-none"
									/>
								</div>

								<div class="space-y-1.5">
									<Label for="checkout-customer-note" class="text-xs font-medium text-foreground">
										{m.checkout_note_label({}, { locale })}
									</Label>
									<Textarea
										id="checkout-customer-note"
										bind:value={customerNote}
										rows={2}
										placeholder={m.checkout_note_placeholder({}, { locale })}
										class="min-h-[4.25rem] rounded-xl border-[var(--store-hairline-strong)] bg-[var(--store-surface)] text-sm shadow-none"
									/>
								</div>
							</div>
						</section>
					</div>

					<!-- END COLUMN: Sticky Order Receipt, Readiness Checklist & WhatsApp Dispatcher -->
					<aside class="space-y-5 lg:sticky lg:top-[calc(var(--store-header-height)+1.25rem)] lg:col-span-5">
						<!-- Commercial Receipt Summary -->
						<section class="overflow-hidden rounded-2xl border border-[var(--store-hairline-strong)] bg-[var(--store-surface-elevated)] shadow-[var(--store-specular)]">
							<div class="border-b border-[var(--store-hairline)] px-5 py-4 sm:px-6">
								<h2 class="text-sm font-bold text-foreground sm:text-base">
									{m.checkout_summary_heading({}, { locale })}
								</h2>
							</div>

							<div class="space-y-4 p-5 sm:p-6">
								<dl class="space-y-2.5 text-xs sm:text-[13px]">
									{#if formattedDuration}
										<div class="flex items-center justify-between gap-2">
											<dt class="text-muted-foreground">{m.checkout_duration({}, { locale })}</dt>
											<dd class="font-semibold text-foreground">{formattedDuration}</dd>
										</div>
									{/if}
									{#if formattedWarranty}
										<div class="flex items-center justify-between gap-2">
											<dt class="text-muted-foreground">{m.checkout_warranty({}, { locale })}</dt>
											<dd class="inline-flex items-center gap-1 font-semibold text-[var(--store-verified)]">
												<BadgeCheck class="size-3.5" aria-hidden="true" />
												<span>{formattedWarranty}</span>
											</dd>
										</div>
									{/if}
									{#if stockInfo}
										<div class="flex items-center justify-between gap-2">
											<dt class="text-muted-foreground">{m.store_status_label({}, { locale })}</dt>
											<dd class="store-nums font-medium text-foreground">{stockInfo.label}</dd>
										</div>
									{/if}
									<div class="flex items-center justify-between gap-2">
										<dt class="text-muted-foreground">{m.store_unit_price_label({}, { locale })}</dt>
										<dd dir="ltr" class="store-nums font-semibold text-foreground">
											<bdi>{formatMoney(calculation.unitPrice, calculation.currency)}</bdi>
										</dd>
									</div>
									<div class="flex items-center justify-between gap-2">
										<dt class="text-muted-foreground">{m.checkout_quantity({}, { locale })}</dt>
										<dd class="store-nums font-semibold text-foreground">
											{calculation.quantity}
											{#if calculation.bonusUnits > 0}
												<span class="ms-1 text-primary">
													<bdi>({m.store_bonus_units_applied({ count: calculation.bonusUnits }, { locale })})</bdi>
												</span>
											{/if}
										</dd>
									</div>
									{#if selectedMethod}
										<div class="flex items-center justify-between gap-2">
											<dt class="text-muted-foreground">{m.checkout_wallet_heading({}, { locale })}</dt>
											<dd class="font-semibold text-foreground">{localized(selectedMethod.name)}</dd>
										</div>
									{/if}
									{#if calculation.discountAmount > 0}
										<div class="flex items-center justify-between gap-2 text-[var(--store-verified)]">
											<dt>{m.store_bulk_heading({}, { locale })}</dt>
											<dd class="store-nums font-semibold">
												<bdi>{formatStoreSavedBadge(
													formatMoney(calculation.discountAmount, calculation.currency),
													locale,
												)}</bdi>
											</dd>
										</div>
									{/if}
								</dl>

								<div class="flex items-baseline justify-between gap-3 border-t border-[var(--store-hairline)] pt-4">
									<span class="text-sm font-semibold text-foreground">
										{m.checkout_price({}, { locale })}
									</span>
									<span dir="ltr" class="store-nums text-2xl font-bold tracking-tight text-foreground">
										<bdi>{formatMoney(calculation.total, calculation.currency)}</bdi>
									</span>
								</div>
							</div>
						</section>

						<!-- Live WhatsApp Composer & Gated Action -->
						<section class="overflow-hidden rounded-2xl border border-[var(--store-hairline-strong)] bg-[var(--store-surface-elevated)] p-5 shadow-[var(--store-specular)] sm:p-6">
							<div class="flex items-center justify-between gap-2">
								<h2 class="text-sm font-bold text-foreground">
									{m.checkout_whatsapp_preview_heading({}, { locale })}
								</h2>
								<button
									type="button"
									onclick={() =>
										copyText(
											"wa-message",
											whatsappMessage,
											m.checkout_whatsapp_copied_toast({}, { locale }),
										)}
									class="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--store-hairline-strong)] bg-[var(--store-surface)] px-3 text-xs font-semibold text-foreground transition-colors hover:border-foreground/35"
								>
									{#if copiedKey === "wa-message"}
										<Check class="size-3.5 text-[var(--store-verified)]" aria-hidden="true" />
										<span>{m.checkout_copied_action({}, { locale })}</span>
									{:else}
										<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="size-3.5" aria-hidden="true">
											<rect x="5.25" y="5.25" width="8" height="8" rx="1.5" />
											<path d="M10.75 5.25V3.75a1.5 1.5 0 0 0-1.5-1.5h-5.5a1.5 1.5 0 0 0-1.5 1.5v5.5a1.5 1.5 0 0 0 1.5 1.5h1.5" />
										</svg>
										<span>{m.checkout_whatsapp_copy_message({}, { locale })}</span>
									{/if}
								</button>
							</div>

							<pre class="mt-3 max-h-56 overflow-y-auto whitespace-pre-wrap rounded-xl border border-[var(--store-hairline)] bg-[var(--store-surface)] p-3.5 font-sans text-xs leading-6 text-foreground/90">{whatsappMessage}</pre>

							<div class="mt-4 space-y-3">
								{#if eligibility.canSubmitFinancialOrder && whatsappLaunchUrl}
									<Button
										href={whatsappLaunchUrl}
										target="_blank"
										rel="noopener noreferrer"
										onpointerenter={updateInkOrigin}
										class="mulverse-ink-pill h-11 w-full cursor-pointer rounded-full text-sm font-semibold"
									>
										<span>{m.checkout_whatsapp_send_cta({}, { locale })}</span>
										<ArrowUpRight class="ms-1.5 size-4 rtl:-scale-x-100" aria-hidden="true" />
									</Button>
								{:else}
									<Button
										disabled
										class="h-11 w-full rounded-full text-sm font-semibold"
									>
										<span>{m.checkout_whatsapp_send_blocked_cta({}, { locale })}</span>
									</Button>
								{/if}

								<div class="flex items-start gap-2 rounded-xl border border-[var(--store-hairline)] bg-[var(--store-surface-subtle)] px-3.5 py-2.5 text-[11px] leading-5 text-muted-foreground">
									<Info class="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
									<p>{m.checkout_receipt_reminder({}, { locale })}</p>
								</div>
							</div>

							<!-- Transparent Commercial Readiness Checklist -->
							<div class="mt-4 space-y-2.5 border-t border-[var(--store-hairline)] pt-4">
								<h3 class="text-xs font-semibold text-foreground">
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
						</section>
					</aside>
				</div>
			{:else}
				<div class="mx-auto max-w-xl rounded-2xl border border-[var(--store-hairline-strong)] bg-[var(--store-surface-elevated)] p-6 text-center shadow-[var(--store-specular)] sm:p-8">
					<h2 class="text-lg font-bold text-foreground">
						{m.checkout_offer_missing({}, { locale })}
					</h2>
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
