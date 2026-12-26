<script lang="ts">
import { page } from "$app/state";
import { PixelGlyph, prefersReducedMotion } from "@mulverse/ui";
import { Link } from "@mulverse/ui/components/ui/link";
import { onMount, tick } from "svelte";
import CurrencySwitcher from "#lib/components/currency-switcher.svelte";
import LocaleSwitcher from "#lib/components/locale-switcher.svelte";
import ThemeSwitcher from "#lib/components/theme-switcher.svelte";
import {
  getLocalizedStoreHref,
  getStorePath,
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
let brandFace = $state<HTMLSpanElement | null>(null);
let touchTimer = 0;

const mascotMood = $derived(getMascotMood());
const isExpanded = $derived(emphasized || touchExpanded);
const isHappy = $derived(emphasized || touchExpanded || mascotMood === "happy");
const isCurious = $derived(!isHappy && mascotMood === "curious");
const isWink = $derived(!isHappy && mascotMood === "wink");
const isStoreHome = $derived(getStorePath(page.url.pathname) === "/");
const isCatalogPage = $derived(
  getStorePath(page.url.pathname).startsWith("/catalog"),
);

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
  if (
    getStorePath(window.location.pathname) === "/" &&
    !window.location.search
  ) {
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

  window.addEventListener("pointermove", trackBrandPointer, {
    capture: true,
    passive: true,
  });
  window.addEventListener("resize", measureFace, { passive: true });
  document.documentElement.addEventListener("pointerleave", resetBrandPointer);
  document.addEventListener("click", reactToClick, true);
  window.addEventListener(STORE_LOCALE_CHANGE_EVENT, updateLocale);

  return () => {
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
	<span class="inline-flex items-center overflow-hidden py-[0.14em] align-middle leading-[1.35] [perspective:600px]">
		<span
			class="relative inline-grid [transform-style:preserve-3d] transition-transform duration-[450ms] [transition-timing-function:cubic-bezier(0.4,0,0.1,1)] group-hover/flip:[transform:rotateX(90deg)] group-focus-visible/flip:[transform:rotateX(90deg)] motion-reduce:transition-none motion-reduce:group-hover/flip:transform-none"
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

<!-- Mulverse Header (Exact apps/labs layout & proportions) -->
<header
	class="fixed inset-x-0 top-0 z-50 flex items-center justify-between gap-4 border-0 bg-transparent px-[clamp(1.25rem,4.5vw,4.75rem)] py-[clamp(1.15rem,2vw,1.85rem)] text-end text-[13px] leading-[1.35] tracking-[0.04em] text-foreground uppercase pointer-events-none max-[480px]:gap-2 max-[480px]:px-3 max-[480px]:py-3.5 md:text-[15px]"
>
	<Link
		variant="muted"
		href={getLocalizedStoreHref("/", locale)}
		class="group relative flex shrink-0 items-center gap-0 pointer-events-auto no-underline [--brand-size:2.55rem] focus-visible:outline focus-visible:outline-1 focus-visible:outline-foreground focus-visible:outline-offset-[6px]"
		aria-label={m.store_brand_home({}, { locale })}
		onpointerenter={() => (emphasized = true)}
		onpointerleave={() => (emphasized = false)}
		onfocus={() => (emphasized = true)}
		onblur={() => (emphasized = false)}
		onclick={handleBrandClick}
	>
		<span
			data-expanded={isExpanded ? "true" : undefined}
			class={`relative inline-grid h-[var(--brand-size)] items-center overflow-hidden rounded-[4px] border border-[color-mix(in_srgb,var(--background)_16%,transparent)] bg-foreground [transition:grid-template-columns_420ms_cubic-bezier(0.2,0.8,0.2,1),transform_240ms_cubic-bezier(0.2,0.8,0.2,1)] ${
				isExpanded
					? "grid-cols-[var(--brand-size)_1fr] max-[639px]:grid-cols-[var(--brand-size)_0fr]"
					: "grid-cols-[var(--brand-size)_0fr] sm:group-hover:grid-cols-[var(--brand-size)_1fr] sm:group-focus-visible:grid-cols-[var(--brand-size)_1fr]"
			}`}
		>
			<span
				bind:this={brandFace}
				class="relative block h-[var(--brand-size)] w-[var(--brand-size)] shrink-0 overflow-hidden bg-foreground"
				aria-hidden="true"
			>
				<span
					class={`absolute start-[32%] w-[4px] rounded-full bg-background [transform:translate(var(--look-x,0px),var(--look-y,0px))] transition-transform duration-100 ease-out ${
						isHappy
							? "top-[35%] h-[2px]"
							: isCurious
								? "top-[30%] h-[7px]"
								: "mascot-eye-idle top-[31%] h-[6px]"
					}`}
				></span>
				<span
					class={`absolute end-[32%] w-[4px] rounded-full bg-background [transform:translate(var(--look-x,0px),var(--look-y,0px))] transition-transform duration-100 ease-out ${
						isHappy || isWink
							? "top-[35%] h-[2px]"
							: isCurious
								? "top-[30%] h-[7px]"
								: "mascot-eye-idle top-[31%] h-[6px]"
					}`}
				></span>
				<span
					class={isHappy
						? "absolute top-[58%] start-[calc(50%-6px)] h-[6px] w-[12px] rounded-b-full border-b-2 border-background bg-transparent transition-all duration-[220ms] ease-[ease]"
						: "absolute top-[58%] start-[calc(50%-4px)] h-[8px] w-[8px] rounded-full border-2 border-background bg-transparent transition-all duration-[220ms] ease-[ease]"}
				></span>
			</span>
			<span
				class={`min-w-0 overflow-hidden whitespace-nowrap text-[17px] font-bold tracking-[0.06em] text-background [transition:opacity_240ms_ease,transform_300ms_ease] md:text-[18px] ${
					isExpanded
						? "opacity-100 [transform:translateX(0)]"
						: "opacity-0 [transform:translateX(-4px)] rtl:[transform:translateX(4px)] group-hover:opacity-100 group-hover:[transform:translateX(0)] group-focus-visible:opacity-100 group-focus-visible:[transform:translateX(0)]"
				}`}
				aria-hidden="true"
			>
				<span class="inline-flex items-center gap-2 px-3 leading-none [direction:ltr]">
					<span class="inline-flex items-center leading-none">MULVERSE</span>
					<span class="inline-flex -translate-y-[0.04em] items-center font-semibold leading-none opacity-70">:</span>
					<PixelGlyph value="STORE" class="block h-[0.68em] w-auto text-background" />
				</span>
			</span>
		</span>
	</Link>

	<nav
		class="flex items-center gap-[clamp(1.25rem,2.4vw,2.5rem)] pointer-events-auto max-[768px]:gap-2.5 max-[480px]:gap-1.5"
		aria-label={m.store_nav_label({}, { locale })}
	>
		<Link
			variant="muted"
			href={getLocalizedStoreHref("/", locale)}
			aria-current={isStoreHome ? "page" : undefined}
			class={`group/flip inline-flex min-h-9 items-center gap-[5px] border-0 bg-transparent px-1 py-1.5 text-[1em] leading-[1.35] tracking-[0.04em] text-foreground no-underline transition-opacity duration-[180ms] hover:opacity-[0.62] sm:min-h-0 sm:p-0 ${
				isStoreHome ? "font-semibold" : "font-normal opacity-80"
			}`}
		>
			{@render flipText(m.store_nav_store({}, { locale }))}
		</Link>
		<Link
			variant="muted"
			href={getLocalizedStoreHref("/catalog", locale)}
			aria-current={isCatalogPage ? "page" : undefined}
			class={`group/flip inline-flex min-h-9 items-center gap-[5px] border-0 bg-transparent px-1 py-1.5 text-[1em] leading-[1.35] tracking-[0.04em] text-foreground no-underline transition-opacity duration-[180ms] hover:opacity-[0.62] sm:min-h-0 sm:p-0 ${
				isCatalogPage ? "font-semibold" : "font-normal opacity-80"
			}`}
		>
			{@render flipText(m.store_nav_apps({}, { locale }))}
		</Link>
		<Link
			variant="muted"
			href="https://www.mulverse.com"
			target="_blank"
			rel="noopener noreferrer"
			aria-label={m.store_nav_open_main_site({}, { locale })}
			class="group/flip inline-flex items-center gap-[5px] border-0 bg-transparent p-0 text-[1em] font-normal leading-[1.35] tracking-[0.04em] text-foreground no-underline transition-opacity duration-[180ms] hover:opacity-[0.62] max-[768px]:hidden"
		>
			{@render flipText(m.store_nav_main_site({}, { locale }))}
			<span class="inline-block rtl:-scale-x-100" aria-hidden="true">↗</span>
		</Link>
	</nav>

	<div
		class="flex shrink-0 items-center gap-4 pointer-events-auto max-[768px]:gap-1.5"
	>
		<CurrencySwitcher />
		<LocaleSwitcher />
		<ThemeSwitcher />
	</div>
</header>
