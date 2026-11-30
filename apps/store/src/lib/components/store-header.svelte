<script lang="ts">
import { onMount } from "svelte";
import { Link } from "@mulverse/ui/components/ui/link";
import { m } from "#lib/paraglide/messages.js";
import LocaleSwitcher from "#lib/components/locale-switcher.svelte";
import ThemeSwitcher from "#lib/components/theme-switcher.svelte";
import {
  getStoreLocale,
  STORE_LOCALE_CHANGE_EVENT,
  type StoreLocale,
} from "#lib/i18n.js";

let emphasized = $state(false);
let lookX = 0;
let lookY = 0;
let pointerFrame = 0;
let reactionTimer = 0;
let reacting = $state(false);
let brandFace = $state<HTMLSpanElement>();
let locale = $state<StoreLocale>(getStoreLocale());

function trackBrandPointer(event: PointerEvent): void {
  if (event.pointerType === "touch" || !brandFace) return;

  const bounds = brandFace.getBoundingClientRect();
  const horizontalOffset =
    (event.clientX - (bounds.left + bounds.width / 2)) / (bounds.width / 2);
  const verticalOffset =
    (event.clientY - (bounds.top + bounds.height / 2)) / (bounds.height / 2);

  lookX = Math.max(-2.5, Math.min(2.5, horizontalOffset * 2.5));
  lookY = Math.max(-2.5, Math.min(2.5, verticalOffset * 2.5));
  if (pointerFrame) return;

  pointerFrame = requestAnimationFrame(() => {
    pointerFrame = 0;
    brandFace?.style.setProperty("--look-x", `${lookX}px`);
    brandFace?.style.setProperty("--look-y", `${lookY}px`);
  });
}

function resetBrandPointer(): void {
  if (pointerFrame) {
    cancelAnimationFrame(pointerFrame);
    pointerFrame = 0;
  }

  lookX = 0;
  lookY = 0;
  brandFace?.style.setProperty("--look-x", "0px");
  brandFace?.style.setProperty("--look-y", "0px");
}

function reactToClick(): void {
  reacting = true;
  window.clearTimeout(reactionTimer);
  reactionTimer = window.setTimeout(() => {
    reacting = false;
    reactionTimer = 0;
  }, 650);
}

onMount(() => {
  const root = document.documentElement;
  const updateLocale = () => {
    locale = getStoreLocale();
  };
  window.addEventListener("pointermove", trackBrandPointer, {
    capture: true,
    passive: true,
  });
  document.addEventListener("click", reactToClick, true);
  root.addEventListener("pointerleave", resetBrandPointer);
  window.addEventListener(STORE_LOCALE_CHANGE_EVENT, updateLocale);

  return () => {
    window.removeEventListener("pointermove", trackBrandPointer, true);
    document.removeEventListener("click", reactToClick, true);
    root.removeEventListener("pointerleave", resetBrandPointer);
    window.removeEventListener(STORE_LOCALE_CHANGE_EVENT, updateLocale);
    if (pointerFrame) cancelAnimationFrame(pointerFrame);
    window.clearTimeout(reactionTimer);
  };
});
</script>

{#snippet flipText(text: string)}
  <span class="inline-flex items-center overflow-hidden align-middle [perspective:600px]">
    <span
      class="relative inline-grid [transform-style:preserve-3d] transition-transform duration-[450ms] [transition-timing-function:cubic-bezier(0.4,0,0.1,1)] group-hover/flip:[transform:rotateX(90deg)] group-focus-visible/flip:[transform:rotateX(90deg)]"
    >
      <span
        class="col-start-1 row-start-1 inline-flex items-center whitespace-nowrap [backface-visibility:hidden] [transition:transform_450ms_cubic-bezier(0.4,0,0.1,1),opacity_450ms_cubic-bezier(0.4,0,0.1,1)] group-hover/flip:[transform:translateY(-100%)] group-hover/flip:opacity-0 group-focus-visible/flip:[transform:translateY(-100%)] group-focus-visible/flip:opacity-0"
        >{text}</span
      >
      <span
        class="col-start-1 row-start-1 inline-flex origin-bottom items-center whitespace-nowrap [backface-visibility:hidden] [transform:rotateX(-90deg)_translateY(50%)] opacity-0 [transition:transform_450ms_cubic-bezier(0.4,0,0.1,1),opacity_450ms_cubic-bezier(0.4,0,0.1,1)] group-hover/flip:opacity-100 group-focus-visible/flip:opacity-100"
        aria-hidden="true">{text}</span
      >
    </span>
  </span>
{/snippet}

{#key locale}
<header
  class="fixed inset-x-0 top-0 z-50 flex items-center justify-between gap-[clamp(14px,2vw,30px)] border-0 bg-transparent px-[5em] pt-[3.4em] pb-[12em] text-start text-[clamp(12px,calc(100vw/3840*32),16px)] leading-none tracking-[0.02em] text-foreground uppercase pointer-events-none min-[769px]:max-[1024px]:px-[2em] min-[769px]:max-[1024px]:py-[2em] min-[769px]:max-[1024px]:gap-[1.1vw] max-[768px]:gap-[clamp(5px,1.3vw,10px)] max-[768px]:px-[1.8em] max-[768px]:py-[2em] max-[768px]:text-[clamp(12px,calc(100vw/1125*32),16px)]"
>
  <Link
    variant="muted"
    href="/"
    class="group relative flex shrink-0 items-center gap-0 pointer-events-auto no-underline [--brand-size:3em] focus-visible:outline focus-visible:outline-1 focus-visible:outline-foreground focus-visible:outline-offset-[7px]"
    aria-label={m.store_brand_home({}, { locale })}
    onpointerenter={() => (emphasized = true)}
    onpointerleave={() => (emphasized = false)}
    onfocus={() => (emphasized = true)}
    onblur={() => (emphasized = false)}
  >
    <span
      class="relative flex h-[var(--brand-size,clamp(44px,4vw,54px))] w-[var(--brand-size,clamp(44px,4vw,54px))] flex-[0_0_auto] items-center overflow-hidden rounded-none border border-[color-mix(in_srgb,var(--background)_16%,transparent)] bg-foreground [transform:rotate(0deg)] [transition:width_420ms_cubic-bezier(0.2,0.8,0.2,1),transform_240ms_cubic-bezier(0.2,0.8,0.2,1)] group-hover:w-[224px] group-focus-visible:w-[224px] max-[768px]:group-hover:w-[15em] max-[768px]:group-focus-visible:w-[15em]"
    >
      <span
        bind:this={brandFace}
        class="relative block h-[var(--brand-size,clamp(44px,4vw,54px))] w-[var(--brand-size,clamp(44px,4vw,54px))] flex-[0_0_var(--brand-size,clamp(44px,4vw,54px))] shrink-0 overflow-hidden bg-foreground"
        aria-hidden="true"
      >
        <span
          class={`absolute left-[32%] w-[5px] rounded-full bg-background [transform:translate(var(--look-x,0px),var(--look-y,0px))] transition-transform duration-100 ease-out ${emphasized || reacting ? "top-[34%] h-[2px]" : "top-[31%] h-[7px]"}`}
        ></span>
        <span
          class={`absolute right-[32%] w-[5px] rounded-full bg-background [transform:translate(var(--look-x,0px),var(--look-y,0px))] transition-transform duration-100 ease-out ${emphasized || reacting ? "top-[34%] h-[2px]" : "top-[31%] h-[7px]"}`}
        ></span>
        <span
          class={emphasized || reacting
            ? "absolute top-[58%] left-[calc(50%-7px)] h-[7px] w-[14px] rounded-b-full border-b-2 border-background bg-transparent transition-all duration-[220ms] ease-[ease]"
            : "absolute top-[58%] left-[calc(50%-4.5px)] h-[9px] w-[9px] rounded-full border-2 border-background bg-transparent transition-all duration-[220ms] ease-[ease]"}
        ></span>
      </span>
      <span
        class="relative ml-0 flex max-w-0 flex-[0_0_auto] items-center gap-[5px] overflow-hidden whitespace-nowrap text-[1em] font-semibold tracking-[0.09em] text-background opacity-0 [transform:translateX(-5px)] [transition:max-width_360ms_ease,margin-left_360ms_ease,opacity_240ms_ease,transform_300ms_ease] group-hover:ml-[6px] group-hover:max-w-[164px] group-hover:[transform:translateX(0)] group-hover:opacity-100 group-focus-visible:ml-[6px] group-focus-visible:max-w-[164px] group-focus-visible:[transform:translateX(0)] group-focus-visible:opacity-100 max-[768px]:text-[length:var(--text-label)] max-[768px]:group-hover:max-w-[12em] max-[768px]:group-focus-visible:max-w-[12em] max-[768px]:group-hover:text-[1em] max-[768px]:group-focus-visible:text-[1em] max-[380px]:text-[1em] max-[380px]:group-hover:ml-[6px] max-[380px]:group-focus-visible:ml-[6px]"
        aria-hidden="true"
      >
        <span class="inline-flex flex-[0_0_auto] items-center gap-[5px]">
          MULVERSE<span class="font-normal text-muted-foreground">:</span>STORE
        </span>
      </span>
    </span>
  </Link>

  <nav
    class="flex items-center gap-[clamp(14px,2vw,30px)] pointer-events-auto min-[769px]:max-[1024px]:gap-[1.1vw] min-[769px]:max-[1024px]:text-[0.8em] max-[768px]:gap-0 max-[768px]:[&>a]:hidden"
    aria-label={m.store_nav_label({}, { locale })}
  >
    <Link
      variant="muted"
      class="group/flip inline-flex items-center gap-[5px] border-0 bg-transparent p-0 text-[1.34em] font-normal leading-none tracking-[0.02em] text-foreground no-underline [transition:opacity_180ms_ease,color_var(--duration-fast)_var(--ease-standard),background-color_var(--duration-fast)_var(--ease-standard),border-color_var(--duration-fast)_var(--ease-standard),box-shadow_var(--duration-fast)_var(--ease-standard),transform_var(--duration-fast)_var(--ease-standard)] hover:opacity-[0.62]"
      href="#store-apps"
      >{@render flipText(m.store_nav_apps({}, { locale }))}</Link
    >
    <Link
      variant="muted"
      class="group/flip inline-flex items-center gap-[5px] border-0 bg-transparent p-0 text-[1.34em] font-normal leading-none tracking-[0.02em] text-foreground no-underline [transition:opacity_180ms_ease,color_var(--duration-fast)_var(--ease-standard),background-color_var(--duration-fast)_var(--ease-standard),border-color_var(--duration-fast)_var(--ease-standard),box-shadow_var(--duration-fast)_var(--ease-standard),transform_var(--duration-fast)_var(--ease-standard)] hover:opacity-[0.62]"
      href="#store-categories"
      >{@render flipText(m.store_nav_categories({}, { locale }))}</Link
    >
  </nav>

  <div
    class="flex shrink-0 items-center gap-[1.125em] pointer-events-auto min-[769px]:max-[1024px]:gap-[0.5em] max-[768px]:gap-[clamp(7px,2vw,12px)]"
  >
    <LocaleSwitcher />
    <ThemeSwitcher />
  </div>
</header>
{/key}
