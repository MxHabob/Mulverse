<script lang="ts">
import { goto } from "$app/navigation";
import { getText } from "@mulverse/catalog";
import { Badge } from "@mulverse/ui/components/ui/badge";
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
import {
  getLocalizedStoreHref,
  getStoreDirection,
  getStoreLocale,
  type StoreLocale,
} from "#lib/i18n.js";
import { m } from "#lib/paraglide/messages.js";
import type { PageData } from "./$types";

let { data }: { data: PageData } = $props();
let locale = $state<StoreLocale>(getStoreLocale());

const verification = $derived(data.verification);
const certificate = $derived(data.certificate);
const app = $derived(verification.app);
const offer = $derived(verification.offer);
const calculation = $derived(verification.calculation);

function formatCertDate(epochSec: number): string {
  return new Date(epochSec * 1000).toISOString().slice(0, 10);
}

function localized(value: Parameters<typeof getText>[0]): string {
  return getText(value, locale);
}

const accountTypeText = $derived.by(() => {
  const attr = offer?.attributes?.find((a) => a.id === "account-type");
  return attr ? localized(attr.value) : undefined;
});
const supplierCodeText = $derived.by(() => {
  const attr = offer?.attributes?.find((a) => a.id === "supplier-code");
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
    ? getLocalizedStoreHref(
        `/checkout?app=${encodeURIComponent(app.slug)}&offer=${encodeURIComponent(offer.id)}${verification.quantity > 1 ? `&qty=${verification.quantity}` : ""}`,
        locale,
      )
    : getLocalizedStoreHref("/catalog", locale),
);
</script>

<div
	class="flex flex-1 flex-col bg-transparent text-foreground"
	lang={locale}
	dir={getStoreDirection(locale)}
>
	<main
		id="main-content"
		class="mx-auto w-full flex-1 pb-20 pt-[calc(var(--store-header-height)+2rem)] [max-width:min(92rem,calc(100%_-_2_*_var(--layout-margin)))]"
	>
		<div class="mx-auto w-full max-w-2xl space-y-6">
			<div class="flex items-center justify-between gap-4 border-b border-border/50 pb-4">
				<button
					type="button"
					onclick={() => goto(getLocalizedStoreHref("/catalog", locale))}
					class="inline-flex cursor-pointer items-center gap-2 rounded-full border border-border/70 bg-background/50 px-3.5 py-2 text-[13px] font-medium text-foreground backdrop-blur-md transition-colors hover:bg-accent"
				>
					<ArrowRight class="size-3.5 bg-transparent rotate-180 rtl:rotate-0" aria-hidden="true" />
					<span>{m.store_nav_apps({}, { locale })}</span>
				</button>
			</div>

			{#if verification.validSignature && app && offer}
				<div
					data-verified-order="true"
					class="flex items-start justify-between gap-3 rounded-[var(--radius-control)] border border-primary/20 bg-primary/10 p-4 text-primary"
				>
					<div class="flex items-start gap-3">
						<Check class="mt-0.5 size-5 shrink-0" aria-hidden="true" />
						<div class="space-y-1">
							<div class="flex flex-wrap items-center gap-2">
								<h1 class="text-[15px] font-bold">
									{certificate
										? locale === "ar"
											? "طلب معتمد ومفعّل"
											: "Approved & Activated Order"
										: m.checkout_verified_order_title({}, { locale })}
								</h1>
								{#if verification.orderId}
									<Badge variant="secondary" dir="ltr" class="font-mono text-[11px]">
										#{verification.orderId}
									</Badge>
								{/if}
							</div>
							<p class="text-[12.5px] opacity-85">
								{#if certificate}
									{locale === "ar"
										? `تم الاعتماد بتاريخ ${formatCertDate(certificate.approvedAt)}${certificate.warrantyEndsAt ? ` · الضمان ساري حتى ${formatCertDate(certificate.warrantyEndsAt)}` : ""}`
										: `Approved on ${formatCertDate(certificate.approvedAt)}${certificate.warrantyEndsAt ? ` · Warranty valid until ${formatCertDate(certificate.warrantyEndsAt)}` : ""}`}
								{:else}
									{m.checkout_verified_order_description({}, { locale })}
								{/if}
							</p>
						</div>
					</div>
				</div>
			{:else}
				<div
					data-verified-order="false"
					class="flex items-start gap-3 border border-destructive/35 bg-destructive/10 p-4 text-destructive"
				>
					<CircleAlert class="mt-0.5 size-5 shrink-0" aria-hidden="true" />
					<div class="space-y-0.5">
						<h1 class="text-[15px] font-bold">
							{m.checkout_unverified_order_title({}, { locale })}
						</h1>
						<p class="text-[12.5px] opacity-90">
							{m.checkout_unverified_order_description({}, { locale })}
						</p>
					</div>
				</div>
			{/if}

			{#if app && offer}
				<section class="overflow-hidden rounded-3xl border border-border/80 bg-card/80 p-6 shadow-lg backdrop-blur-xl sm:p-7">
					<div class="flex items-center gap-4 border-b border-border/50 pb-5">
						<AppLogo {app} {locale} size={52} framed={false} decorative />
						<div class="min-w-0 flex-1">
							<h2 class="text-[1.35rem] font-bold leading-snug text-foreground break-words" dir="auto">
								{localized(app.name)}
							</h2>
							<p class="mt-0.5 text-[14.5px] font-medium text-foreground/82" dir={getStoreDirection(locale)}>
								<bdi dir={getStoreDirection(locale)}>{localized(offer.name)}</bdi>
							</p>
						</div>
					</div>

					<dl class="mt-2 divide-y divide-border/50 text-[13.5px]">
						{#if verification.orderId}
							<div class="flex items-center justify-between gap-4 py-3.5">
								<dt class="text-foreground/60">{locale === "ar" ? "رقم الطلب" : "Order ID"}</dt>
								<dd class="font-mono text-[12.5px] font-bold text-foreground" dir="ltr">#{verification.orderId}</dd>
							</div>
						{/if}
						<div class="flex items-center justify-between gap-4 py-3.5">
							<dt class="text-foreground/60">{m.checkout_internal_offer_id({}, { locale })}</dt>
							<dd class="font-mono text-[12px] font-semibold text-foreground" dir="ltr">{offer.id}</dd>
						</div>

						{#if supplierCodeText}
							<div class="flex items-center justify-between gap-4 py-3.5">
								<dt class="text-foreground/60">{m.checkout_provider({}, { locale })}</dt>
								<dd class="font-mono text-[12.5px] font-semibold text-foreground" dir="ltr">{supplierCodeText}</dd>
							</div>
						{/if}

						{#if accountTypeText}
							<div class="flex items-center justify-between gap-4 py-3.5">
								<dt class="text-foreground/60">{m.checkout_account_type({}, { locale })}</dt>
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
											: "text-primary"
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
								<dt class="text-foreground/60">{m.checkout_availability({}, { locale })}</dt>
								<dd class="inline-flex items-center gap-1.5 font-semibold text-foreground">
									<Package class="size-3.75 shrink-0 opacity-75" aria-hidden="true" />
									<span>{stockInfo.label}</span>
								</dd>
							</div>
						{/if}

						<div class="flex items-center justify-between gap-4 py-3.5">
							<dt class="text-foreground/60">{m.checkout_quantity({}, { locale })}</dt>
							<dd class="tabular-nums lining-nums font-semibold text-foreground">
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
							<dd class="tabular-nums lining-nums text-[1.4rem] font-bold text-foreground" dir="ltr">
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
							{m.checkout_open_package({}, { locale })}
						</Button>
					</div>
				</section>
			{/if}
		</div>
	</main>

</div>
