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

let scrollTriggerApi: typeof import("gsap/ScrollTrigger").ScrollTrigger | null =
  null;

onMount(() => {
  const stopTheme = initStoreTheme();
  let disposed = false;
  let lenis: InstanceType<typeof import("lenis").default> | null = null;
  let scrollbarTimeout = 0;
  let onTick: ((time: number) => void) | null = null;
  let gsapApi: typeof import("gsap").gsap | null = null;

  const updateScrollbar = (scroll: number, limit: number): void => {
    if (limit <= 1 || modalOpen || tabHidden) {
      scrollbarVisible = false;
      window.clearTimeout(scrollbarTimeout);
    window.clearTimeout(modalUnlockTimer);
    if (modalUnlockFrame) {
      window.cancelAnimationFrame(modalUnlockFrame);
      modalUnlockFrame = 0;
    }
      return;
    }

    scrollProgress = Math.min(1, Math.max(0, scroll / limit));
    scrollbarVisible = true;
    window.clearTimeout(scrollbarTimeout);
    window.clearTimeout(modalUnlockTimer);
    if (modalUnlockFrame) {
      window.cancelAnimationFrame(modalUnlockFrame);
      modalUnlockFrame = 0;
    }
    scrollbarTimeout = window.setTimeout(() => {
      scrollbarVisible = false;
    }, 1500);
  };
  const onLenisScroll = (event: { scroll: number; limit: number }): void => {
    scrollTriggerApi?.update();
    updateScrollbar(event.scroll, event.limit);
  };
  const onNativeScroll = (): void => {
    scrollTriggerApi?.update();
    const scrollLimit =
      document.documentElement.scrollHeight - window.innerHeight;
    updateScrollbar(window.scrollY, scrollLimit);
  };

  void Promise.all([
    import("gsap"),
    import("gsap/ScrollTrigger"),
    import("lenis"),
  ]).then(([{ gsap }, { ScrollTrigger }, { default: Lenis }]) => {
    if (disposed) return;
    gsapApi = gsap;
    scrollTriggerApi = ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({
      ignoreMobileResize: true,
      limitCallbacks: true,
    });
    gsap.ticker.lagSmoothing(0);

    lenis = prefersReducedMotion()
      ? null
      : new Lenis({
          smoothWheel: true,
          syncTouch: false,
          lerp: 0.1,
          respectReducedMotion: prefersReducedMotion(),
        });

    if (lenis) {
      lenis.on("scroll", onLenisScroll);
      onTick = (time: number) => lenis?.raf(time * 1000);
      gsap.ticker.add(onTick);
    } else {
      window.addEventListener("scroll", onNativeScroll, { passive: true });
      onNativeScroll();
    }
  });

  const syncDocumentLocale = () => {
    locale = getStoreLocale();
    document.documentElement.lang = locale;
    document.documentElement.dir = getStoreDirection(locale);
  };
  syncDocumentLocale();
  window.addEventListener(STORE_LOCALE_CHANGE_EVENT, syncDocumentLocale);

  let modalUnlockTimer = 0;
  let modalUnlockFrame = 0;

  const releaseBodyLocksIfIdle = (): void => {
    if (modalOpen) return;
    if (
      document.querySelector(
        '[data-slot="dialog-content"], [data-slot="drawer-content"]',
      )
    ) {
      return;
    }
    const bodyStyle = document.body.style;
    for (const prop of [
      "pointer-events",
      "overflow",
      "overflow-x",
      "overflow-y",
      "padding-right",
      "margin-right",
    ]) {
      bodyStyle.removeProperty(prop);
    }
    if (bodyStyle.length === 0) {
      document.body.removeAttribute("style");
    }
    lenis?.start();
  };

  const onModalChange = (event: Event) => {
    const customEvent = event as CustomEvent<boolean>;
    modalOpen = Boolean(customEvent.detail);
    window.clearTimeout(modalUnlockTimer);
    if (modalUnlockFrame) {
      window.cancelAnimationFrame(modalUnlockFrame);
      modalUnlockFrame = 0;
    }
    if (modalOpen) {
      lenis?.stop();
    } else {
      lenis?.start();
      modalUnlockFrame = window.requestAnimationFrame(() => {
        modalUnlockFrame = 0;
        releaseBodyLocksIfIdle();
      });
      // vaul-svelte restores body.style.cssText after its 500ms exit transition;
      // clean up again afterwards so stale pointer-events/overflow never stick.
      modalUnlockTimer = window.setTimeout(releaseBodyLocksIfIdle, 560);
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
    disposed = true;
    stopTheme();
    if (onTick && gsapApi) {
      gsapApi.ticker.remove(onTick);
      onTick = null;
    }
    window.clearTimeout(scrollbarTimeout);
    window.clearTimeout(modalUnlockTimer);
    if (modalUnlockFrame) {
      window.cancelAnimationFrame(modalUnlockFrame);
      modalUnlockFrame = 0;
    }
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
    scrollTriggerApi?.refresh();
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
