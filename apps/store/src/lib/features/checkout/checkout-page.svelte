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
import LocaleSwitcher from "#lib/components/locale-switcher.svelte";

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
	<title>{m.checkout_title()} — {m.store_title()}</title>
</svelte:head>

<div class="min-h-screen bg-background text-foreground" lang={locale} dir={getStoreDirection(locale)}>
	<header class="border-b border-border/70">
		<div class="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
			<a href="/" class="text-lg font-semibold tracking-tight">{m.store_title()}</a>
			<LocaleSwitcher />
		</div>
	</header>

	<main class="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:px-6 sm:py-14">
		<div>
			<p class="text-sm font-medium text-primary">{m.checkout_payment_heading()}</p>
			<h1 class="mt-2 text-3xl font-semibold tracking-tight">{m.checkout_title()}</h1>
			<p class="mt-3 text-muted-foreground">{m.checkout_description()}</p>
		</div>

		{#if subscriptionIsAvailable && app && subscription}
			<Card>
				<CardHeader>
					<CardTitle>{m.checkout_summary_heading()}</CardTitle>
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
						<Badge>{m.store_available()}</Badge>
					</div>
					<dl class="grid gap-3 border-t border-border pt-4 sm:grid-cols-2">
						{#if formatStoreDuration(subscription.duration, locale)}
							<div>
								<dt class="text-sm text-muted-foreground">{m.checkout_duration()}</dt>
								<dd class="mt-1 font-medium">
									{formatStoreDuration(subscription.duration, locale)}
								</dd>
							</div>
						{/if}
						<div>
							<dt class="text-sm text-muted-foreground">{m.checkout_price()}</dt>
							<dd class="mt-1 font-semibold">
								{formatStorePrice(subscription.price, locale)}
							</dd>
						</div>
					</dl>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>{m.checkout_payment_unavailable_title()}</CardTitle>
					<CardDescription>{m.checkout_payment_unavailable_description()}</CardDescription>
				</CardHeader>
			</Card>
		{:else}
			<Card>
				<CardHeader>
					<CardTitle>{m.checkout_offer_missing()}</CardTitle>
					<CardDescription>{m.checkout_payment_unavailable_description()}</CardDescription>
				</CardHeader>
			</Card>
		{/if}

		<Button variant="outline" onclick={() => goto('/')}>{m.checkout_back_to_store()}</Button>
	</main>
</div>
