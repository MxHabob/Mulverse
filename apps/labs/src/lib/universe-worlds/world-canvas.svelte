<script lang="ts">
import { Canvas } from "@threlte/core";
import type { UniverseId } from "@mulverse/universes";
import * as THREE from "three";
import { onMount } from "svelte";
import type { OrbConfig } from "#lib/universe-explorer/registry/universe-registry";
import WorldScene from "./world-scene.svelte";

type Props = {
  identityId: UniverseId;
  orb: OrbConfig;
  pointerX?: number;
  pointerY?: number;
  scrollProgress?: number;
  class?: string;
};

let {
  identityId,
  orb,
  pointerX = 0,
  pointerY = 0,
  scrollProgress = 0,
  class: className = "fixed inset-0 z-0",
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
  class={`pointer-events-none overflow-hidden [&_canvas]:block [&_canvas]:size-full ${className}`}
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
      <WorldScene
        {identityId}
        {orb}
        {pointerX}
        {pointerY}
        {scrollProgress}
        active={isVisible}
      />
    </Canvas>
  {/if}
</div>
