<script lang="ts">
import { page } from "$app/state";
import { InteractionProvider, Toaster } from "@mulverse/ui";
import { onMount } from "svelte";
import FluidField from "#lib/components/graphics/fluid-field.svelte";
import StoreScrollbar from "#lib/components/store-scrollbar.svelte";
import {
  buildCanonicalUrl,
  STORE_OG_IMAGE_PATH,
} from "#lib/config/site-config.js";
import {
  getStoreDirection,
  getStoreLocale,
  STORE_LOCALE_CHANGE_EVENT,
  type StoreLocale,
} from "#lib/i18n.js";
import { m } from "#lib/paraglide/messages.js";
import { initStoreTheme } from "#lib/theme.svelte.js";
import "../app.css";
import type { LayoutProps } from "./$types";

let { children, data }: LayoutProps = $props();
let locale = $state<StoreLocale>(getStoreLocale());
let tabHidden = $state(false);
let modalOpen = $state(false);
const isCheckoutRoute = $derived(page.url.pathname.startsWith("/checkout"));
const isPreviewMode = $derived(data.isPreviewMode);
const canonicalUrl = $derived(
  buildCanonicalUrl(data.siteOrigin, page.url.pathname),
);
const ogUrl = $derived(
  isCheckoutRoute || page.url.pathname.startsWith("/order")
    ? `${canonicalUrl}${page.url.search}`
    : canonicalUrl,
);
const ogImageUrl = $derived(
  buildCanonicalUrl(data.siteOrigin, STORE_OG_IMAGE_PATH),
);
const robotsContent = $derived(
  isPreviewMode || isCheckoutRoute
    ? "noindex, nofollow, noarchive"
    : "index, follow",
);

onMount(() => {
  const stopTheme = initStoreTheme();
  const syncDocumentLocale = () => {
    locale = getStoreLocale();
    document.documentElement.lang = locale;
    document.documentElement.dir = getStoreDirection(locale);
  };
  syncDocumentLocale();
  window.addEventListener(STORE_LOCALE_CHANGE_EVENT, syncDocumentLocale);

  const onModalChange = (event: Event) => {
    const customEvent = event as CustomEvent<boolean>;
    modalOpen = Boolean(customEvent.detail);
  };
  window.addEventListener("mulverse:store-modal", onModalChange);

  const onVisibilityChange = () => {
    tabHidden = document.hidden;
  };
  tabHidden = document.hidden;
  document.addEventListener("visibilitychange", onVisibilityChange);

  return () => {
    stopTheme();
    window.removeEventListener(STORE_LOCALE_CHANGE_EVENT, syncDocumentLocale);
    window.removeEventListener("mulverse:store-modal", onModalChange);
    document.removeEventListener("visibilitychange", onVisibilityChange);
  };
});
</script>

<svelte:head>
	<meta name="robots" content={robotsContent} />
	<link rel="canonical" href={canonicalUrl} />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content={m.store_title({}, { locale })} />
	<meta property="og:url" content={ogUrl} />
	<meta property="og:image" content={ogImageUrl} />
	<meta property="og:image:secure_url" content={ogImageUrl} />
	<meta property="og:image:type" content="image/png" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content={m.store_title({}, { locale })} />
	<meta property="og:locale" content={locale === "ar" ? "ar_YE" : "en_US"} />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:image" content={ogImageUrl} />
</svelte:head>

<InteractionProvider>
	<div
		class="store-shell"
		data-tab-hidden={tabHidden ? "true" : undefined}
		data-modal-open={modalOpen ? "true" : undefined}
	>
		<a class="store-skip-link" href="#main-content">
			{m.skip_to_content({}, { locale })}
		</a>
		<div class="store-content">
			{@render children()}
		</div>
		{#if !isCheckoutRoute}
			<FluidField paused={modalOpen} />
		{/if}
		<StoreScrollbar paused={modalOpen} />
		{#if !isCheckoutRoute}
			<div class="store-grain" aria-hidden="true"></div>
		{/if}
	</div>
	<Toaster />
</InteractionProvider>
