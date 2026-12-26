<script lang="ts">
import { afterNavigate, goto } from "$app/navigation";
import { page } from "$app/state";
import { getText } from "@mulverse/catalog";
import type { App, Category, Subscription } from "@mulverse/catalog";
import {
  InteractionProvider,
  prefersReducedMotion,
  ScrollProgress,
  Toaster,
} from "@mulverse/ui";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { onMount } from "svelte";
import FluidField from "#lib/components/graphics/fluid-field.svelte";
import SeoHead from "#lib/components/seo-head.svelte";
import StoreFooter from "#lib/components/store-footer.svelte";
import StoreHeader from "#lib/components/store-header.svelte";
import {
  getLocalizedStoreHref,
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
let scrollProgress = $state(0);
let scrollbarVisible = $state(false);
const isPreviewMode = $derived(data.isPreviewMode);
const isCheckoutRoute = $derived(page.url.pathname.includes("/checkout"));

const verification = $derived(
  page.data.verification as { app?: App; offer?: Subscription } | undefined,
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

function openFooterApp(app: App): void {
  void goto(
    getLocalizedStoreHref(
      `/catalog?app=${encodeURIComponent(app.slug)}`,
      locale,
    ),
  );
}

onMount(() => {
  const stopTheme = initStoreTheme();
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({
    ignoreMobileResize: true,
    limitCallbacks: true,
  });
  gsap.ticker.lagSmoothing(0);

  const lenis = prefersReducedMotion()
    ? null
    : new Lenis({
        smoothWheel: true,
        syncTouch: false,
        lerp: 0.1,
        respectReducedMotion: prefersReducedMotion(),
      });
  let scrollbarTimeout = 0;
  let onTick: ((time: number) => void) | null = null;

  const updateScrollbar = (scroll: number, limit: number): void => {
    if (limit <= 1 || modalOpen || tabHidden) {
      scrollbarVisible = false;
      window.clearTimeout(scrollbarTimeout);
      return;
    }

    scrollProgress = Math.min(1, Math.max(0, scroll / limit));
    scrollbarVisible = true;
    window.clearTimeout(scrollbarTimeout);
    scrollbarTimeout = window.setTimeout(() => {
      scrollbarVisible = false;
    }, 1500);
  };
  const onLenisScroll = (event: Lenis): void => {
    ScrollTrigger.update();
    updateScrollbar(event.scroll, event.limit);
  };
  const onNativeScroll = (): void => {
    ScrollTrigger.update();
    const scrollLimit =
      document.documentElement.scrollHeight - window.innerHeight;
    updateScrollbar(window.scrollY, scrollLimit);
  };

  if (lenis) {
    lenis.on("scroll", onLenisScroll);
    onTick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(onTick);
  } else {
    window.addEventListener("scroll", onNativeScroll, { passive: true });
    onNativeScroll();
  }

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
    if (modalOpen) {
      lenis?.stop();
    } else {
      lenis?.start();
    }
  };
  window.addEventListener("mulverse:store-modal", onModalChange);

  const onVisibilityChange = () => {
    tabHidden = document.hidden;
    if (tabHidden) scrollbarVisible = false;
  };
  tabHidden = document.hidden;
  document.addEventListener("visibilitychange", onVisibilityChange);

  return () => {
    stopTheme();
    if (onTick) {
      gsap.ticker.remove(onTick);
      onTick = null;
    }
    window.clearTimeout(scrollbarTimeout);
    lenis?.off("scroll", onLenisScroll);
    lenis?.destroy();
    window.removeEventListener("scroll", onNativeScroll);
    window.removeEventListener(STORE_LOCALE_CHANGE_EVENT, syncDocumentLocale);
    window.removeEventListener("mulverse:store-modal", onModalChange);
    document.removeEventListener("visibilitychange", onVisibilityChange);
  };
});

afterNavigate(() => {
  window.requestAnimationFrame(() => {
    ScrollTrigger.refresh();
  });
});
</script>

{#if page.status < 400}
	<SeoHead {...seo} />
{/if}

<InteractionProvider>
	<div
		class="min-h-dvh"
		data-tab-hidden={tabHidden ? "true" : undefined}
		data-modal-open={modalOpen ? "true" : undefined}
	>
		<a
			class="fixed start-3 top-3 z-[var(--z-index-accessibility)] -translate-y-[200%] rounded-full bg-foreground px-4.5 py-2.5 text-[0.8125rem] font-medium text-background no-underline transition-transform duration-[var(--duration-fast)] ease-[var(--ease-standard)] focus-visible:translate-y-0"
			href="#main-content"
		>
			{m.skip_to_content({}, { locale })}
		</a>
		<div class="relative z-[1] flex min-h-dvh flex-col">
			<StoreHeader />
			{@render children()}
			<StoreFooter
				{locale}
				apps={data.apps as readonly App[] | undefined}
				paused={modalOpen}
				onSelectApp={openFooterApp}
			/>
		</div>
	</div>
	<ScrollProgress
		progress={scrollProgress}
		visible={scrollbarVisible && !modalOpen && !tabHidden}
	/>
	{#if !isCheckoutRoute}
		<FluidField paused={modalOpen} />
	{/if}
	<Toaster />
</InteractionProvider>
