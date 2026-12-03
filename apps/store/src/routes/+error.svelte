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

let locale = $state<StoreLocale>(getStoreLocale());

const status = $derived(page.status || 404);
const isNotFound = $derived(status === 404);
const heading = $derived(
  locale === "ar"
    ? isNotFound
      ? "الصفحة غير موجودة"
      : "حدث خطأ غير متوقع"
    : isNotFound
      ? "Page not found"
      : "Something went wrong",
);
const description = $derived(
  locale === "ar"
    ? isNotFound
      ? "الرابط الذي طلبته غير متاح أو تم نقله. يمكنك العودة إلى المتجر أو استعراض الكتالوج الكامل."
      : "تعذّر عرض هذه الصفحة حاليًا. يمكنك العودة إلى المتجر أو استعراض الكتالوج."
    : isNotFound
      ? "The page you requested could not be found or has moved. Return to the store or browse the full catalog."
      : "This page could not be displayed right now. Return to the store or browse the catalog.",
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
		class="store-container flex flex-1 items-center justify-center pb-24 pt-[calc(var(--store-header-height)+3rem)]"
	>
		<div class="mx-auto max-w-lg border-y border-[var(--store-hairline)] px-4 py-12 text-center">
			<p class="store-nums font-mono text-xs font-semibold tracking-widest text-foreground/55 uppercase">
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
					href="/catalog"
					class="h-11 rounded-full px-6 text-[13.5px] font-semibold"
				>
					{m.store_explore_full_catalog({}, { locale })}
				</Button>
				<Button
					href="/"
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
