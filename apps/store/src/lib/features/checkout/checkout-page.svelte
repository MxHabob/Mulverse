<script lang="ts">
import { goto } from "$app/navigation";
import { page } from "$app/state";
import { Badge } from "@mulverse/ui/components/ui/badge";
import { Button } from "@mulverse/ui/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@mulverse/ui/components/ui/card";
import { getText, starterCatalog } from "@mulverse/catalog";
import { onMount } from "svelte";
import { formatStoreDuration, formatStorePrice } from "#lib/catalog-format.js";
import {
  getStoreDirection,
  getStoreLocale,
  STORE_LOCALE_CHANGE_EVENT,
  type StoreLocale,
} from "#lib/i18n.js";
import { m } from "#lib/paraglide/messages.js";
import StoreHeader from "#lib/components/store-header.svelte";

let locale = $state<StoreLocale>(getStoreLocale());
const appSlug = $derived(page.url.searchParams.get("app"));
const subscriptionId = $derived(page.url.searchParams.get("offer"));
const app = $derived(
  starterCatalog.apps.find((entry) => entry.slug === appSlug),
);
const subscription = $derived(
  app?.subscriptions.find((entry) => entry.id === subscriptionId),
);
const subscriptionIsAvailable = $derived(
  app?.status === "active" &&
    subscription?.status === "active" &&
    formatStorePrice(subscription.price, locale) !== undefined,
);

onMount(() => {
  const updateLocale = () => {
    locale = getStoreLocale();
  };
  window.addEventListener(STORE_LOCALE_CHANGE_EVENT, updateLocale);
  return () =>
    window.removeEventListener(STORE_LOCALE_CHANGE_EVENT, updateLocale);
});

function localized(value: Parameters<typeof getText>[0]): string {
  return getText(value, locale);
}
</script>

<svelte:head>
	<title>{m.checkout_title({}, { locale })} — {m.store_title({}, { locale })}</title>
</svelte:head>

<div class="min-h-screen bg-transparent text-foreground" lang={locale} dir={getStoreDirection(locale)}>
	<StoreHeader />

	<main id="main-content" class="store-page-main">
		<div class="mx-auto max-w-3xl space-y-6">
			<div>
				<p class="text-sm font-medium text-primary">{m.checkout_payment_heading({}, { locale })}</p>
				<h1 class="mt-2 text-3xl font-semibold tracking-tight">{m.checkout_title({}, { locale })}</h1>
				<p class="mt-3 text-muted-foreground">{m.checkout_description({}, { locale })}</p>
			</div>

			{#if subscriptionIsAvailable && app && subscription}
				<Card>
					<CardHeader>
						<CardTitle>{m.checkout_summary_heading({}, { locale })}</CardTitle>
						<CardDescription>{localized(app.name)}</CardDescription>
					</CardHeader>
					<CardContent class="space-y-4">
						<div class="flex flex-wrap items-center justify-between gap-3">
							<div>
								<p class="font-medium">{localized(subscription.name)}</p>
								{#if subscription.description}
									<p class="mt-1 text-sm text-muted-foreground">
										{localized(subscription.description)}
									</p>
								{/if}
							</div>
							<div class="flex flex-wrap items-center gap-2">
								<Badge variant="outline">{m.store_demo_badge({}, { locale })}</Badge>
								<Badge>{m.store_available({}, { locale })}</Badge>
							</div>
						</div>
						<dl class="grid gap-3 border-t border-border pt-4 sm:grid-cols-2">
							{#if formatStoreDuration(subscription.duration, locale)}
								<div>
									<dt class="text-sm text-muted-foreground">{m.checkout_duration({}, { locale })}</dt>
									<dd class="mt-1 font-medium">
										{formatStoreDuration(subscription.duration, locale)}
									</dd>
								</div>
							{/if}
							<div>
								<dt class="text-sm text-muted-foreground">{m.checkout_price({}, { locale })}</dt>
								<dd class="mt-1 font-semibold">
									{formatStorePrice(subscription.price, locale)}
								</dd>
							</div>
						</dl>
					</CardContent>
				</Card>

				<Card>
					<CardHeader>
						<CardTitle>{m.checkout_payment_unavailable_title({}, { locale })}</CardTitle>
						<CardDescription>{m.checkout_payment_unavailable_description({}, { locale })}</CardDescription>
					</CardHeader>
				</Card>
			{:else}
				<Card>
					<CardHeader>
						<CardTitle>{m.checkout_offer_missing({}, { locale })}</CardTitle>
						<CardDescription>{m.checkout_payment_unavailable_description({}, { locale })}</CardDescription>
					</CardHeader>
				</Card>
			{/if}

			<Button variant="outline" onclick={() => goto('/')}>{m.checkout_back_to_store({}, { locale })}</Button>
		</div>
	</main>
</div>
