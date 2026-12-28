<script lang="ts">
import { page } from "$app/state";
import { afterNavigate, onNavigate } from "$app/navigation";
import { onMount } from "svelte";
import {
  InteractionProvider,
  prefersReducedMotion,
  ScrollProgress,
  Toaster,
} from "@mulverse/ui";
import { projects } from "@mulverse/content/projects";
import type Lenis from "lenis";
import { gsap } from "#lib/motion/gsap.js";
import { applyMotionPolicy } from "#lib/motion/policy.js";
import { waitForRouteAssets } from "#lib/motion/route-assets.js";
import {
  destroyScrollManager,
  initScrollManager,
  refreshScrollTriggers,
  scrollToSection,
  updateScrollTriggers,
} from "#lib/motion/scroll-manager.js";
import Background from "#lib/components/graphics/background.svelte";
import FluidField from "#lib/components/graphics/fluid-field.svelte";
import Loader from "#lib/components/layout/loader.svelte";
import Navigation from "#lib/components/portfolio/navigation.svelte";
import ApplicationFooter from "#lib/components/portfolio/footer.svelte";
import NextPageTransition from "#lib/components/portfolio/next-page-transition.svelte";
import { m } from "#lib/paraglide/messages.js";
import type { Snippet } from "svelte";

applyMotionPolicy();

let { children }: { children?: Snippet } = $props();
let nextPage = $derived.by(() => {
  if (page.route.id === "/") {
    return {
      title: m.nav_about(),
      href: "/c/about",
    };
  }

  if (page.route.id === "/c/about") {
    return {
      title: m.nav_projects(),
      href: "/p",
    };
  }

  if (page.route.id === "/p") {
    const firstProduct = projects[0];
    return {
      title: firstProduct.title,
      href: `/p/${firstProduct.id}`,
    };
  }

  if (page.route.id === "/p/[slug]/terms" && page.params.slug) {
    return {
      title: m.product_privacy(),
      href: `/p/${page.params.slug}/privacy`,
    };
  }

  if (page.route.id === "/p/[slug]/privacy" && page.params.slug) {
    const product = projects.find((entry) => entry.id === page.params.slug);
    return {
      title: product?.title ?? m.nav_projects(),
      href: `/p/${page.params.slug}`,
    };
  }

  if (page.route.id === "/p/[slug]" && page.params.slug) {
    const currentIndex = projects.findIndex(
      (product) => product.id === page.params.slug,
    );
    const nextProduct = projects[(currentIndex + 1) % projects.length];
    return {
      title: nextProduct.title,
      href: `/p/${nextProduct.id}`,
    };
  }

  return {
    title: m.nav_home(),
    href: "/",
  };
});
const isErrorRoute = $derived(page.error != null);
let introComplete = $state(false);
let menuOpen = $state(false);
let routeLoading = $state(false);
let siteAudioEnabled = $state(false);
let lenis = $state.raw<Lenis | null>(null);
let pageStage = $state<HTMLDivElement | null>(null);
let mainScroller: HTMLElement;
let mainContainer: HTMLDivElement;
let loaderOverlay = $state<HTMLDivElement | null>(null);
let scrollbarProgress = $state(0);
let scrollbarVisible = $state(false);
let transitionPending = $state(false);
let navigationToken = 0;
let fadeTimer = 0;

onNavigate(async ({ from, to }) => {
  const stage = pageStage;
  if (
    !from ||
    !to ||
    from.url.pathname === to.url.pathname ||
    !introComplete ||
    !stage
  )
    return;

  if (prefersReducedMotion()) {
    menuOpen = false;
    transitionPending = false;
    routeLoading = false;
    lenis?.start();
    return;
  }

  const inlineDirection = document.documentElement.dir === "rtl" ? -1 : 1;
  transitionPending = true;
  routeLoading = true;
  scrollbarVisible = false;
  if (menuOpen) {
    menuOpen = false;
    await new Promise<void>((resolve) => window.setTimeout(resolve, 260));
  }

  lenis?.stop();
  gsap.set(loaderOverlay, {
    xPercent: 100 * inlineDirection,
    scale: 0.92,
    borderRadius: "1.3888888889vw",
    autoAlpha: 1,
  });

  await new Promise<void>((resolve) => {
    gsap
      .timeline({
        onComplete: () => {
          gsap.set(mainScroller, { xPercent: 100 * inlineDirection });
          lenis?.scrollTo(0, { force: true });
          resolve();
        },
        defaults: { ease: "power3.inOut" },
      })
      .to(
        document.querySelector(".app-header"),
        {
          autoAlpha: 0,
          duration: 0.24,
          onComplete: () => {
            gsap.set(".app-header", { x: 0, top: 0, scale: 1 });
          },
          overwrite: "auto",
        },
        0,
      )
      .to(stage, { height: "90svh", opacity: 1, duration: 0.26 }, 0)
      .to(
        mainScroller,
        {
          scale: 0.92,
          border: "2px solid var(--canvas)",
          borderRadius: "1.3888888889vw",
          duration: 0.26,
        },
        0,
      )
      .to(
        mainScroller,
        { xPercent: -100 * inlineDirection, duration: 0.3 },
        0.2,
      )
      .to(loaderOverlay, { xPercent: 0, duration: 0.3 }, 0.2);
  });
});

afterNavigate(async ({ from, to }) => {
  const stage = pageStage;
  const overlay = loaderOverlay;
  if (!from || !to) return;

  const targetHash = to.url.hash;
  if (!transitionPending || !stage || !overlay) {
    if (targetHash) {
      requestAnimationFrame(() => scrollToSection(targetHash, lenis));
    }
    return;
  }

  const currentToken = ++navigationToken;
  const inlineDirection = document.documentElement.dir === "rtl" ? -1 : 1;
  gsap.set(mainScroller, {
    xPercent: 100 * inlineDirection,
    scale: 0.92,
    opacity: 1,
    height: "100%",
    border: "2px solid var(--canvas)",
    borderRadius: "1.3888888889vw",
    pointerEvents: "none",
  });

  await waitForRouteAssets(mainContainer);
  if (currentToken !== navigationToken) return;

  gsap
    .timeline({
      defaults: { ease: "power3.inOut" },
      onComplete: () => {
        if (currentToken !== navigationToken) return;
        transitionPending = false;
        routeLoading = false;
        lenis?.start();
        refreshScrollTriggers();
        if (targetHash) {
          requestAnimationFrame(() => scrollToSection(targetHash, lenis));
        }
      },
    })
    .to(overlay, { xPercent: -100 * inlineDirection, duration: 0.36 }, 0.08)
    .to(stage, { height: "90svh", duration: 0.01 }, 0.08)
    .to(mainScroller, { xPercent: 0, duration: 0.36 }, 0.08)
    .to(mainScroller, { scale: 1, borderRadius: 0, duration: 0.32 }, 0.4)
    .fromTo(
      document.querySelector(".app-header"),
      { autoAlpha: 0 },
      { autoAlpha: 1, duration: 0.28 },
      0.46,
    )
    .to(
      stage,
      {
        height: "100dvh",
        duration: 0.32,
      },
      0.4,
    )
    .set(
      mainScroller,
      { clearProps: "transform", border: "none", pointerEvents: "auto" },
      0.94,
    )
    .set(overlay, { xPercent: 100 * inlineDirection, autoAlpha: 0 }, 0.6);
});

onMount(() => {
  const smoothScroll = initScrollManager(mainScroller, mainContainer);
  const onScroll = (event: Lenis): void => {
    updateScrollTriggers();
    if (!introComplete || menuOpen) return;
    const progress = event.limit ? event.scroll / event.limit : 0;
    scrollbarProgress = Math.min(1, Math.max(0, progress));
    scrollbarVisible = true;
    window.clearTimeout(fadeTimer);
    fadeTimer = window.setTimeout(() => {
      scrollbarVisible = false;
    }, 1500);
  };
  const onNativeScroll = (): void => {
    if (!introComplete || menuOpen) return;
    const maxScroll = mainScroller.scrollHeight - mainScroller.clientHeight;
    const progress =
      maxScroll > 0
        ? Math.min(1, Math.max(0, mainScroller.scrollTop / maxScroll))
        : 0;
    scrollbarProgress = progress;
    scrollbarVisible = true;
    window.clearTimeout(fadeTimer);
    fadeTimer = window.setTimeout(() => {
      scrollbarVisible = false;
    }, 1500);
  };

  lenis = smoothScroll;
  smoothScroll?.on("scroll", onScroll);
  if (!smoothScroll)
    mainScroller.addEventListener("scroll", onNativeScroll, { passive: true });

  let refreshFrame = 0;
  let lastContainerHeight = Math.round(mainContainer.scrollHeight);
  const containerObserver =
    typeof ResizeObserver !== "undefined"
      ? new ResizeObserver((entries) => {
          const nextHeight = Math.round(
            entries[0]?.contentRect.height ?? mainContainer.scrollHeight,
          );
          if (nextHeight === lastContainerHeight) return;
          lastContainerHeight = nextHeight;
          if (!introComplete || transitionPending) return;
          if (refreshFrame) window.cancelAnimationFrame(refreshFrame);
          refreshFrame = window.requestAnimationFrame(() => {
            refreshFrame = 0;
            refreshScrollTriggers();
          });
        })
      : null;
  containerObserver?.observe(mainContainer);

  return () => {
    window.clearTimeout(fadeTimer);
    if (refreshFrame) window.cancelAnimationFrame(refreshFrame);
    containerObserver?.disconnect();
    smoothScroll?.off("scroll", onScroll);
    mainScroller?.removeEventListener("scroll", onNativeScroll);
    destroyScrollManager();
    lenis = null;
  };
});

async function handleIntroProgressComplete(): Promise<void> {
  const stage = pageStage;
  const overlay = loaderOverlay;
  if (!stage || !overlay) return;

  await waitForRouteAssets(mainContainer);

  if (prefersReducedMotion()) {
    introComplete = true;
    routeLoading = false;
    gsap.set(stage, { height: "100dvh" });
    gsap.set(mainScroller, {
      clearProps: "transform",
      opacity: 1,
      height: "100%",
      border: "none",
      borderRadius: 0,
      pointerEvents: "auto",
    });
    gsap.set(".app-header", { autoAlpha: 1, x: 0, top: 0, scale: 1 });
    gsap.set(overlay, { autoAlpha: 0 });
    lenis?.start();
    refreshScrollTriggers();
    if (window.location.hash) {
      requestAnimationFrame(() => scrollToSection(window.location.hash, lenis));
    }
    return;
  }

  const inlineDirection = document.documentElement.dir === "rtl" ? -1 : 1;
  lenis?.scrollTo(0, { force: true });
  gsap.set(".app-header", { autoAlpha: 0 });
  gsap.set(pageStage, { height: "90svh" });
  gsap.set(mainScroller, {
    xPercent: 100 * inlineDirection,
    scale: 0.92,
    opacity: 1,
    height: "100%",
    border: "2px solid var(--canvas)",
    borderRadius: "1.3888888889vw",
    pointerEvents: "none",
  });
  gsap
    .timeline({
      defaults: { ease: "power3.inOut" },
      onComplete: () => {
        introComplete = true;
        lenis?.start();
        refreshScrollTriggers();
        if (window.location.hash) {
          requestAnimationFrame(() =>
            scrollToSection(window.location.hash, lenis),
          );
        }
      },
    })
    .to(
      overlay,
      { scale: 0.92, borderRadius: "1.3888888889vw", duration: 0.32 },
      0.18,
    )
    .to(overlay, { xPercent: -100 * inlineDirection, duration: 0.38 }, 0.52)
    .to(mainScroller, { xPercent: 0, duration: 0.38 }, 0.52)
    .to(mainScroller, { scale: 1, borderRadius: 0, duration: 0.34 }, 0.86)
    .to(
      document.querySelector(".app-header"),
      { autoAlpha: 1, duration: 0.3 },
      0.92,
    )
    .to(
      stage,
      {
        height: "100dvh",
        duration: 0.34,
      },
      0.86,
    )
    .set(
      mainScroller,
      { clearProps: "transform", border: "none", pointerEvents: "auto" },
      1.22,
    )
    .set(overlay, { autoAlpha: 0 }, 0.86);
}

function scrollToContact(): void {
  window.setTimeout(() => {
    scrollToSection("#contact", lenis);
  }, 180);
}

function toggleSiteAudio(enabled: boolean): void {
  siteAudioEnabled = enabled;
}
</script>

<InteractionProvider soundEnabled={siteAudioEnabled}>
	<Background />
	<a class="skip-link" href="#main-content">{m.skip_to_content()}</a>
	<Navigation
		open={menuOpen}
		ready={introComplete}
		stage={pageStage}
		{lenis}
		siteAudioEnabled={siteAudioEnabled}
		onToggle={(open) => (menuOpen = open)}
		onToggleAudio={toggleSiteAudio}
		onContact={scrollToContact}
	/>
	<div id="layout" class="page-stage" bind:this={pageStage}>
		{#if !isErrorRoute}
			<FluidField />
		{/if}
		<main
			id="main-content"
			class="main-content"
			data-smooth-scroll={lenis ? 'true' : 'false'}
			data-projects-ready={introComplete && !routeLoading ? 'true' : 'false'}
			bind:this={mainScroller}
		>
			<div id="mainContainer" class="main-container" bind:this={mainContainer}>
				{@render children?.()}
				{#if !isErrorRoute}
					<ApplicationFooter {lenis} />
					<NextPageTransition {lenis} {nextPage} />
				{/if}
			</div>
		</main>
	</div>
	<ScrollProgress progress={scrollbarProgress} visible={scrollbarVisible} />
	<Loader
		bind:overlay={loaderOverlay}
		navigating={routeLoading || introComplete}
		onProgressComplete={handleIntroProgressComplete}
	/>
	<Toaster />
</InteractionProvider>

<style>
	.page-stage {
		position: relative;
		z-index: var(--z-index-page);
		width: 100%;
		height: 100dvh;
		overflow: hidden;
		transform-origin: center center;
	}

	.page-stage::before {
		position: fixed;
		z-index: var(--z-index-noise);
		top: 0;
		inset-inline-start: 0;
		width: calc(100% + 20rem);
		height: calc(100% + 20rem);
		background-image: url('/other/noise.png');
		content: '';
		opacity: 0.65;
		pointer-events: none;
		animation: noise 1s steps(2) infinite;
	}

	.main-content {
		position: absolute;
		z-index: var(--z-index-content);
		inset: 0;
		width: 100%;
		height: 100dvh !important;
		max-height: 100dvh;
		overflow-x: hidden;
		overflow-y: auto;
		overscroll-behavior-y: none;
		-webkit-overflow-scrolling: touch;
		transform-origin: center center;
		touch-action: pan-y;
	}

	.main-content[data-smooth-scroll='false'] {
		overflow-x: hidden;
		overflow-y: auto;
		-webkit-overflow-scrolling: touch;
	}

	.main-container {
		width: 100%;
		height: auto;
		min-height: 100svh;
	}

	.skip-link {
		position: fixed;
		z-index: var(--z-index-accessibility);
		inset-block-start: 1rem;
		inset-inline-start: 1rem;
		transform: translateY(-160%);
		border-radius: var(--radius-md);
		background: var(--foreground);
		padding: 0.75rem 1rem;
		color: var(--background);
		font-size: 0.875rem;
		transition: transform var(--duration-fast) var(--ease-standard);
	}

	.skip-link:focus {
		transform: translateY(0);
	}

	@keyframes noise {
		0% {
			transform: translate(0, 0);
		}

		25% {
			transform: translate(-2%, 1%);
		}

		50% {
			transform: translate(1%, -2%);
		}

		75% {
			transform: translate(-1%, 2%);
		}

		100% {
			transform: translate(0, 0);
		}
	}
</style>
