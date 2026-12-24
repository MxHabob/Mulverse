<script lang="ts">
import { Canvas } from "@threlte/core";
import * as THREE from "three";
import { onMount } from "svelte";
import type { LabsTheme } from "#lib/labs-context";
import YggdrasilScene from "./yggdrasil-scene.svelte";

type Props = {
  theme: LabsTheme;
  pointerX?: number;
  pointerY?: number;
  scrollProgress?: number;
  mode?: "tree" | "branch";
  accentColor?: string;
  primaryColor?: string;
  secondaryColor?: string;
  class?: string;
};

let {
  theme,
  pointerX = 0,
  pointerY = 0,
  scrollProgress = 0,
  mode = "tree",
  accentColor,
  primaryColor,
  secondaryColor,
  class: className = "absolute inset-0",
}: Props = $props();

let containerEl: HTMLDivElement | undefined;
let isVisible = $state(true);
let webglSupported = $state(true);
let dpr = $state(1);

onMount(() => {
  const probe = document.createElement("canvas");
  const gl = probe.getContext("webgl2") ?? probe.getContext("webgl");
  if (!gl) {
    webglSupported = false;
    return;
  }

  const pointer = window.matchMedia("(pointer: coarse)");
  const updateDpr = () => {
    const isTouch =
      "ontouchstart" in window ||
      navigator.maxTouchPoints > 0 ||
      pointer.matches;
    dpr = Math.min(window.devicePixelRatio || 1, isTouch ? 1.25 : 1.75);
  };
  updateDpr();
  pointer.addEventListener("change", updateDpr);

  const observer = new IntersectionObserver(
    (entries) => {
      isVisible = entries.some((entry) => entry.isIntersecting);
    },
    { threshold: 0.02 },
  );
  if (containerEl) {
    observer.observe(containerEl);
  }

  return () => {
    pointer.removeEventListener("change", updateDpr);
    observer.disconnect();
  };
});
</script>

<div
  bind:this={containerEl}
  class={`pointer-events-none overflow-hidden bg-background [&_canvas]:block [&_canvas]:size-full ${className}`}
  aria-hidden="true"
>
  {#if webglSupported}
    <Canvas
      {dpr}
      renderMode="always"
      toneMapping={THREE.ACESFilmicToneMapping}
      createRenderer={(canvas) =>
        new THREE.WebGLRenderer({
          canvas,
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        })}
    >
      <YggdrasilScene
        {theme}
        {pointerX}
        {pointerY}
        {scrollProgress}
        {mode}
        {accentColor}
        {primaryColor}
        {secondaryColor}
        active={isVisible}
      />
    </Canvas>
  {:else}
    <div
      class="absolute inset-0 bg-[radial-gradient(ellipse_at_55%_42%,rgb(16_185_129_/_22%),transparent_50%),radial-gradient(ellipse_at_35%_65%,rgb(245_158_11_/_14%),transparent_45%)]"
    ></div>
  {/if}
</div>
