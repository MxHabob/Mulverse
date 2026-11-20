<script lang="ts">
  import { Canvas } from "@threlte/core";
  import * as THREE from "three";
  import { onMount } from "svelte";
  import { m } from "#lib/paraglide/messages.js";
  import { getContext } from "svelte";
  import { LABS_CONTEXT, type LabsContext, type LabsTheme } from "#lib/labs-context";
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

  onMount(() => {
    const pointer = window.matchMedia("(pointer: coarse)");
    const updateDevice = () => {
      isTouchDevice =
        "ontouchstart" in window || navigator.maxTouchPoints > 0 || pointer.matches;
      dpr = Math.min(window.devicePixelRatio || 1, isTouchDevice ? 1.25 : 1.5);
    };

    updateDevice();
    pointer.addEventListener("change", updateDevice);
    return () => pointer.removeEventListener("change", updateDevice);
  });
</script>

<div
  class="fixed inset-0 z-[1] h-full w-full overflow-hidden touch-none bg-background [&_canvas]:block [&_canvas]:size-full [&_canvas]:touch-none"
>
  <Canvas
    dpr={dpr}
    renderMode="always"
    toneMapping={THREE.NoToneMapping}
    createRenderer={(canvas) =>
      new THREE.WebGLRenderer({
        canvas,
        antialias: false,
        powerPreference: "high-performance",
      })}
  >
    <InfiniteCanvasScene {media} {theme} {isTouchDevice} {onTextureProgress} />
  </Canvas>
  {#if showControls}
    <div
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
  {/if}
</div>
