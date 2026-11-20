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

<div class="lab-infinite-canvas">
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
    <div class="lab-canvas-controls">
      {#if isTouchDevice}
        <span><b>{controls.drag}</b> {controls.move}</span>
        <span class="lab-canvas-controls__divider"></span>
        <span><b>{controls.pinch}</b> {controls.zoom}</span>
      {:else}
        <span><b>{controls.drag}</b> {controls.explore}</span>
        <span class="lab-canvas-controls__divider"></span>
        <span><b>WASD</b> {controls.move}</span>
        <span class="lab-canvas-controls__divider"></span>
        <span><b>QE</b> {controls.vertical}</span>
        <span class="lab-canvas-controls__divider"></span>
        <span><b>{controls.scroll}</b> {controls.zoom}</span>
      {/if}
    </div>
  {/if}
</div>

<style>
  .lab-infinite-canvas {
    position: fixed;
    z-index: 1;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: var(--background);
    touch-action: none;
  }

  .lab-infinite-canvas :global(canvas) {
    display: block;
    width: 100%;
    height: 100%;
    touch-action: none;
  }
</style>
