<script lang="ts">
import { fade, fly } from "svelte/transition";
import type {
  UniverseExplorerEntry,
  UniverseInteractionState,
} from "../registry/universe-registry";

type Props = {
  universe: UniverseExplorerEntry;
  state: UniverseInteractionState;
  locale: "en" | "ar";
  onEnter: () => void;
  onOverview: () => void;
};

let { universe, state, locale, onEnter, onOverview }: Props = $props();

const title = $derived(locale === "ar" ? universe.nameAr : universe.name);
const description = $derived(
  locale === "ar" ? universe.descriptionAr : universe.description,
);
const isSelected = $derived(
  state === "selected" || state === "focused" || state === "entering",
);
</script>

<aside
  transition:fly={{ y: 14, duration: 240 }}
  aria-label={title}
  class="pointer-events-auto fixed bottom-16 right-6 z-20 w-[min(360px,calc(100vw-2rem))] border border-foreground/15 bg-background/72 p-5 text-foreground backdrop-blur-xl max-[768px]:bottom-14 max-[768px]:right-4 max-[768px]:left-4 max-[768px]:w-auto"
>
  <div class="flex items-center justify-between gap-2 text-[10px] tracking-[0.14em] uppercase text-muted-foreground">
    <span class="flex items-center gap-2">
      <span
        class="inline-block size-2 rounded-full"
        style={`background: ${universe.orb.palette.secondary}; box-shadow: 0 0 10px ${universe.orb.palette.glow};`}
      ></span>
      <span class="font-semibold text-foreground">MULVERSE</span>
      <span>// {universe.code}</span>
    </span>
    <span class="border border-foreground/15 px-1.5 py-0.5 text-[9px]">
      {state === "entering" ? "ENTERING..." : universe.status}
    </span>
  </div>

  <div class="mt-3 flex items-baseline justify-between gap-3">
    <h2 class="text-xl font-semibold tracking-tight text-foreground">{title}</h2>
    <span class="text-[11px] text-muted-foreground">{universe.metadata.dimension}</span>
  </div>

  <p class="mt-2 text-xs leading-relaxed text-muted-foreground">
    {description}
  </p>

  <div class="mt-4 grid grid-cols-3 gap-2 border-t border-foreground/10 pt-3 text-[10px]">
    <div>
      <div class="text-muted-foreground/70 uppercase">Archetype</div>
      <div class="mt-0.5 font-medium text-foreground truncate">{universe.metadata.category}</div>
    </div>
    <div>
      <div class="text-muted-foreground/70 uppercase">Identity</div>
      <div class="mt-0.5 font-medium text-foreground truncate">{universe.identityRef}</div>
    </div>
    <div>
      <div class="text-muted-foreground/70 uppercase">Energy</div>
      <div class="mt-0.5 font-medium text-foreground">{universe.metadata.energyIndex}</div>
    </div>
  </div>

  {#if isSelected}
    <div transition:fade={{ duration: 150 }} class="mt-4 flex items-center gap-2">
      <button
        type="button"
        onclick={onEnter}
        disabled={state === "entering"}
        class="flex-1 cursor-pointer bg-foreground px-3 py-2 text-[11px] font-semibold tracking-[0.08em] uppercase text-background transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        {state === "entering"
          ? locale === "ar" ? "جارٍ الدخول..." : "Entering Portal..."
          : locale === "ar" ? "دخول الكون" : "Enter Universe"}
      </button>
      <button
        type="button"
        onclick={onOverview}
        class="cursor-pointer border border-foreground/20 px-3 py-2 text-[11px] tracking-[0.08em] uppercase text-foreground transition-colors hover:bg-foreground/10"
      >
        {locale === "ar" ? "نظرة عامة" : "Overview"}
      </button>
    </div>
  {/if}
</aside>
