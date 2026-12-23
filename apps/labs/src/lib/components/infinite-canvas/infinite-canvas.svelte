<script lang="ts">
import { goto } from "$app/navigation";
import { Canvas } from "@threlte/core";
import * as THREE from "three";
import { getContext, onMount } from "svelte";
import { fade } from "svelte/transition";
import { m } from "#lib/paraglide/messages.js";
import {
  LABS_CONTEXT,
  type LabsContext,
  type LabsTheme,
} from "#lib/labs-context";
import UniverseCard from "#lib/universe-explorer/components/universe-card.svelte";
import type {
  UniverseExplorerEntry,
  UniverseInteractionState,
} from "#lib/universe-explorer/registry/universe-registry";
import InfiniteCanvasScene from "./scene.svelte";
import type { MediaItem } from "./types";

type Props = {
  media: MediaItem[];
  theme: LabsTheme;
  onTextureProgress?: (progress: number) => void;
  showControls?: boolean;
};

let { media, theme, onTextureProgress, showControls = false }: Props = $props();
const labs = getContext<LabsContext>(LABS_CONTEXT);
let isTouchDevice = $state(false);
let dpr = $state(1);

let hoveredUniverse = $state<UniverseExplorerEntry | null>(null);
let hoveredAccent = $state<string | undefined>(undefined);
let selectedUniverse = $state<UniverseExplorerEntry | null>(null);
let selectedAccent = $state<string | undefined>(undefined);
let jumpTargetId = $state<string | null>(null);
let isEntering = $state(false);
let controlsVisible = $state(true);

const interactionState = $derived.by<UniverseInteractionState>(() => {
  if (isEntering) return "entering";
  if (selectedUniverse) return "selected";
  if (hoveredUniverse) return "hover";
  return "default";
});

const controls = $derived.by(() => {
  labs.locale.current;
  return {
    drag: m.lab_drag(),
    explore: m.lab_explore(),
    move: m.lab_move(),
    vertical: m.lab_vertical(),
    scroll: m.lab_scroll(),
    pinch: m.lab_pinch(),
    zoom: m.lab_zoom(),
  };
});

function handleEnterUniverse(entry: UniverseExplorerEntry): void {
  if (isEntering) return;
  isEntering = true;
  selectedUniverse = entry;
  void goto(`/universes/${entry.id}`);
}

function handleJumpToUniverse(id: string): void {
  jumpTargetId = null;
  queueMicrotask(() => {
    jumpTargetId = id;
  });
}

function handleOverview(): void {
  selectedUniverse = null;
  selectedAccent = undefined;
  jumpTargetId = null;
}

onMount(() => {
  const pointer = window.matchMedia("(pointer: coarse)");
  const updateDevice = () => {
    isTouchDevice =
      "ontouchstart" in window ||
      navigator.maxTouchPoints > 0 ||
      pointer.matches;
    dpr = Math.min(window.devicePixelRatio || 1, isTouchDevice ? 1.25 : 1.75);
  };

  updateDevice();
  pointer.addEventListener("change", updateDevice);
  return () => pointer.removeEventListener("change", updateDevice);
});
</script>

<div
  class="fixed inset-0 z-[1] h-full w-full overflow-hidden overscroll-none touch-none bg-background [&_canvas]:block [&_canvas]:size-full [&_canvas]:touch-none"
>
  <Canvas
    dpr={dpr}
    renderMode="always"
    toneMapping={THREE.ACESFilmicToneMapping}
    createRenderer={(canvas) =>
      new THREE.WebGLRenderer({
        canvas,
        antialias: false,
        powerPreference: "high-performance",
      })}
  >
    <InfiniteCanvasScene
      {media}
      {theme}
      {isTouchDevice}
      selectedUniverseId={selectedUniverse?.id ?? null}
      {jumpTargetId}
      {interactionState}
      {onTextureProgress}
      onFirstInteract={() => (controlsVisible = false)}
      onHoverUniverse={(entry, accent) => {
        hoveredUniverse = entry;
        hoveredAccent = accent;
      }}
      onSelectUniverse={(entry, accent) => {
        selectedUniverse = entry;
        selectedAccent = accent;
      }}
      onEnterUniverse={handleEnterUniverse}
    />
  </Canvas>

  {#if selectedUniverse}
    <UniverseCard
      universe={selectedUniverse}
      accentHex={selectedAccent}
      state={interactionState}
      locale={labs.locale.current}
      onEnterUniverse={handleEnterUniverse}
      onJumpToUniverse={handleJumpToUniverse}
      onOverview={handleOverview}
    />
  {:else if hoveredUniverse}
    <div
      transition:fade={{ duration: 140 }}
      class="pointer-events-none fixed bottom-16 right-6 z-20 flex items-center gap-2.5 border border-foreground/15 bg-background/60 px-3.5 py-2 text-xs text-foreground backdrop-blur-xl max-[768px]:hidden"
    >
      <span
        class="inline-block size-2 rounded-full"
        style={`background: ${hoveredAccent ?? hoveredUniverse.orb.palette.secondary}; box-shadow: 0 0 10px ${hoveredAccent ?? hoveredUniverse.orb.palette.secondary};`}
      ></span>
      <span class="font-medium">
        {labs.locale.current === "ar" ? hoveredUniverse.nameAr : hoveredUniverse.name}
      </span>
      <span class="text-[10px] tracking-[0.08em] text-muted-foreground">
        {hoveredUniverse.code}
      </span>
    </div>
  {/if}

  {#if showControls && !selectedUniverse}
    {#if controlsVisible}
      <div
        transition:fade={{ duration: 300 }}
        class="absolute bottom-6 left-1/2 z-[6] flex -translate-x-1/2 items-center gap-3 border border-foreground/14 bg-background/46 px-4 py-[11px] text-[9px] tracking-[0.06em] text-muted-foreground whitespace-nowrap backdrop-blur-[16px] select-none pointer-events-none rounded-[3px] [@media(max-width:768px)]:bottom-5 [@media(max-width:768px)]:gap-2 [@media(max-width:768px)]:px-3 [@media(max-width:768px)]:py-2.5 [@media(max-width:768px)]:text-[8px] [@media(max-width:380px)]:gap-1.5 [@media(max-width:380px)]:px-[9px] [@media(max-width:380px)]:[&>span:nth-child(4)]:hidden [@media(max-width:380px)]:[&>span:nth-child(5)]:hidden [@media(max-width:380px)]:[&>span:nth-child(6)]:hidden"
      >
        {#if isTouchDevice}
          <span><b class="font-semibold text-foreground">{controls.drag}</b> {controls.move}</span>
          <span class="h-3 w-px bg-foreground/18"></span>
          <span><b class="font-semibold text-foreground">{controls.pinch}</b> {controls.zoom}</span>
        {:else}
          <span><b class="font-semibold text-foreground">{controls.drag}</b> {controls.explore}</span>
          <span class="h-3 w-px bg-foreground/18"></span>
          <span><b class="font-semibold text-foreground">WASD</b> {controls.move}</span>
          <span class="h-3 w-px bg-foreground/18"></span>
          <span><b class="font-semibold text-foreground">QE</b> {controls.vertical}</span>
          <span class="h-3 w-px bg-foreground/18"></span>
          <span><b class="font-semibold text-foreground">{controls.scroll}</b> {controls.zoom}</span>
        {/if}
      </div>
    {:else}
      <button
        type="button"
        transition:fade={{ duration: 200 }}
        onclick={() => (controlsVisible = true)}
        aria-label="Show navigation controls"
        class="pointer-events-auto fixed bottom-6 left-6 z-[6] flex size-7 cursor-pointer items-center justify-center border border-foreground/15 bg-background/45 text-[11px] font-medium text-muted-foreground backdrop-blur-md transition-colors hover:border-foreground/40 hover:text-foreground"
      >
        ?
      </button>
    {/if}
  {/if}
</div>
