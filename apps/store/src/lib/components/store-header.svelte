<script lang="ts">
import { page } from "$app/state";
import { prefersReducedMotion } from "@mulverse/ui";
import { Link } from "@mulverse/ui/components/ui/link";
import { onMount, tick } from "svelte";
import LocaleSwitcher from "#lib/components/locale-switcher.svelte";
import ThemeSwitcher from "#lib/components/theme-switcher.svelte";
import {
  getStoreLocale,
  STORE_LOCALE_CHANGE_EVENT,
  type StoreLocale,
} from "#lib/i18n.js";
import {
  clearMascotReaction,
  getMascotMood,
  pulseMascot,
} from "#lib/mascot.svelte.js";
import { m } from "#lib/paraglide/messages.js";

type Props = {
  onBrandClick?: () => void;
};

let { onBrandClick }: Props = $props();
let locale = $state<StoreLocale>(getStoreLocale());
let emphasized = $state(false);
let touchExpanded = $state(false);
let isScrolled = $state(false);
let brandFace = $state<HTMLSpanElement | null>(null);
let touchTimer = 0;

const mascotMood = $derived(getMascotMood());
const isExpanded = $derived(emphasized || touchExpanded);
const isHappy = $derived(
  emphasized || touchExpanded || mascotMood === "happy",
);
const isCurious = $derived(!isHappy && mascotMood === "curious");
const isWink = $derived(!isHappy && mascotMood === "wink");
const isStoreHome = $derived(page.url.pathname === "/");
const isCatalogPage = $derived(page.url.pathname.startsWith("/catalog"));

function handleBrandClick(event: MouseEvent): void {
  pulseMascot(650);
  if (window.matchMedia("(hover: none)").matches) {
    touchExpanded = true;
    window.clearTimeout(touchTimer);
    touchTimer = window.setTimeout(() => {
      touchExpanded = false;
    }, 1800);
  }
  onBrandClick?.();
  if (window.location.pathname === "/" && !window.location.search) {
    event.preventDefault();
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  }
}

onMount(() => {
  let faceCenterX = 0;
  let faceCenterY = 0;
  let faceHalfW = 24;
  let faceHalfH = 24;

  const measureFace = (): void => {
    if (!brandFace) return;
    const bounds = brandFace.getBoundingClientRect();
    faceHalfW = Math.max(1, bounds.width / 2);
    faceHalfH = Math.max(1, bounds.height / 2);
    faceCenterX = bounds.left + faceHalfW;
    faceCenterY = bounds.top + faceHalfH;
  };

  const updateLocale = () => {
    locale = getStoreLocale();
    void tick().then(measureFace);
  };

  measureFace();

  let pointerFrame = 0;
  let lookX = 0;
  let lookY = 0;

  const trackBrandPointer = (event: PointerEvent): void => {
    if (
      event.pointerType === "touch" ||
      document.hidden ||
      prefersReducedMotion() ||
      !brandFace
    ) {
      return;
    }

    const horizontalOffset = (event.clientX - faceCenterX) / (faceHalfW * 7);
    const verticalOffset = (event.clientY - faceCenterY) / (faceHalfH * 7);

    lookX = Math.max(-2.5, Math.min(2.5, horizontalOffset * 2.5));
    lookY = Math.max(-2.5, Math.min(2.5, verticalOffset * 2.5));

    if (pointerFrame) return;
    pointerFrame = requestAnimationFrame(() => {
      pointerFrame = 0;
      brandFace?.style.setProperty("--look-x", `${lookX}px`);
      brandFace?.style.setProperty("--look-y", `${lookY}px`);
    });
  };

  const resetBrandPointer = (): void => {
    if (pointerFrame) {
      cancelAnimationFrame(pointerFrame);
      pointerFrame = 0;
    }
    lookX = 0;
    lookY = 0;
    brandFace?.style.setProperty("--look-x", "0px");
    brandFace?.style.setProperty("--look-y", "0px");
  };

  const reactToClick = (event: MouseEvent): void => {
    const target = event.target as HTMLElement | null;
    if (target?.closest("button, a")) {
      pulseMascot(650);
    }
  };

  const syncScrolled = (): void => {
    isScrolled = window.scrollY > 18;
  };
  syncScrolled();

  window.addEventListener("scroll", syncScrolled, { passive: true });
  window.addEventListener("pointermove", trackBrandPointer, {
    capture: true,
    passive: true,
  });
  window.addEventListener("resize", measureFace, { passive: true });
  document.documentElement.addEventListener("pointerleave", resetBrandPointer);
  document.addEventListener("click", reactToClick, true);
  window.addEventListener(STORE_LOCALE_CHANGE_EVENT, updateLocale);

  return () => {
    window.removeEventListener("scroll", syncScrolled);
    window.removeEventListener("pointermove", trackBrandPointer, true);
    window.removeEventListener("resize", measureFace);
    document.documentElement.removeEventListener(
      "pointerleave",
      resetBrandPointer,
    );
    document.removeEventListener("click", reactToClick, true);
    window.removeEventListener(STORE_LOCALE_CHANGE_EVENT, updateLocale);
    if (pointerFrame) cancelAnimationFrame(pointerFrame);
    window.clearTimeout(touchTimer);
    clearMascotReaction();
  };
});
</script>

{#snippet flipText(text: string)}
	<span class="inline-flex items-center overflow-hidden px-[0.14em] py-[0.22em] -mx-[0.14em] -my-[0.22em] align-middle [perspective:600px]">
		<span
			class="relative inline-grid leading-[1.25] [transform-style:preserve-3d] transition-transform duration-[450ms] [transition-timing-function:cubic-bezier(0.4,0,0.1,1)] group-hover/flip:[transform:rotateX(90deg)] group-focus-visible/flip:[transform:rotateX(90deg)] motion-reduce:transition-none motion-reduce:group-hover/flip:transform-none"
		>
			<span
				class="col-start-1 row-start-1 inline-flex items-center whitespace-nowrap [backface-visibility:hidden] [transition:transform_450ms_cubic-bezier(0.4,0,0.1,1),opacity_450ms_cubic-bezier(0.4,0,0.1,1)] group-hover/flip:[transform:translateY(-100%)] group-hover/flip:opacity-0 group-focus-visible/flip:[transform:translateY(-100%)] group-focus-visible/flip:opacity-0 motion-reduce:transition-none motion-reduce:group-hover/flip:transform-none motion-reduce:group-hover/flip:opacity-100"
			>
				{text}
			</span>
			<span
				class="col-start-1 row-start-1 inline-flex origin-bottom items-center whitespace-nowrap [backface-visibility:hidden] [transform:rotateX(-90deg)_translateY(50%)] opacity-0 [transition:transform_450ms_cubic-bezier(0.4,0,0.1,1),opacity_450ms_cubic-bezier(0.4,0,0.1,1)] group-hover/flip:opacity-100 group-focus-visible/flip:opacity-100 motion-reduce:hidden"
				aria-hidden="true"
			>
				{text}
			</span>
		</span>
	</span>
{/snippet}

<!-- Mulverse Platform Header (pure floating at top, calm translucent curtain on scroll to prevent text overlap) -->
<header
	data-scrolled={isScrolled ? "true" : "false"}
	class={`fixed inset-x-0 top-0 z-50 flex items-center justify-between gap-[clamp(14px,2vw,30px)] px-[5em] text-end text-[clamp(12px,calc(100vw/3840*32),16px)] leading-none tracking-[0.02em] text-foreground uppercase transition-[background-color,border-color,padding,backdrop-filter] duration-250 min-[769px]:max-[1024px]:gap-[1.1vw] min-[769px]:max-[1024px]:px-[2em] max-[768px]:gap-[clamp(5px,1.3vw,10px)] max-[768px]:px-[1.8em] max-[768px]:text-[clamp(12px,calc(100vw/1125*32),16px)] ${
		isScrolled
			? "pointer-events-auto border-b border-[var(--store-hairline)] bg-[color-mix(in_oklch,var(--canvas)_84%,transparent)] py-[1.15em] backdrop-blur-md min-[769px]:max-[1024px]:py-[1.05em] max-[768px]:py-[1em]"
			: "pointer-events-none border-b border-transparent bg-transparent pt-[2.2em] pb-[2em] min-[769px]:max-[1024px]:py-[1.6em] max-[768px]:py-[1.5em]"
	}`}
>

	<!-- Original Interactive Mulverse Mascot Lockup -->
	<Link
		variant="muted"
		href="/"
		class="group relative z-[1] flex shrink-0 items-center gap-0 pointer-events-auto text-foreground no-underline hover:text-foreground hover:no-underline [--brand-size:3em] focus-visible:outline focus-visible:outline-1 focus-visible:outline-foreground focus-visible:outline-offset-[7px]"
		aria-label={m.store_brand_home({}, { locale })}
		onpointerenter={() => (emphasized = true)}
		onpointerleave={() => (emphasized = false)}
		onfocus={() => (emphasized = true)}
		onblur={() => (emphasized = false)}
		onclick={handleBrandClick}
	>
		<span
			data-expanded={isExpanded ? "true" : undefined}
			class={`relative flex h-[var(--brand-size,clamp(44px,4vw,54px))] flex-[0_0_auto] items-center overflow-hidden rounded-[5px] border border-[color-mix(in_srgb,var(--background)_16%,transparent)] bg-foreground [transform:rotate(0deg)] [transition:width_420ms_cubic-bezier(0.2,0.8,0.2,1),transform_240ms_cubic-bezier(0.2,0.8,0.2,1)] ${
				isExpanded
					? "w-[228px] max-[768px]:w-[15em]"
					: "w-[var(--brand-size,clamp(44px,4vw,54px))]"
			}`}
		>
			<span
				bind:this={brandFace}
				class="relative block h-[var(--brand-size,clamp(44px,4vw,54px))] w-[var(--brand-size,clamp(44px,4vw,54px))] flex-[0_0_var(--brand-size,clamp(44px,4vw,54px))] shrink-0 overflow-hidden bg-foreground"
				aria-hidden="true"
			>
				<span
					class={`absolute start-[32%] w-[5px] rounded-full bg-background [transform:translate(var(--look-x,0px),var(--look-y,0px))] transition-[top,height,transform] duration-100 ease-out ${
						isHappy
							? "top-[34%] h-[2px]"
							: isCurious
								? "top-[30%] h-[8px]"
								: "mascot-eye-idle top-[31%] h-[7px]"
					}`}
				></span>
				<span
					class={`absolute end-[32%] w-[5px] rounded-full bg-background [transform:translate(var(--look-x,0px),var(--look-y,0px))] transition-[top,height,transform] duration-100 ease-out ${
						isHappy || isWink
							? "top-[34%] h-[2px]"
							: isCurious
								? "top-[30%] h-[8px]"
								: "mascot-eye-idle top-[31%] h-[7px]"
					}`}
				></span>
				<span
					class={isHappy
						? "absolute top-[58%] start-[calc(50%-7px)] h-[7px] w-[14px] rounded-b-full border-b-2 border-background bg-transparent transition-all duration-[220ms] ease-[ease]"
						: isCurious
							? "absolute top-[59%] start-[calc(50%-4px)] h-[8px] w-[8px] rounded-full border-2 border-background bg-transparent transition-all duration-[220ms] ease-[ease]"
							: "absolute top-[58%] start-[calc(50%-4.5px)] h-[9px] w-[9px] rounded-full border-2 border-background bg-transparent transition-all duration-[220ms] ease-[ease]"}
				></span>
			</span>

			<span
				class={`relative flex flex-[0_0_auto] items-center gap-[5px] overflow-hidden whitespace-nowrap text-[1em] font-semibold tracking-[0.09em] text-background [transition:max-width_360ms_ease,margin-inline-start_360ms_ease,opacity_240ms_ease,transform_300ms_ease] ${
					isExpanded
						? "ms-[6px] max-w-[168px] [transform:translateX(0)] opacity-100 max-[768px]:max-w-[12em]"
						: "ms-0 max-w-0 [transform:translateX(-5px)] opacity-0 rtl:[transform:translateX(5px)]"
				}`}
				aria-hidden="true"
			>
				<span class="inline-flex flex-[0_0_auto] items-center gap-[5px] [direction:ltr]">
					MULVERSE<span class="font-normal text-muted-foreground">:</span>STORE
				</span>
			</span>
		</span>
	</Link>

	<!-- Center Navigation matching apps/labs exact proportions & 3D flip -->
	<nav
		class="relative z-[1] flex items-center gap-[clamp(14px,2vw,30px)] pointer-events-auto min-[769px]:max-[1024px]:gap-[1.1vw] min-[769px]:max-[1024px]:text-[0.8em] max-[768px]:gap-3.5"
		aria-label={m.store_nav_label({}, { locale })}
	>
		<Link
			variant="muted"
			href="/"
			aria-current={isStoreHome ? "page" : undefined}
			class={`group/flip relative inline-flex items-center gap-[5px] border-0 bg-transparent p-0 text-[1.34em] leading-none tracking-[0.02em] text-foreground no-underline transition-opacity duration-[180ms] hover:text-foreground hover:opacity-[0.62] hover:no-underline ${
				isStoreHome ? "font-semibold" : "font-normal opacity-75"
			} ${isStoreHome ? "max-[768px]:hidden" : ""}`}
		>
			{@render flipText(m.store_nav_store({}, { locale }))}
			{#if isStoreHome}
				<span
					class="pointer-events-none absolute inset-x-0 -bottom-[5px] mx-auto h-[1.5px] w-3.5 rounded-full bg-foreground max-[768px]:hidden"
					aria-hidden="true"
				></span>
			{/if}
		</Link>
		<Link
			variant="muted"
			href="/catalog"
			aria-current={isCatalogPage ? "page" : undefined}
			class={`group/flip relative inline-flex items-center gap-[5px] border-0 bg-transparent p-0 text-[1.34em] leading-none tracking-[0.02em] text-foreground no-underline transition-opacity duration-[180ms] hover:text-foreground hover:opacity-[0.62] hover:no-underline ${
				isCatalogPage ? "font-semibold" : "font-normal opacity-75"
			} ${isCatalogPage ? "max-[768px]:hidden" : ""}`}
		>
			{@render flipText(m.store_nav_apps({}, { locale }))}
			{#if isCatalogPage}
				<span
					class="pointer-events-none absolute inset-x-0 -bottom-[5px] mx-auto h-[1.5px] w-3.5 rounded-full bg-foreground max-[768px]:hidden"
					aria-hidden="true"
				></span>
			{/if}
		</Link>
		<Link
			variant="muted"
			href="https://www.mulverse.com"
			target="_blank"
			rel="noopener noreferrer"
			aria-label={m.store_nav_open_main_site({}, { locale })}
			class="group/flip inline-flex items-center gap-[5px] border-0 bg-transparent p-0 text-[1.34em] font-normal leading-none tracking-[0.02em] text-foreground opacity-75 no-underline transition-opacity duration-[180ms] hover:text-foreground hover:opacity-100 hover:no-underline"
		>
			{@render flipText(m.store_nav_main_site({}, { locale }))}
			<span class="inline-block rtl:-scale-x-100" aria-hidden="true">↗</span>
		</Link>
	</nav>

	<!-- End Utility Controls: EN/AR + Animated Eclipse Theme Icon -->
	<div
		class="relative z-[1] flex shrink-0 items-center gap-[1.125em] pointer-events-auto min-[769px]:max-[1024px]:gap-[0.5em] max-[768px]:gap-[clamp(7px,2vw,12px)]"
	>
		<LocaleSwitcher />
		<ThemeSwitcher />
	</div>
</header>
