<script lang="ts">
import { prefersReducedMotion } from "@mulverse/ui";
import { ArrowUpRight } from "@mulverse/ui/icons";
import { Button } from "@mulverse/ui/components/ui/button";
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
let hovered = $state(false);
let touchExpanded = $state(false);
let faceEl = $state<HTMLSpanElement | null>(null);
let touchTimer = 0;

const mascotMood = $derived(getMascotMood());
const isExpanded = $derived(hovered || touchExpanded);
const isHappy = $derived(
  hovered || touchExpanded || mascotMood === "happy",
);
const isCurious = $derived(!isHappy && mascotMood === "curious");
const isWink = $derived(!isHappy && mascotMood === "wink");

function updateInkOrigin(event: PointerEvent): void {
  const target = event.currentTarget;
  if (!(target instanceof HTMLElement)) return;
  const bounds = target.getBoundingClientRect();
  target.style.setProperty("--ink-x", `${event.clientX - bounds.left}px`);
  target.style.setProperty("--ink-y", `${event.clientY - bounds.top}px`);
}

function handleBrandClick(event: MouseEvent): void {
  pulseMascot(800);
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

  const measureFace = (): void => {
    if (!faceEl) return;
    const bounds = faceEl.getBoundingClientRect();
    faceCenterX = bounds.left + bounds.width / 2;
    faceCenterY = bounds.top + bounds.height / 2;
  };

  const updateLocale = () => {
    locale = getStoreLocale();
    void tick().then(measureFace);
  };

  measureFace();

  let frame = 0;
  let lookX = 0;
  let lookY = 0;

  const trackPointer = (event: PointerEvent): void => {
    if (
      event.pointerType !== "mouse" ||
      document.hidden ||
      prefersReducedMotion() ||
      !faceEl
    ) {
      return;
    }

    const dx = (event.clientX - faceCenterX) / 240;
    const dy = (event.clientY - faceCenterY) / 240;

    lookX = Math.max(-3.2, Math.min(3.2, dx * 3.2));
    lookY = Math.max(-2.6, Math.min(2.8, dy * 2.8));

    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      faceEl?.style.setProperty("--look-x", `${lookX}px`);
      faceEl?.style.setProperty("--look-y", `${lookY}px`);
    });
  };

  const resetPointer = (): void => {
    lookX = 0;
    lookY = 0;
    faceEl?.style.setProperty("--look-x", "0px");
    faceEl?.style.setProperty("--look-y", "0px");
  };

  const onAnyClick = (event: MouseEvent): void => {
    const target = event.target as HTMLElement | null;
    if (target?.closest("button, a")) {
      pulseMascot(520);
    }
  };

  window.addEventListener("pointermove", trackPointer, {
    capture: true,
    passive: true,
  });
  window.addEventListener("resize", measureFace, { passive: true });
  document.documentElement.addEventListener("pointerleave", resetPointer);
  document.addEventListener("click", onAnyClick, true);
  window.addEventListener(STORE_LOCALE_CHANGE_EVENT, updateLocale);

  return () => {
    window.removeEventListener("pointermove", trackPointer, true);
    window.removeEventListener("resize", measureFace);
    document.documentElement.removeEventListener("pointerleave", resetPointer);
    document.removeEventListener("click", onAnyClick, true);
    window.removeEventListener(STORE_LOCALE_CHANGE_EVENT, updateLocale);
    if (frame) cancelAnimationFrame(frame);
    window.clearTimeout(touchTimer);
    clearMascotReaction();
  };
});
</script>

{#snippet flipLabel(text: string)}
	<span class="inline-flex items-center overflow-hidden align-middle [perspective:500px]">
		<span
			class="relative inline-grid [transform-style:preserve-3d] transition-transform duration-300 ease-out group-hover/flip:[transform:rotateX(90deg)] group-focus-visible/flip:[transform:rotateX(90deg)] motion-reduce:transition-none motion-reduce:group-hover/flip:transform-none"
		>
			<span
				class="col-start-1 row-start-1 inline-flex items-center whitespace-nowrap [backface-visibility:hidden] transition-[transform,opacity] duration-300 group-hover/flip:-translate-y-full group-hover/flip:opacity-0 motion-reduce:transition-none motion-reduce:group-hover/flip:translate-y-0 motion-reduce:group-hover/flip:opacity-100"
			>
				{text}
			</span>
			<span
				class="col-start-1 row-start-1 inline-flex origin-bottom items-center whitespace-nowrap [backface-visibility:hidden] [transform:rotateX(-90deg)_translateY(50%)] opacity-0 transition-[transform,opacity] duration-300 group-hover/flip:opacity-100 motion-reduce:hidden"
				aria-hidden="true"
			>
				{text}
			</span>
		</span>
	</span>
{/snippet}

<header
	class="sticky top-0 z-40 h-[var(--store-header-height)] w-full border-b border-[var(--store-hairline)] bg-[color-mix(in_oklch,var(--store-surface)_84%,transparent)] shadow-[var(--store-specular)] backdrop-blur-md [contain:layout_style]"
>
	<div class="store-container flex h-full items-center justify-between gap-3">
		<!-- Restored & Elevated Interactive Mulverse Mascot Lockup -->
		<Link
			variant="muted"
			href="/"
			class="group relative inline-flex shrink-0 items-center text-foreground no-underline hover:text-foreground hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
			aria-label={m.store_brand_home({}, { locale })}
			onpointerenter={() => (hovered = true)}
			onpointerleave={() => (hovered = false)}
			onfocus={() => (hovered = true)}
			onblur={() => (hovered = false)}
			onclick={handleBrandClick}
		>
			<span
				data-expanded={touchExpanded ? "true" : undefined}
				class="relative flex h-10 w-10 items-center overflow-hidden border border-[var(--store-hairline-strong)] bg-foreground text-background shadow-[0_6px_18px_-10px_oklch(0_0_0/0.45)] transition-[width,box-shadow,transform] duration-[380ms] ease-[cubic-bezier(0.2,0.8,0.2,1)] group-hover:w-[13.5rem] group-focus-visible:w-[13.5rem] data-[expanded=true]:w-[13.5rem] active:scale-95 sm:h-11 sm:w-11 sm:group-hover:w-[14.75rem] sm:group-focus-visible:w-[14.75rem] sm:data-[expanded=true]:w-[14.75rem]"
			>
				<!-- Living Mascot Square Face -->
				<span
					bind:this={faceEl}
					class="relative block size-10 shrink-0 overflow-hidden bg-foreground sm:size-11"
					aria-hidden="true"
				>
					<!-- Left eye -->
					<span
						class={`absolute left-[29%] w-[5px] rounded-full bg-background transition-[top,height,transform,border-radius] duration-150 ease-out ${
							isHappy
								? "top-[35%] h-[2.5px] [transform:translate(var(--look-x,0px),var(--look-y,0px))_rotate(-8deg)]"
								: isCurious
									? "top-[36%] h-[8px] [transform:translate(var(--look-x,0px),calc(var(--look-y,0px)+2px))]"
									: "mascot-eye-idle top-[30%] h-[7px] [transform:translate(var(--look-x,0px),var(--look-y,0px))] group-hover:top-[35%] group-hover:h-[2.5px]"
						}`}
					></span>

					<!-- Right eye -->
					<span
						class={`absolute right-[29%] w-[5px] rounded-full bg-background transition-[top,height,transform,border-radius] duration-150 ease-out ${
							isHappy || isWink
								? "top-[35%] h-[2.5px] [transform:translate(var(--look-x,0px),var(--look-y,0px))_rotate(8deg)]"
								: isCurious
									? "top-[36%] h-[8px] [transform:translate(var(--look-x,0px),calc(var(--look-y,0px)+2px))]"
									: "mascot-eye-idle top-[30%] h-[7px] [transform:translate(var(--look-x,0px),var(--look-y,0px))] group-hover:top-[35%] group-hover:h-[2.5px]"
						}`}
					></span>

					<!-- Expressive mouth -->
					<span
						class={`absolute left-1/2 -translate-x-1/2 bg-transparent transition-all duration-200 ease-out ${
							isHappy
								? "top-[57%] h-[7px] w-[14px] rounded-b-full border-b-2 border-background"
								: isCurious
									? "top-[60%] h-[7px] w-[7px] rounded-full border-2 border-primary"
									: "top-[57%] h-[8.5px] w-[8.5px] rounded-full border-2 border-background group-hover:h-[7px] group-hover:w-[14px] group-hover:rounded-none group-hover:rounded-b-full group-hover:border-0 group-hover:border-b-2"
						}`}
					></span>
				</span>

				<!-- Expanding MULVERSE : STORE Nameplate (RTL/LTR-safe) -->
				<span
					class={`flex items-center overflow-hidden whitespace-nowrap pe-3.5 text-[11px] font-bold tracking-[0.12em] text-background transition-[opacity,transform] duration-250 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 sm:text-xs ${
						isExpanded
							? "translate-x-0 opacity-100"
							: "translate-x-1 opacity-0 rtl:-translate-x-1"
					}`}
					dir="ltr"
					aria-hidden="true"
				>
					<span>MULVERSE</span>
					<span class="mx-1.5 text-primary">:</span>
					<span class="font-semibold opacity-80">STORE</span>
				</span>
			</span>
		</Link>

		<nav
			class="hidden items-center gap-1 md:flex"
			aria-label={m.store_nav_label({}, { locale })}
		>
			<Link
				variant="muted"
				href="#store-apps"
				class="group/flip rounded-full px-4 py-1.5 text-sm font-medium text-muted-foreground no-underline transition-colors hover:bg-muted/70 hover:text-foreground hover:no-underline"
			>
				{@render flipLabel(m.store_nav_apps({}, { locale }))}
			</Link>
			<Link
				variant="muted"
				href="#store-categories"
				class="group/flip rounded-full px-4 py-1.5 text-sm font-medium text-muted-foreground no-underline transition-colors hover:bg-muted/70 hover:text-foreground hover:no-underline"
			>
				{@render flipLabel(m.store_nav_categories({}, { locale }))}
			</Link>
		</nav>

		<div class="flex shrink-0 items-center gap-2">
			<LocaleSwitcher />
			<ThemeSwitcher />
			<Button
				href="https://mulverse.com"
				target="_blank"
				rel="noopener noreferrer"
				size="sm"
				onpointerenter={updateInkOrigin}
				class="mulverse-ink-pill hidden h-9 rounded-full border border-foreground bg-foreground px-4 text-xs font-medium text-background shadow-none sm:inline-flex"
				aria-label={m.store_nav_open_main_site({}, { locale })}
			>
				<span>{m.store_nav_main_site({}, { locale })}</span>
				<ArrowUpRight class="size-3.5 rtl:-scale-x-100" aria-hidden="true" />
			</Button>
		</div>
	</div>
</header>
