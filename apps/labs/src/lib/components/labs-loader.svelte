<script lang="ts">
import { prefersReducedMotion } from "@mulverse/ui";
import { Logo } from "@mulverse/ui/components/ui/logo";
import { onMount } from "svelte";
import { m } from "#lib/paraglide/messages.js";
import { getLocale } from "#lib/paraglide/runtime.js";

type Props = {
  visible: boolean;
  navigating?: boolean;
  onProgressComplete?: () => void;
};

let { visible, navigating = false, onProgressComplete }: Props = $props();
let progress = $state(0);

const locale = getLocale();
const numberFormat = new Intl.NumberFormat(locale);
const formattedPercent = $derived(numberFormat.format(progress));
const hundredsDigit = $derived(
  numberFormat.format(Math.floor(progress / 100)),
);
const remainderDigits = $derived(
  locale === "ar"
    ? (progress % 100)
        .toString()
        .padStart(2, "0")
        .replace(/\d/g, (d) => numberFormat.format(Number(d)))
    : String(progress % 100).padStart(2, "0"),
);

onMount(() => {
  if (prefersReducedMotion()) {
    progress = 100;
    onProgressComplete?.();
    return;
  }

  const duration = 1050;
  const start = performance.now();
  let frame = 0;

  const tick = (now: number): void => {
    const t = Math.min(1, (now - start) / duration);
    // Smooth power2.inOut easing
    const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
    progress = Math.round(eased * 100);
    if (t < 1) {
      frame = requestAnimationFrame(tick);
    } else {
      progress = 100;
      onProgressComplete?.();
    }
  };

  frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
});
</script>

<div
  class={`fixed inset-0 z-[100] grid place-items-center bg-background text-foreground transition-opacity duration-300 ease-out ${
    visible
      ? "pointer-events-auto opacity-100"
      : "pointer-events-none opacity-0"
  }`}
  aria-hidden={!visible}
  aria-live="polite"
>
  {#if navigating}
    <Logo
      class="h-[clamp(4.5rem,11vw,8.5rem)] w-auto text-foreground"
      aria-hidden="true"
    />
  {:else}
    <div
      class="pointer-events-none fixed inset-x-0 top-1/2 flex -translate-y-1/2 items-center justify-between px-[clamp(1.25rem,4.5vw,4.75rem)] [direction:ltr]"
      aria-label={m.loader_progress({ percent: formattedPercent })}
    >
      <span class="text-[clamp(4.5rem,11vw,10rem)] leading-none font-bold tracking-[-0.04em] text-foreground tabular-nums">
        {hundredsDigit}
      </span>
      <span class="text-[clamp(4.5rem,11vw,10rem)] leading-none font-bold tracking-[-0.04em] text-foreground tabular-nums">
        {remainderDigits}
      </span>
    </div>
  {/if}
</div>
