<script lang="ts">
import { InteractionProvider, Toaster } from "@mulverse/ui";
import { onMount } from "svelte";
import FluidField from "#lib/components/graphics/fluid-field.svelte";
import StoreScrollbar from "#lib/components/store-scrollbar.svelte";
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

let { children }: LayoutProps = $props();
let locale = $state<StoreLocale>(getStoreLocale());
let tabHidden = $state(false);
let modalOpen = $state(false);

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
	<title>{m.store_title({}, { locale })}</title>
	<meta name="description" content={m.store_description({}, { locale })} />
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
		<FluidField paused={modalOpen} />
		<StoreScrollbar paused={modalOpen} />
		<div class="store-grain" aria-hidden="true"></div>
	</div>
	<Toaster />
</InteractionProvider>
