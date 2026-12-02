<script lang="ts">
import { InteractionProvider, prefersReducedMotion, Toaster } from "@mulverse/ui";
import { onMount } from "svelte";
import { m } from "#lib/paraglide/messages.js";
import { initStoreTheme } from "#lib/theme.svelte.js";
import "../app.css";
import type { LayoutProps } from "./$types";
import {
  getStoreDirection,
  getStoreLocale,
  STORE_LOCALE_CHANGE_EVENT,
  type StoreLocale,
} from "#lib/i18n.js";

let { children }: LayoutProps = $props();
let locale = $state<StoreLocale>(getStoreLocale());
let auraEl = $state<HTMLDivElement | null>(null);
let auraActive = $state(false);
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
    if (modalOpen) auraActive = false;
  };
  window.addEventListener("mulverse:store-modal", onModalChange);

  const onVisibilityChange = () => {
    tabHidden = document.hidden;
    if (document.hidden) auraActive = false;
  };
  tabHidden = document.hidden;
  document.addEventListener("visibilitychange", onVisibilityChange);

  let frame = 0;
  let pointerX = 0;
  let pointerY = 0;

  const onPointerMove = (event: PointerEvent): void => {
    if (
      event.pointerType !== "mouse" ||
      document.hidden ||
      modalOpen ||
      prefersReducedMotion() ||
      !auraEl
    ) {
      return;
    }
    pointerX = event.clientX;
    pointerY = event.clientY;
    if (!auraActive) auraActive = true;
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (auraEl) {
        auraEl.style.transform = `translate3d(${pointerX - 280}px, ${pointerY - 280}px, 0)`;
      }
    });
  };

  const onPointerLeave = (): void => {
    auraActive = false;
  };

  window.addEventListener("pointermove", onPointerMove, { passive: true });
  document.documentElement.addEventListener("pointerleave", onPointerLeave);

  return () => {
    stopTheme();
    window.removeEventListener(STORE_LOCALE_CHANGE_EVENT, syncDocumentLocale);
    window.removeEventListener("mulverse:store-modal", onModalChange);
    document.removeEventListener("visibilitychange", onVisibilityChange);
    window.removeEventListener("pointermove", onPointerMove);
    document.documentElement.removeEventListener("pointerleave", onPointerLeave);
    if (frame) cancelAnimationFrame(frame);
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
		<div class="store-backdrop" aria-hidden="true"></div>
		<div class="store-grain" aria-hidden="true"></div>
		<div
			bind:this={auraEl}
			class="store-pointer-aura"
			data-active={auraActive}
			aria-hidden="true"
		></div>
		<div class="store-content">
			{@render children()}
		</div>
	</div>
	<Toaster />
</InteractionProvider>
