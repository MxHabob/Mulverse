<script lang="ts">
import { fade, fly } from "svelte/transition";
import ProjectLogo from "#lib/components/project-logo.svelte";
import {
  UNIVERSE_EXPLORER_REGISTRY,
  type UniverseExplorerEntry,
  type UniverseInteractionState,
} from "../registry/universe-registry";

type Props = {
  universe: UniverseExplorerEntry;
  accentHex?: string;
  state: UniverseInteractionState;
  locale: "en" | "ar";
  onEnterUniverse: (entry: UniverseExplorerEntry) => void;
  onJumpToUniverse: (id: string) => void;
  onOverview: () => void;
};

let {
  universe,
  accentHex,
  state,
  locale,
  onEnterUniverse,
  onJumpToUniverse,
  onOverview,
}: Props = $props();

const title = $derived(locale === "ar" ? universe.nameAr : universe.name);
const description = $derived(
  locale === "ar" ? universe.descriptionAr : universe.description,
);
const glowColor = $derived(accentHex ?? universe.orb.palette.secondary);
const isSelected = $derived(state === "selected" || state === "focused");

const connectedEntries = $derived.by(() =>
  universe.connections
    .map((id) => UNIVERSE_EXPLORER_REGISTRY.find((u) => u.id === id))
    .filter((u): u is UniverseExplorerEntry => Boolean(u)),
);
</script>

<aside
  transition:fly={{ y: 14, duration: 260 }}
  aria-label={title}
  style={`border-color: color-mix(in oklch, ${glowColor} 28%, transparent); box-shadow: 0 24px 64px -20px color-mix(in oklch, ${glowColor} 25%, transparent);`}
  class="pointer-events-auto fixed bottom-16 right-6 z-20 w-[min(360px,calc(100vw-2rem))] border bg-background/60 p-5 text-foreground backdrop-blur-2xl transition-colors duration-300 max-[768px]:bottom-4 max-[768px]:right-4 max-[768px]:left-4 max-[768px]:w-auto max-[768px]:p-3.5"
>
  <div class="flex items-center justify-between gap-2 text-[10px] tracking-[0.14em] uppercase text-muted-foreground">
    <span class="flex items-center gap-2">
      <span
        class="inline-block size-2 rounded-full transition-all duration-300"
        style={`background: ${glowColor}; box-shadow: 0 0 12px ${glowColor};`}
      ></span>
      <span class="font-semibold text-foreground">MULVERSE</span>
      <span>// {universe.code}</span>
    </span>
    <span class="border border-foreground/15 px-1.5 py-0.5 text-[9px]">
      {universe.status}
    </span>
  </div>

  <div class="mt-3 flex items-center justify-between gap-3">
    <div class="flex items-center gap-2.5 min-w-0">
      <ProjectLogo
        src={`/projects/${universe.id}/logo.svg`}
        alt={title}
        class="h-6 w-auto shrink-0"
      />
      <h2 class="text-xl font-semibold tracking-tight text-foreground truncate">{title}</h2>
    </div>
    <span class="shrink-0 text-[11px] text-muted-foreground">{universe.metadata.mediaCount} {locale === "ar" ? "مشاهد" : "views"}</span>
  </div>

  <p class="mt-2 text-xs leading-relaxed text-muted-foreground">
    {description}
  </p>

  <div class="mt-4 grid grid-cols-2 gap-2 border-t border-foreground/10 pt-3 text-[10px]">
    <div>
      <div class="text-muted-foreground/70 uppercase">{locale === "ar" ? "التخصص" : "Domain"}</div>
      <div class="mt-0.5 font-medium text-foreground truncate">{universe.metadata.category}</div>
    </div>
    <div>
      <div class="text-muted-foreground/70 uppercase">{locale === "ar" ? "المنصات" : "Platforms"}</div>
      <div class="mt-0.5 font-medium text-foreground truncate">{universe.metadata.platforms}</div>
    </div>
  </div>

  {#if isSelected}
    <div transition:fade={{ duration: 180 }} class="mt-4 border-t border-foreground/10 pt-3">
      <button
        type="button"
        onclick={() => onEnterUniverse(universe)}
        style={`border-color: color-mix(in oklch, ${glowColor} 45%, transparent); background: color-mix(in oklch, ${glowColor} 14%, transparent);`}
        class="mb-3 flex w-full cursor-pointer items-center justify-between border px-3 py-2 text-[11px] font-medium tracking-[0.12em] uppercase text-foreground transition-all hover:brightness-110"
      >
        <span>{locale === "ar" ? "دخول إلى الكون" : "Enter Realm"}</span>
        <span>{locale === "ar" ? "←" : "→"}</span>
      </button>

      {#if connectedEntries.length > 0}
        <div class="text-[9px] tracking-[0.12em] uppercase text-muted-foreground/75">
          {locale === "ar" ? "الأكوان المتصلة (انتقال عبر المسار)" : "Connected Realms"}
        </div>
        <div class="mt-2 flex flex-wrap gap-1.5">
          {#each connectedEntries as target (target.id)}
            <button
              type="button"
              onclick={() => onJumpToUniverse(target.id)}
              class="cursor-pointer border border-foreground/18 bg-foreground/5 px-2.5 py-1 text-[10px] tracking-[0.06em] text-foreground transition-colors hover:border-foreground/45 hover:bg-foreground/12"
            >
              {locale === "ar" ? target.nameAr : target.name} →
            </button>
          {/each}
        </div>
      {/if}

      <button
        type="button"
        onclick={onOverview}
        class="mt-3 w-full cursor-pointer border border-foreground/20 py-1.5 text-[10px] tracking-[0.1em] uppercase text-muted-foreground transition-colors hover:bg-foreground/10 hover:text-foreground"
      >
        {locale === "ar" ? "العودة للاستكشاف الحر (Esc)" : "Release Focus (Esc)"}
      </button>
    </div>
  {/if}
</aside>
