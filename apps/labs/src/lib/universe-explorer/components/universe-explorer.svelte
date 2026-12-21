<script lang="ts">
import { prefersReducedMotion } from "@mulverse/ui";
import { getContext, onMount } from "svelte";
import * as THREE from "three";
import { LABS_CONTEXT, type LabsContext } from "#lib/labs-context";
import { NavigationController } from "../engine/navigation-controller";
import { OrbEngine } from "../engine/orb-engine";
import { createSpaceBackdrop } from "../engine/space-backdrop";
import {
  UNIVERSE_EXPLORER_REGISTRY,
  type UniverseExplorerEntry,
  type UniverseInteractionState,
} from "../registry/universe-registry";
import UniverseCard from "./universe-card.svelte";

type Props = {
  onReady?: () => void;
};

let { onReady }: Props = $props();
const labs = getContext<LabsContext>(LABS_CONTEXT);

let canvasEl: HTMLCanvasElement | undefined = $state();
let hoveredId = $state<string | null>(null);
let selectedId = $state<string | null>(null);
let enteringId = $state<string | null>(null);
let portalNotice = $state<string | null>(null);
let isTouchDevice = $state(false);
let rendererBackend = $state<"WebGL2" | "WebGPU-Ready">("WebGL2");

const nav = new NavigationController();

const activeUniverse = $derived.by<UniverseExplorerEntry | null>(() => {
  const id = enteringId ?? selectedId ?? hoveredId;
  if (!id) return null;
  return UNIVERSE_EXPLORER_REGISTRY.find((u) => u.id === id) ?? null;
});

const interactionState = $derived.by<UniverseInteractionState>(() => {
  if (enteringId) return "entering";
  if (selectedId) return "selected";
  if (hoveredId) return "hover";
  return "default";
});

function selectUniverse(entry: UniverseExplorerEntry): void {
  selectedId = entry.id;
  enteringId = null;
  portalNotice = null;
  nav.focusOn(entry.position, entry.radius);
}

function enterUniverse(entry: UniverseExplorerEntry): void {
  selectedId = entry.id;
  enteringId = entry.id;
  nav.enterPortal(entry.position);
  portalNotice =
    labs.locale.current === "ar"
      ? `تم تفعيل بوابة ${entry.nameAr} (${entry.code}) — التجربة الداخلية للكون قيد التجهيز في المرحلة القادمة.`
      : `${entry.name} (${entry.code}) portal engaged — internal universe world will be mounted in the next phase.`;
}

function returnOverview(): void {
  selectedId = null;
  enteringId = null;
  portalNotice = null;
  nav.resetOverview();
}

onMount(() => {
  if (!canvasEl) return;
  const pointerQuery = window.matchMedia("(pointer: coarse)");
  isTouchDevice =
    "ontouchstart" in window || navigator.maxTouchPoints > 0 || pointerQuery.matches;

  if (typeof navigator !== "undefined" && "gpu" in navigator) {
    rendererBackend = "WebGPU-Ready";
  }

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#040407");
  scene.fog = new THREE.FogExp2("#040407", 0.011);

  const camera = new THREE.PerspectiveCamera(
    52,
    window.innerWidth / window.innerHeight,
    0.1,
    300,
  );

  const renderer = new THREE.WebGLRenderer({
    canvas: canvasEl,
    antialias: !isTouchDevice,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isTouchDevice ? 1.25 : 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const backdrop = createSpaceBackdrop(isTouchDevice ? 900 : 1600);
  scene.add(backdrop.points);

  const orbEngine = new OrbEngine(UNIVERSE_EXPLORER_REGISTRY, scene);
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();

  const updatePointerNdc = (clientX: number, clientY: number) => {
    pointerNdc.x = (clientX / window.innerWidth) * 2 - 1;
    pointerNdc.y = -(clientY / window.innerHeight) * 2 + 1;
  };

  const pickUniverse = (): UniverseExplorerEntry | null => {
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(orbEngine.hitMeshes, false);
    const hitId = hits[0]?.object?.userData?.universeId as string | undefined;
    if (!hitId) return null;
    return UNIVERSE_EXPLORER_REGISTRY.find((u) => u.id === hitId) ?? null;
  };

  const onPointerDown = (e: PointerEvent) => {
    updatePointerNdc(e.clientX, e.clientY);
    nav.onPointerDown(e);
  };

  const onPointerMove = (e: PointerEvent) => {
    updatePointerNdc(e.clientX, e.clientY);
    nav.onPointerMove(e);
    const hit = pickUniverse();
    hoveredId = hit?.id ?? null;
    if (canvasEl) {
      canvasEl.style.cursor = hit ? "pointer" : "grab";
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    const wasClick = nav.onPointerUp();
    if (wasClick) {
      updatePointerNdc(e.clientX, e.clientY);
      const hit = pickUniverse();
      if (hit) {
        selectUniverse(hit);
      }
    }
  };

  const onDoubleClick = (e: MouseEvent) => {
    updatePointerNdc(e.clientX, e.clientY);
    const hit = pickUniverse();
    if (hit) {
      enterUniverse(hit);
    }
  };

  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    nav.onWheel(e.deltaY);
  };

  const onTouchStart = (e: TouchEvent) => nav.onTouchStart(e.touches);
  const onTouchMove = (e: TouchEvent) => nav.onTouchMove(e.touches);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      returnOverview();
      return;
    }
    if (e.key === "Enter" && selectedId) {
      const entry = UNIVERSE_EXPLORER_REGISTRY.find((u) => u.id === selectedId);
      if (entry) enterUniverse(entry);
      return;
    }
    nav.onKeyDown(e.code);
  };

  const onKeyUp = (e: KeyboardEvent) => nav.onKeyUp(e.code);

  const onResize = () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  };

  canvasEl.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  canvasEl.addEventListener("dblclick", onDoubleClick);
  canvasEl.addEventListener("wheel", onWheel, { passive: false });
  canvasEl.addEventListener("touchstart", onTouchStart, { passive: true });
  canvasEl.addEventListener("touchmove", onTouchMove, { passive: true });
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("resize", onResize);

  let rafId = 0;
  let lastTime = performance.now();
  onReady?.();

  const animate = (now: number) => {
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    const elapsed = now * 0.001;
    const reduced = prefersReducedMotion();

    nav.update(camera, dt, reduced);
    backdrop.update(elapsed, reduced);
    orbEngine.update(elapsed, dt, camera, hoveredId, selectedId, reduced);
    renderer.render(scene, camera);
  };

  rafId = requestAnimationFrame(animate);

  return () => {
    cancelAnimationFrame(rafId);
    canvasEl?.removeEventListener("pointerdown", onPointerDown);
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerUp);
    canvasEl?.removeEventListener("dblclick", onDoubleClick);
    canvasEl?.removeEventListener("wheel", onWheel);
    canvasEl?.removeEventListener("touchstart", onTouchStart);
    canvasEl?.removeEventListener("touchmove", onTouchMove);
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("resize", onResize);
    orbEngine.dispose();
    backdrop.dispose();
    renderer.dispose();
  };
});
</script>

<div class="fixed inset-0 z-[1] h-full w-full overflow-hidden bg-[#040407]">
  <canvas bind:this={canvasEl} class="block size-full touch-none"></canvas>

  <!-- Minimalist Quick-Jump Universe Index -->
  <div class="pointer-events-auto fixed bottom-16 left-6 z-20 hidden flex-wrap gap-1.5 max-w-[320px] md:flex">
    {#each UNIVERSE_EXPLORER_REGISTRY as entry (entry.id)}
      <button
        type="button"
        onclick={() => selectUniverse(entry)}
        class={`cursor-pointer border px-2 py-1 text-[10px] tracking-[0.1em] uppercase transition-colors ${
          selectedId === entry.id
            ? "border-white bg-white text-black font-semibold"
            : "border-white/15 bg-black/50 text-white/70 backdrop-blur-md hover:border-white/40 hover:text-white"
        }`}
      >
        {entry.code}
      </button>
    {/each}
  </div>

  <!-- Active Universe Card -->
  {#if activeUniverse}
    <UniverseCard
      universe={activeUniverse}
      state={interactionState}
      locale={labs.locale.current}
      onEnter={() => enterUniverse(activeUniverse)}
      onOverview={returnOverview}
    />
  {/if}

  <!-- Portal Engagement Notice -->
  {#if portalNotice}
    <div class="pointer-events-auto fixed top-20 left-1/2 z-30 -translate-x-1/2 border border-white/25 bg-black/80 px-4 py-2 text-xs text-white backdrop-blur-xl">
      <span>{portalNotice}</span>
      <button
        type="button"
        onclick={returnOverview}
        class="ms-3 cursor-pointer underline underline-offset-4 opacity-80 hover:opacity-100"
      >
        {labs.locale.current === "ar" ? "عودة" : "Reset"}
      </button>
    </div>
  {/if}

  <!-- Minimal Control Strip -->
  <div class="pointer-events-none fixed bottom-4 left-1/2 z-10 flex -translate-x-1/2 items-center gap-3 whitespace-nowrap border border-white/12 bg-black/55 px-4 py-2 text-[10px] tracking-[0.08em] text-white/65 backdrop-blur-md">
    {#if isTouchDevice}
      <span><b class="text-white">DRAG</b> Orbit</span>
      <span class="h-3 w-px bg-white/15"></span>
      <span><b class="text-white">PINCH</b> Zoom</span>
      <span class="h-3 w-px bg-white/15"></span>
      <span><b class="text-white">TAP</b> Select</span>
    {:else}
      <span><b class="text-white">DRAG</b> Orbit</span>
      <span class="h-3 w-px bg-white/15"></span>
      <span><b class="text-white">WASD / QE</b> Move</span>
      <span class="h-3 w-px bg-white/15"></span>
      <span><b class="text-white">SCROLL</b> Zoom</span>
      <span class="h-3 w-px bg-white/15"></span>
      <span><b class="text-white">CLICK / DBL-CLICK</b> Select / Enter</span>
      <span class="h-3 w-px bg-white/15"></span>
      <span><b class="text-white">ESC</b> Overview</span>
    {/if}
    <span class="hidden h-3 w-px bg-white/15 sm:inline-block"></span>
    <span class="hidden text-white/45 sm:inline-block">{rendererBackend}</span>
  </div>
</div>
