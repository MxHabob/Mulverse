<script lang="ts">
import { onMount } from "svelte";
import { PixelGlyph } from "@mulverse/ui";
import { Button } from "@mulverse/ui/components/ui/button";
import { Link } from "@mulverse/ui/components/ui/link";
import { m } from "#lib/paraglide/messages.js";
import type { LabsLocale } from "#lib/labs-context";

type Props = {
  showBack: boolean;
  locale: LabsLocale;
  isDark: boolean;
  onContact: () => void;
  onToggleLocale: () => void;
  onToggleTheme: () => void;
};

let {
  showBack,
  locale,
  isDark,
  onContact,
  onToggleLocale,
  onToggleTheme,
}: Props = $props();
let emphasized = $state(false);
let lookX = 0;
let lookY = 0;
let pointerFrame = 0;
let reactionTimer = 0;
let reacting = $state(false);
let brandFace: HTMLSpanElement | undefined;
const targetLocale = $derived(locale === "en" ? "ar" : "en");
const targetLanguage = $derived(
  targetLocale === "ar" ? m.language_arabic() : m.language_english(),
);
const navigationLabel = $derived.by(() => {
  locale;
  return m.lab_main_navigation();
});
const aboutLabel = $derived.by(() => {
  locale;
  return showBack ? m.lab_about_return() : m.lab_nav_about();
});
const researchLabel = $derived.by(() => {
  locale;
  return m.nav_research();
});
const contactLabel = $derived.by(() => {
  locale;
  return m.lab_nav_contact();
});
const homeLabel = $derived.by(() => {
  locale;
  return m.lab_brand_home();
});
const externalLinkLabel = $derived.by(() => {
  locale;
  return m.lab_external_link();
});
const languageSwitchLabel = $derived.by(() => {
  targetLanguage;
  return m.nav_language_switch({ language: targetLanguage });
});
const themeSwitchLabel = $derived.by(() => {
  locale;
  isDark;
  return isDark ? m.nav_switch_to_light_theme() : m.nav_switch_to_dark_theme();
});

function trackBrandPointer(event: PointerEvent) {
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

function resetBrandPointer() {
  if (pointerFrame) {
    cancelAnimationFrame(pointerFrame);
    pointerFrame = 0;
  }

  lookX = 0;
  lookY = 0;
  brandFace?.style.setProperty("--look-x", "0px");
  brandFace?.style.setProperty("--look-y", "0px");
}

function reactToClick() {
  reacting = true;
  window.clearTimeout(reactionTimer);
  reactionTimer = window.setTimeout(() => {
    reacting = false;
    reactionTimer = 0;
  }, 650);
}

onMount(() => {
  const root = document.documentElement;
  window.addEventListener("pointermove", trackBrandPointer, {
    capture: true,
    passive: true,
  });
  document.addEventListener("click", reactToClick, true);
  root.addEventListener("pointerleave", resetBrandPointer);

  return () => {
    window.removeEventListener("pointermove", trackBrandPointer, true);
    document.removeEventListener("click", reactToClick, true);
    root.removeEventListener("pointerleave", resetBrandPointer);
    if (pointerFrame) cancelAnimationFrame(pointerFrame);
    window.clearTimeout(reactionTimer);
  };
});
</script>

{#snippet flipText(text: string)}
  <span class="inline-flex items-center overflow-hidden py-[0.14em] align-middle leading-[1.35] [perspective:600px]">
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

<header
  class="fixed inset-x-0 top-0 z-50 flex items-center justify-between gap-4 border-0 bg-transparent px-[clamp(1.25rem,4.5vw,4.75rem)] py-[clamp(1.15rem,2vw,1.85rem)] text-end text-[13px] leading-[1.35] tracking-[0.04em] text-foreground uppercase pointer-events-none md:text-[15px]"
>
  <Link
    variant="muted"
    href="/"
    class="group relative flex shrink-0 items-center gap-0 pointer-events-auto no-underline [--brand-size:2.55rem] focus-visible:outline focus-visible:outline-1 focus-visible:outline-foreground focus-visible:outline-offset-[6px]"
    aria-label={homeLabel}
    onpointerenter={() => (emphasized = true)}
    onpointerleave={() => (emphasized = false)}
    onfocus={() => (emphasized = true)}
    onblur={() => (emphasized = false)}
  >
    <span
      class="relative inline-grid h-[var(--brand-size)] grid-cols-[var(--brand-size)_0fr] items-center overflow-hidden rounded-[4px] border border-[color-mix(in_srgb,var(--background)_16%,transparent)] bg-foreground [transition:grid-template-columns_420ms_cubic-bezier(0.2,0.8,0.2,1),transform_240ms_cubic-bezier(0.2,0.8,0.2,1)] group-hover:grid-cols-[var(--brand-size)_1fr] group-focus-visible:grid-cols-[var(--brand-size)_1fr]"
    >
      <span
        bind:this={brandFace}
        class="relative block h-[var(--brand-size)] w-[var(--brand-size)] shrink-0 overflow-hidden bg-foreground"
        aria-hidden="true"
      >
        <span
          class={`absolute start-[32%] w-[4px] rounded-full bg-background [transform:translate(var(--look-x,0px),var(--look-y,0px))] transition-transform duration-100 ease-out ${emphasized || reacting ? "top-[35%] h-[2px]" : "top-[31%] h-[6px]"}`}
        ></span>
        <span
          class={`absolute end-[32%] w-[4px] rounded-full bg-background [transform:translate(var(--look-x,0px),var(--look-y,0px))] transition-transform duration-100 ease-out ${emphasized || reacting ? "top-[35%] h-[2px]" : "top-[31%] h-[6px]"}`}
        ></span>
        <span
          class={emphasized || reacting
            ? "absolute top-[58%] start-[calc(50%-6px)] h-[6px] w-[12px] rounded-b-full border-b-2 border-background bg-transparent transition-all duration-[220ms] ease-[ease]"
            : "absolute top-[58%] start-[calc(50%-4px)] h-[8px] w-[8px] rounded-full border-2 border-background bg-transparent transition-all duration-[220ms] ease-[ease]"}
        ></span>
      </span>
      <span
        class="min-w-0 overflow-hidden whitespace-nowrap text-[17px] font-bold tracking-[0.06em] text-background opacity-0 [transform:translateX(-4px)] rtl:[transform:translateX(4px)] [transition:opacity_240ms_ease,transform_300ms_ease] group-hover:[transform:translateX(0)] group-hover:opacity-100 group-focus-visible:[transform:translateX(0)] group-focus-visible:opacity-100 md:text-[18px]"
        aria-hidden="true"
      >
        <span class="inline-flex items-center gap-2 px-3 leading-none [direction:ltr]">
          <span class="inline-flex items-center leading-none">MULVERSE</span>
          <span class="inline-flex -translate-y-[0.04em] items-center font-semibold leading-none opacity-70">:</span>
          <PixelGlyph value="LABS" class="block h-[0.68em] w-auto text-background" />
        </span>
      </span>
    </span>
  </Link>

  <nav
    class="flex items-center gap-[clamp(1.25rem,2.4vw,2.5rem)] pointer-events-auto max-[768px]:gap-3"
    aria-label={navigationLabel}
  >
    {#if showBack}
      <Link
        variant="muted"
        class="group/flip inline-flex items-center gap-[5px] border-0 bg-transparent p-0 text-[1em] font-normal leading-[1.35] tracking-[0.04em] text-foreground no-underline transition-opacity duration-[180ms] hover:opacity-[0.62]"
        href="/"
        >{@render flipText(aboutLabel)}</Link
      >
    {:else}
      <Link
        variant="muted"
        class="group/flip inline-flex items-center gap-[5px] border-0 bg-transparent p-0 text-[1em] font-normal leading-[1.35] tracking-[0.04em] text-foreground no-underline transition-opacity duration-[180ms] hover:opacity-[0.62]"
        href="/about"
        >{@render flipText(aboutLabel)}</Link
      >
    {/if}
    <Link
      variant="muted"
      class="group/flip inline-flex items-center gap-[5px] border-0 bg-transparent p-0 text-[1em] font-normal leading-[1.35] tracking-[0.04em] text-foreground no-underline transition-opacity duration-[180ms] hover:opacity-[0.62]"
      href="/r"
      >{@render flipText(researchLabel)}</Link
    >
    <Button
      variant="ghost"
      class="group/flip inline-flex !h-auto items-center gap-[5px] !border-0 !bg-transparent !p-0 text-[1em] font-normal leading-[1.35] tracking-[0.04em] text-foreground transition-opacity duration-[180ms] hover:opacity-[0.62]"
      type="button"
      onclick={onContact}
    >{@render flipText(contactLabel)}</Button>
    <Link
      variant="muted"
      class="group/flip inline-flex items-center gap-[5px] border-0 bg-transparent p-0 text-[1em] font-normal leading-[1.35] tracking-[0.04em] text-foreground no-underline transition-opacity duration-[180ms] hover:opacity-[0.62] max-[768px]:hidden"
      href="https://www.mulverse.com"
      target="_blank"
      rel="noopener noreferrer"
    >
      {@render flipText(externalLinkLabel)} <span class="inline-block rtl:-scale-x-100" aria-hidden="true">↗</span>
    </Link>
  </nav>

  <div
    class="flex shrink-0 items-center gap-4 pointer-events-auto max-[768px]:gap-2.5"
  >
    <Button
      variant="ghost"
      class="inline-flex cursor-pointer items-center justify-center !border-0 !bg-transparent px-0 py-1 text-[1em] font-medium leading-none tracking-[0.04em] text-foreground transition-opacity duration-[var(--duration-fast)] hover:opacity-[0.62] focus-visible:outline focus-visible:outline-1 focus-visible:outline-foreground focus-visible:outline-offset-[5px]"
      type="button"
      aria-label={languageSwitchLabel}
      onclick={onToggleLocale}
    >
      {targetLocale.toUpperCase()}
    </Button>
    <Button
      variant="ghost"
      class="inline-flex size-9 items-center justify-center !border-0 !bg-transparent p-0 text-foreground"
      type="button"
      aria-label={themeSwitchLabel}
      title={themeSwitchLabel}
      onclick={onToggleTheme}
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        aria-hidden="true"
      >
        {#if isDark}
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
        {:else}
          <path d="M20.2 15.1A8.5 8.5 0 0 1 8.9 3.8 8.5 8.5 0 1 0 20.2 15.1Z" />
        {/if}
      </svg>
    </Button>
  </div>
</header>
