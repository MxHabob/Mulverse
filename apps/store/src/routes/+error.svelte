<script lang="ts">
import { page } from "$app/state";
import { Button } from "@mulverse/ui/components/ui/button";
import { onMount } from "svelte";
import StoreFooter from "#lib/components/store-footer.svelte";
import StoreHeader from "#lib/components/store-header.svelte";
import {
  getStoreDirection,
  getStoreLocale,
  STORE_LOCALE_CHANGE_EVENT,
  type StoreLocale,
} from "#lib/i18n.js";
import { m } from "#lib/paraglide/messages.js";
import { getLocalizedStoreHref } from "#lib/i18n.js";

let locale = $state<StoreLocale>(getStoreLocale());

const status = $derived(page.status || 404);
const isNotFound = $derived(status === 404);
const heading = $derived(
  isNotFound
    ? m.store_page_not_found_title({}, { locale })
    : m.store_unexpected_error_title({}, { locale }),
);
const description = $derived(
  isNotFound
    ? m.store_page_not_found_description({}, { locale })
    : m.store_unexpected_error_description({}, { locale }),
);

onMount(() => {
  const updateLocale = () => {
    locale = getStoreLocale();
  };
  window.addEventListener(STORE_LOCALE_CHANGE_EVENT, updateLocale);
  return () => {
    window.removeEventListener(STORE_LOCALE_CHANGE_EVENT, updateLocale);
  };
});
</script>

<svelte:head>
	<title>{status} — {m.store_title({}, { locale })}</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<div
	class="flex min-h-dvh flex-col bg-transparent text-foreground"
	lang={locale}
	dir={getStoreDirection(locale)}
>
	<StoreHeader />

	<main
		id="main-content"
		class="mx-auto flex w-full flex-1 items-center justify-center pb-24 pt-[calc(var(--store-header-height)+3rem)] [max-width:min(92rem,calc(100%_-_2_*_var(--layout-margin)))]"
	>
		<div class="mx-auto max-w-lg border-y border-border/50 px-4 py-12 text-center">
			<p class="tabular-nums lining-nums font-mono text-xs font-semibold tracking-widest text-foreground/55 uppercase">
				{status}
			</p>
			<h1 class="mt-3 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
				{heading}
			</h1>
			<p class="mt-3 text-sm leading-relaxed text-foreground/68">
				{description}
			</p>
			<div class="mt-7 flex flex-wrap items-center justify-center gap-3">
				<Button
					href={getLocalizedStoreHref("/catalog", locale)}
					class="h-11 rounded-full px-6 text-[13.5px] font-semibold"
				>
					{m.store_explore_full_catalog({}, { locale })}
				</Button>
				<Button
					href={getLocalizedStoreHref("/", locale)}
					variant="outline"
					class="h-11 rounded-full px-6 text-[13.5px] font-medium"
				>
					{m.checkout_back_to_store({}, { locale })}
				</Button>
			</div>
		</div>
	</main>

	<StoreFooter {locale} showPlayground={false} />
</div>
