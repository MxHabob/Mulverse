<script lang="ts">
import { page } from "$app/state";
import { getText } from "@mulverse/catalog";
import type { App, Category, Subscription } from "@mulverse/catalog";
import { InteractionProvider, Toaster } from "@mulverse/ui";
import { onMount } from "svelte";
import FluidField from "#lib/components/graphics/fluid-field.svelte";
import SeoHead from "#lib/components/seo-head.svelte";
import StoreScrollbar from "#lib/components/store-scrollbar.svelte";
import {
  getStoreDirection,
  getStoreLocale,
  STORE_LOCALE_CHANGE_EVENT,
  type StoreLocale,
} from "#lib/i18n.js";
import { m } from "#lib/paraglide/messages.js";
import {
  resolveStoreRouteSeo,
  type StoreSeoOverride,
} from "#lib/seo/resolve-route-seo.js";
import { initStoreTheme } from "#lib/theme.svelte.js";
import "../app.css";
import type { LayoutProps } from "./$types";

let { children, data }: LayoutProps = $props();
let locale = $state<StoreLocale>(getStoreLocale());
let tabHidden = $state(false);
let modalOpen = $state(false);
const isCheckoutRoute = $derived(page.url.pathname.startsWith("/checkout"));
const isPreviewMode = $derived(data.isPreviewMode);

const verification = $derived(
  page.data.verification as
    | { app?: App; offer?: Subscription }
    | undefined,
);

const seo = $derived(
  resolveStoreRouteSeo({
    url: page.url,
    locale,
    siteOrigin: data.siteOrigin,
    isPreviewMode,
    apps: data.apps as readonly App[] | undefined,
    categories: data.categories as readonly Category[] | undefined,
    orderApp: verification?.app,
    orderOfferName: verification?.offer
      ? getText(verification.offer.name, locale)
      : undefined,
    override: page.data.seo as StoreSeoOverride | undefined,
  }),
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

<SeoHead {...seo} />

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
