<script lang="ts">
import { goto } from "$app/navigation";
import { getText } from "@mulverse/catalog";
import { Button } from "@mulverse/ui/components/ui/button";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  CircleAlert,
  Package,
} from "@mulverse/ui/icons";
import {
  formatStoreDuration,
  formatStorePrice,
  formatStoreStock,
  formatStoreWarranty,
} from "#lib/catalog-format.js";
import AppLogo from "#lib/components/app-logo.svelte";
import StoreFooter from "#lib/components/store-footer.svelte";
import StoreHeader from "#lib/components/store-header.svelte";
import {
  getStoreDirection,
  getStoreLocale,
  type StoreLocale,
} from "#lib/i18n.js";
import { m } from "#lib/paraglide/messages.js";
import type { PageData } from "./$types";

let { data }: { data: PageData } = $props();
let locale = $state<StoreLocale>(getStoreLocale());

const verification = $derived(data.verification);
const receiptImageUrl = $derived(data.receiptImageUrl);
const app = $derived(verification.app);
const offer = $derived(verification.offer);
const calculation = $derived(verification.calculation);

function localized(value: Parameters<typeof getText>[0]): string {
  return getText(value, locale);
}

const accountTypeText = $derived.by(() => {
  const attr = offer?.attributes?.find((a) => a.id === "account-type");
  return attr ? localized(attr.value) : undefined;
});
const durationText = $derived(formatStoreDuration(offer?.duration, locale));
const warrantyText = $derived(formatStoreWarranty(offer?.warranty, locale));
const stockInfo = $derived(offer ? formatStoreStock(offer, locale) : undefined);
const unitPriceText = $derived(
  calculation
    ? formatStorePrice(
        { amount: calculation.unitPrice, currency: calculation.currency },
        locale,
      )
    : undefined,
);
const totalPriceText = $derived(
  calculation
    ? formatStorePrice(
        { amount: calculation.total, currency: calculation.currency },
        locale,
      )
    : undefined,
);
const checkoutHref = $derived(
  app && offer
    ? `/checkout?app=${encodeURIComponent(app.slug)}&offer=${encodeURIComponent(offer.id)}${verification.quantity > 1 ? `&qty=${verification.quantity}` : ""}`
    : "/catalog",
);
</script>

<svelte:head>
	<title>
		{app ? localized(app.name) : m.store_title({}, { locale })} — {m.store_title({}, { locale })}
	</title>
	<meta name="robots" content="noindex, nofollow, noarchive" />
</svelte:head>

<div
	class="flex min-h-dvh flex-col bg-transparent text-foreground"
	lang={locale}
	dir={getStoreDirection(locale)}
>
	<StoreHeader />

	<main
		id="main-content"
		class="store-container flex-1 pb-20 pt-[calc(var(--store-header-height)+2rem)]"
	>
		<div class="mx-auto w-full max-w-2xl space-y-6">
			<div class="flex items-center justify-between gap-4 border-b border-[var(--store-hairline)] pb-4">
				<button
					type="button"
					onclick={() => goto("/catalog")}
					class="desk-glass-pill inline-flex cursor-pointer items-center gap-2 rounded-full px-3.5 py-2 text-[13px] font-medium text-foreground"
				>
					<ArrowRight class="size-3.5 bg-transparent rotate-180 rtl:rotate-0" aria-hidden="true" />
					<span>{m.store_nav_apps({}, { locale })}</span>
				</button>
			</div>

			{#if verification.validSignature && app && offer}
				<div
					data-verified-order="true"
					class="flex items-start gap-3 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-4 text-emerald-800 dark:text-emerald-200"
				>
					<Check class="mt-0.5 size-5 shrink-0" aria-hidden="true" />
					<div class="space-y-0.5">
						<h1 class="text-[15px] font-bold">
							{locale === "ar"
								? "طلب موثّق ومطابق لكتالوج المتجر"
								: "Verified Order — Matches Store Catalog"}
						</h1>
						<p class="text-[12.5px] opacity-85">
							{locale === "ar"
								? "جميع الأسعار والمواصفات والكمية أدناه محمية بتوقيع رقمي ومسترجعة من كتالوج مولفيرس المعتمد."
								: "All pricing, specs, and quantities below are cryptographically signed and verified against Mulverse Store."}
						</p>
					</div>
				</div>
			{:else}
				<div
					data-verified-order="false"
					class="flex items-start gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-destructive"
				>
					<CircleAlert class="mt-0.5 size-5 shrink-0" aria-hidden="true" />
					<div class="space-y-0.5">
						<h1 class="text-[15px] font-bold">
							{locale === "ar"
								? "تحذير: رابط غير موثّق أو تم تعديله"
								: "Warning: Unverified or Tampered Order Link"}
						</h1>
						<p class="text-[12.5px] opacity-90">
							{locale === "ar"
								? "لم يطابق التوقيع الرقمي بيانات الكتالوج الأصلية. إذا ظهر منتج أدناه فأسعاره المعروضة مأخوذة مباشرة من الكتالوج الرسمي فقط."
								: "The cryptographic signature did not match. Any displayed price below comes strictly from the official catalog."}
						</p>
					</div>
				</div>
			{/if}

			{#if app && offer}
				<section class="desk-glass-ledger overflow-hidden rounded-3xl p-6 sm:p-7">
					<div class="flex items-center gap-4 border-b border-[var(--store-hairline)] pb-5">
						<AppLogo {app} {locale} size={52} framed={false} animated={false} decorative />
						<div class="min-w-0 flex-1">
							<h2 class="truncate text-[1.35rem] font-bold text-foreground" dir="auto">
								{localized(app.name)}
							</h2>
							<p class="mt-0.5 text-[14.5px] font-medium text-foreground/82" dir="auto">
								{localized(offer.name)}
							</p>
						</div>
					</div>

					<dl class="mt-2 divide-y divide-[var(--store-hairline)] text-[13.5px]">
						<div class="flex items-center justify-between gap-4 py-3.5">
							<dt class="text-foreground/60">{locale === "ar" ? "معرّف العرض الداخلي" : "Internal Offer ID"}</dt>
							<dd class="font-mono text-[12px] font-semibold text-foreground" dir="ltr">{offer.id}</dd>
						</div>

						{#if accountTypeText}
							<div class="flex items-center justify-between gap-4 py-3.5">
								<dt class="text-foreground/60">{locale === "ar" ? "نوع الحساب / التفعيل" : "Account Type"}</dt>
								<dd class="font-semibold text-foreground" dir="auto">{accountTypeText}</dd>
							</div>
						{/if}

						{#if durationText}
							<div class="flex items-center justify-between gap-4 py-3.5">
								<dt class="text-foreground/60">{m.checkout_duration({}, { locale })}</dt>
								<dd class="font-semibold text-foreground">{durationText}</dd>
							</div>
						{/if}

						{#if warrantyText}
							<div class="flex items-center justify-between gap-4 py-3.5">
								<dt class="text-foreground/60">{m.checkout_warranty({}, { locale })}</dt>
								<dd
									class={`inline-flex items-center gap-1 font-semibold ${
										offer.warranty?.kind === "none"
											? "text-foreground/65"
											: "text-[var(--store-verified)]"
									}`}
								>
									{#if offer.warranty?.kind !== "none"}
										<BadgeCheck class="size-4 shrink-0" aria-hidden="true" />
									{/if}
									<span>{warrantyText}</span>
								</dd>
							</div>
						{/if}

						{#if stockInfo}
							<div class="flex items-center justify-between gap-4 py-3.5">
								<dt class="text-foreground/60">{locale === "ar" ? "الحالة والتوفر" : "Availability"}</dt>
								<dd class="inline-flex items-center gap-1.5 font-semibold text-foreground">
									<Package class="size-3.75 shrink-0 opacity-75" aria-hidden="true" />
									<span>{stockInfo.label}</span>
								</dd>
							</div>
						{/if}

						<div class="flex items-center justify-between gap-4 py-3.5">
							<dt class="text-foreground/60">{m.checkout_quantity({}, { locale })}</dt>
							<dd class="store-nums font-semibold text-foreground">
								×{verification.quantity}
								{#if unitPriceText && verification.quantity > 1}
									<span class="ms-1 text-[12px] font-normal text-foreground/58">
										(<bdi>{unitPriceText}</bdi>)
									</span>
								{/if}
							</dd>
						</div>

						<div class="flex items-center justify-between gap-4 py-4">
							<dt class="text-[14px] font-bold text-foreground">{m.checkout_price({}, { locale })}</dt>
							<dd class="store-nums text-[1.4rem] font-bold text-foreground" dir="ltr">
								{#if totalPriceText}
									<bdi>{totalPriceText}</bdi>
									<span class="ms-1 font-mono text-[12px] text-foreground/60">({verification.currency})</span>
								{:else}
									{m.store_price_pending({}, { locale })}
								{/if}
							</dd>
						</div>
					</dl>

					<div class="mt-5 flex flex-wrap gap-3">
						<Button
							href={checkoutHref}
							class="h-11 flex-1 rounded-full bg-foreground text-[13.5px] font-semibold text-background hover:bg-foreground/90"
						>
							{locale === "ar" ? "فتح الباقة في صفحة الدفع" : "Open package in checkout"}
						</Button>
					</div>
				</section>

				{#if verification.validSignature && receiptImageUrl}
					<section
						data-verified-receipt-card
						class="desk-glass-ledger overflow-hidden rounded-3xl p-6 sm:p-7"
					>
						<div class="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--store-hairline)] pb-4">
							<div>
								<h2 class="text-[15.5px] font-bold text-foreground">
									{locale === "ar" ? "صورة سند التحويل المرفقة" : "Attached Transfer Receipt"}
								</h2>
								<p class="mt-0.5 text-[12px] text-foreground/62">
									{locale === "ar"
										? "مرتبطة رقميًا بهذا الطلب ومحفوظة بأمان للمراجعة والتفعيل."
										: "Cryptographically linked to this verified order."}
								</p>
							</div>
							<div class="flex items-center gap-2">
								<a
									href={receiptImageUrl}
									target="_blank"
									rel="noopener noreferrer"
									class="desk-glass-pill inline-flex h-9 items-center rounded-full px-3.5 text-[12.5px] font-medium text-foreground transition-colors hover:bg-[var(--store-surface-hover)]"
								>
									{locale === "ar" ? "فتح بالحجم الكامل" : "Open full size"}
								</a>
								<a
									href={receiptImageUrl}
									download
									class="desk-glass-pill inline-flex h-9 items-center rounded-full px-3.5 text-[12.5px] font-medium text-foreground transition-colors hover:bg-[var(--store-surface-hover)]"
								>
									{locale === "ar" ? "تحميل السند" : "Download"}
								</a>
							</div>
						</div>

						<div class="mt-4 overflow-hidden rounded-2xl border border-[var(--store-hairline)] bg-[var(--store-surface-subtle)]/50 p-2">
							<a href={receiptImageUrl} target="_blank" rel="noopener noreferrer" class="block">
								<img
									src={receiptImageUrl}
									alt={locale === "ar" ? "صورة سند التحويل" : "Transfer receipt image"}
									class="mx-auto max-h-[34rem] w-auto rounded-xl object-contain"
									loading="eager"
								/>
							</a>
						</div>
					</section>
				{/if}
			{/if}
		</div>
	</main>

	<StoreFooter {locale} showPlayground={false} />
</div>
