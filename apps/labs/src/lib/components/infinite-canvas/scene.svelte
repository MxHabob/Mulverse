<script lang="ts">
import { T, useTask, useThrelte } from "@threlte/core";
import { prefersReducedMotion } from "@mulverse/ui";
import * as THREE from "three";
import { onDestroy, onMount } from "svelte";
import {
  CHUNK_FADE_MARGIN,
  CHUNK_OFFSETS,
  CHUNK_SIZE,
  DEPTH_FADE_END,
  DEPTH_FADE_START,
  INITIAL_CAMERA_Z,
  INVIS_THRESHOLD,
  KEYBOARD_SPEED,
  MAX_VELOCITY,
  RENDER_DISTANCE,
  VELOCITY_DECAY,
  VELOCITY_LERP,
} from "./constants";
import { clamp, lerp } from "#lib/utils";
import {
  generateChunkPlanesCached,
  getChunkUpdateThrottleMs,
  shouldThrottleUpdate,
} from "./utils";
import type { ChunkData, MediaItem } from "./types";
import type { LabsTheme } from "#lib/labs-context";
import {
  extractPaletteFromImage,
  type ExtractedPalette,
} from "#lib/universe-explorer/engine/color-adapter";
import {
  createPortalFilament,
  type PortalFilament,
} from "#lib/universe-explorer/engine/portal-connections";
import { createSpaceBackdrop } from "#lib/universe-explorer/engine/space-backdrop";
import {
  UNIVERSE_EXPLORER_REGISTRY,
  type UniverseExplorerEntry,
  type UniverseInteractionState,
} from "#lib/universe-explorer/registry/universe-registry";
import { createOrbMaterial } from "#lib/universe-explorer/shaders/orb-shaders";

type Props = {
  media: MediaItem[];
  theme: LabsTheme;
  isTouchDevice: boolean;
  selectedUniverseId?: string | null;
  jumpTargetId?: string | null;
  interactionState?: UniverseInteractionState;
  onTextureProgress?: (progress: number) => void;
  onHoverUniverse?: (
    entry: UniverseExplorerEntry | null,
    accentHex?: string,
  ) => void;
  onSelectUniverse?: (
    entry: UniverseExplorerEntry | null,
    accentHex?: string,
  ) => void;
  onEnterUniverse?: (entry: UniverseExplorerEntry) => void;
  onFirstInteract?: () => void;
};

type CameraGridState = {
  cx: number;
  cy: number;
  cz: number;
  camZ: number;
};

type OrbInstance = {
  instanceKey: string;
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  material: THREE.ShaderMaterial;
  position: THREE.Vector3;
  url: string;
  entry: UniverseExplorerEntry;
  chunk: ChunkData;
  opacity: number;
  hoverTarget: number;
  selectedTarget: number;
  breachTarget: number;
  frame: number;
  speed: number;
  ready: boolean;
};

type ControllerState = {
  velocity: { x: number; y: number; z: number };
  targetVel: { x: number; y: number; z: number };
  basePos: { x: number; y: number; z: number };
  drift: { x: number; y: number };
  mouse: { x: number; y: number };
  lastMouse: { x: number; y: number };
  scrollAccum: number;
  isDragging: boolean;
  lastTouches: Touch[];
  lastTouchDist: number;
  lastChunkKey: string;
  lastChunkUpdate: number;
  pendingChunk: { cx: number; cy: number; cz: number } | null;
  keys: Set<string>;
};

let {
  media,
  theme,
  isTouchDevice,
  selectedUniverseId = null,
  jumpTargetId = null,
  interactionState = "default",
  onTextureProgress,
  onHoverUniverse,
  onSelectUniverse,
  onEnterUniverse,
  onFirstInteract,
}: Props = $props();
const { camera, renderer, scene } = useThrelte();
const orbGeometry = new THREE.PlaneGeometry(2.6, 2.6);
const backdrop = createSpaceBackdrop(900);
scene.add(backdrop.points);
const textureLoader = new THREE.TextureLoader();
const textureCache = new Map<string, THREE.Texture>();
const paletteCache = new Map<string, ExtractedPalette>();
const loadingTextures = new Map<string, Promise<THREE.Texture | undefined>>();
const chunkPlanes = new Map<string, OrbInstance[]>();
const chunkFilaments = new Map<string, PortalFilament[]>();
const allPlanes = new Set<OrbInstance>();
const allFilaments = new Set<PortalFilament>();
const raycaster = new THREE.Raycaster();
const pointerNdc = new THREE.Vector2();
let hoveredInstanceKey: string | null = null;
let focusedPosition: THREE.Vector3 | null = null;
let focusedRadius = 0;
let flightCurve: THREE.QuadraticBezierCurve3 | null = null;
let flightProgress = 1;
let flightTargetRadius = 0;
let dragDistance = 0;
let elapsedTime = 0;
let interacted = false;

function markInteracted(): void {
  if (!interacted) {
    interacted = true;
    onFirstInteract?.();
  }
}

function getAccentHex(plane: OrbInstance): string {
  const pal = paletteCache.get(plane.url);
  return pal
    ? `#${pal.secondary.getHexString()}`
    : plane.entry.orb.palette.secondary;
}
const cameraGrid: CameraGridState = {
  cx: 0,
  cy: 0,
  cz: 0,
  camZ: INITIAL_CAMERA_Z,
};
const state: ControllerState = {
  velocity: { x: 0, y: 0, z: 0 },
  targetVel: { x: 0, y: 0, z: 0 },
  basePos: { x: 0, y: 0, z: INITIAL_CAMERA_Z },
  drift: { x: 0, y: 0 },
  mouse: { x: 0, y: 0 },
  lastMouse: { x: 0, y: 0 },
  scrollAccum: 0,
  isDragging: false,
  lastTouches: [],
  lastTouchDist: 0,
  lastChunkKey: "",
  lastChunkUpdate: 0,
  pendingChunk: null,
  keys: new Set<string>(),
};
let destroyed = false;

const getTouchDistance = (touches: Touch[]): number => {
  if (touches.length < 2) return 0;
  const [first, second] = touches;
  if (!first || !second) return 0;
  return Math.hypot(
    first.clientX - second.clientX,
    first.clientY - second.clientY,
  );
};

function configureTexture(texture: THREE.Texture): THREE.Texture {
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function loadTexture(item: MediaItem): Promise<THREE.Texture | undefined> {
  const cached = textureCache.get(item.url);
  if (cached) return Promise.resolve(cached);

  const loading = loadingTextures.get(item.url);
  if (loading) return loading;

  const request = new Promise<THREE.Texture | undefined>((resolve) => {
    const handleLoad = (texture: THREE.Texture) => {
      const configured = configureTexture(texture);
      textureCache.set(item.url, configured);
      const img = configured.image as
        | HTMLImageElement
        | HTMLCanvasElement
        | undefined;
      const extracted = extractPaletteFromImage(img);
      if (extracted) paletteCache.set(item.url, extracted);
      resolve(configured);
    };

    const handleError = (error: unknown) => {
      console.error("Texture load failed:", item.url, error);
      resolve(undefined);
    };

    if (
      item.url.startsWith("data:image/svg+xml") ||
      item.url.endsWith(".svg")
    ) {
      const size = 512;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const texture = configureTexture(new THREE.CanvasTexture(canvas));

      const drawSvgSource = (srcUrl: string) => {
        const image = new Image();
        image.crossOrigin = "anonymous";
        image.onload = () => {
          const ctx = canvas.getContext("2d");
          if (ctx) {
            const natW = image.naturalWidth || size;
            const natH = image.naturalHeight || size;
            const maxDim = size * 0.56;
            const scale = Math.min(maxDim / natW, maxDim / natH);
            const drawW = natW * scale;
            const drawH = natH * scale;
            const offsetX = (size - drawW) / 2;
            const offsetY = (size - drawH) / 2;
            ctx.clearRect(0, 0, size, size);
            ctx.drawImage(image, offsetX, offsetY, drawW, drawH);
          }
          texture.needsUpdate = true;
          handleLoad(texture);
        };
        image.onerror = handleError;
        image.src = srcUrl;
      };

      if (item.url.startsWith("data:image/svg+xml")) {
        drawSvgSource(item.url);
      } else {
        fetch(item.url)
          .then((res) => {
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return res.text();
          })
          .then((svgText) => {
            const tinted = svgText.replaceAll("currentColor", "#ffffff");
            const encoded = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(tinted)}`;
            drawSvgSource(encoded);
          })
          .catch(() => {
            drawSvgSource(item.url);
          });
      }
      return;
    }

    textureLoader.load(item.url, handleLoad, undefined, handleError);
  });

  loadingTextures.set(item.url, request);
  return request;
}

function attachTexture(url: string, texture: THREE.Texture): void {
  const palette = paletteCache.get(url);
  for (const plane of allPlanes) {
    if (plane.url !== url) continue;
    plane.material.uniforms.uMap.value = texture;
    plane.material.uniforms.uHasMap.value = 1;
    if (palette) {
      plane.material.uniforms.uPrimary.value.copy(palette.primary);
      plane.material.uniforms.uSecondary.value.copy(palette.secondary);
      plane.material.uniforms.uGlow.value.copy(palette.glow);
    }
    plane.ready = true;
    plane.opacity = 0;
  }
}

async function loadTextures(): Promise<void> {
  const uniqueMedia = [
    ...new Map(media.map((item) => [item.url, item])).values(),
  ];
  if (uniqueMedia.length === 0) {
    onTextureProgress?.(100);
    return;
  }

  let completed = 0;
  onTextureProgress?.(0);
  await Promise.all(
    uniqueMedia.map(async (item) => {
      const texture = await loadTexture(item);
      if (destroyed) {
        texture?.dispose();
        return;
      }
      if (texture) attachTexture(item.url, texture);
      completed += 1;
      onTextureProgress?.(Math.round((completed / uniqueMedia.length) * 100));
    }),
  );
}

function createChunk(chunk: ChunkData): void {
  const planes = generateChunkPlanesCached(chunk.cx, chunk.cy, chunk.cz);
  const instances: OrbInstance[] = [];

  for (const plane of planes) {
    const item = media[plane.mediaIndex % media.length];
    const orbEntry =
      (item
        ? UNIVERSE_EXPLORER_REGISTRY.find((u) => u.id === item.id)
        : undefined) ??
      UNIVERSE_EXPLORER_REGISTRY[
        plane.mediaIndex % UNIVERSE_EXPLORER_REGISTRY.length
      ];
    if (!item || !orbEntry) continue;

    const cachedTex = textureCache.get(item.url) ?? null;
    const cachedPalette = paletteCache.get(item.url);
    const material = createOrbMaterial(orbEntry.orb);
    material.uniforms.uOpacity.value = 0;
    material.uniforms.uLightMode.value = theme === "light" ? 1 : 0;
    material.uniforms.uMap.value = cachedTex;
    material.uniforms.uHasMap.value = cachedTex ? 1 : 0;
    if (cachedPalette) {
      material.uniforms.uPrimary.value.copy(cachedPalette.primary);
      material.uniforms.uSecondary.value.copy(cachedPalette.secondary);
      material.uniforms.uGlow.value.copy(cachedPalette.glow);
    }

    const instanceKey = `${chunk.key}:${plane.id}`;
    const mesh = new THREE.Mesh(orbGeometry, material);
    const radiusScale = Math.max(2.4, plane.scale.y * 0.42);
    mesh.position.copy(plane.position);
    mesh.scale.setScalar(radiusScale);
    mesh.visible = false;
    mesh.userData.instanceKey = instanceKey;
    mesh.userData.universeId = orbEntry.id;
    scene.add(mesh);

    const instance: OrbInstance = {
      instanceKey,
      mesh,
      material,
      position: plane.position,
      url: item.url,
      entry: orbEntry,
      chunk,
      opacity: 0,
      hoverTarget: 0,
      selectedTarget: 0,
      breachTarget: 0,
      frame: 0,
      speed: orbEntry.orb.distortion.speed,
      ready: Boolean(cachedTex),
    };
    instances.push(instance);
    allPlanes.add(instance);
  }

  chunkPlanes.set(chunk.key, instances);

  // Connect adjacent portals inside the chunk with subtle dimensional filaments
  const filaments: PortalFilament[] = [];
  for (let i = 0; i < instances.length; i++) {
    const a = instances[i];
    const b = instances[(i + 1) % instances.length];
    if (!a || !b || a === b) continue;
    const filament = createPortalFilament(
      a.position,
      b.position,
      a.material.uniforms.uSecondary.value as THREE.Color,
      b.material.uniforms.uSecondary.value as THREE.Color,
      a.entry.id,
      b.entry.id,
      a.instanceKey,
      b.instanceKey,
    );
    const isLight = theme === "light";
    filament.material.uniforms.uLightMode.value = isLight ? 1 : 0;
    filament.material.blending = isLight
      ? THREE.NormalBlending
      : THREE.AdditiveBlending;
    scene.add(filament.mesh);
    filaments.push(filament);
    allFilaments.add(filament);
  }
  chunkFilaments.set(chunk.key, filaments);
}

function removeChunk(key: string): void {
  const instances = chunkPlanes.get(key);
  if (instances) {
    for (const instance of instances) {
      scene.remove(instance.mesh);
      instance.material.dispose();
      allPlanes.delete(instance);
    }
    chunkPlanes.delete(key);
  }

  const filaments = chunkFilaments.get(key);
  if (filaments) {
    for (const f of filaments) {
      scene.remove(f.mesh);
      f.mesh.geometry.dispose();
      f.material.dispose();
      allFilaments.delete(f);
    }
    chunkFilaments.delete(key);
  }
}

function updateChunks(cx: number, cy: number, cz: number): void {
  const nextChunks = new Map<string, ChunkData>();
  for (const offset of CHUNK_OFFSETS) {
    const chunk = {
      key: `${cx + offset.dx},${cy + offset.dy},${cz + offset.dz}`,
      cx: cx + offset.dx,
      cy: cy + offset.dy,
      cz: cz + offset.dz,
    };
    nextChunks.set(chunk.key, chunk);
  }

  for (const key of chunkPlanes.keys()) {
    if (!nextChunks.has(key)) removeChunk(key);
  }
  for (const chunk of nextChunks.values()) {
    if (!chunkPlanes.has(chunk.key)) createChunk(chunk);
  }
}

function updatePlaneFades(delta: number): void {
  const reduced = prefersReducedMotion();
  if (!reduced) {
    elapsedTime += delta;
  }
  const activeCamera = camera.current;

  for (const plane of allPlanes) {
    const { material, mesh } = plane;
    if (!plane.ready) continue;

    plane.frame = (plane.frame + 1) & 1;
    if (plane.opacity < INVIS_THRESHOLD && !mesh.visible && plane.frame === 0)
      continue;

    const chunk = plane.chunk;
    const chunkDistance = Math.max(
      Math.abs(chunk.cx - cameraGrid.cx),
      Math.abs(chunk.cy - cameraGrid.cy),
      Math.abs(chunk.cz - cameraGrid.cz),
    );
    const absoluteDepth = Math.abs(plane.position.z - cameraGrid.camZ);

    if (absoluteDepth > DEPTH_FADE_END + 50) {
      plane.opacity = 0;
      material.uniforms.uOpacity.value = 0;
      material.depthWrite = false;
      mesh.visible = false;
      continue;
    }

    const gridFade =
      chunkDistance <= RENDER_DISTANCE
        ? 1
        : Math.max(
            0,
            1 -
              (chunkDistance - RENDER_DISTANCE) /
                Math.max(CHUNK_FADE_MARGIN, 0.0001),
          );
    const depthFade =
      absoluteDepth <= DEPTH_FADE_START
        ? 1
        : Math.max(
            0,
            1 -
              (absoluteDepth - DEPTH_FADE_START) /
                Math.max(DEPTH_FADE_END - DEPTH_FADE_START, 0.0001),
          );
    const target = Math.min(gridFade, depthFade * depthFade);

    plane.opacity =
      target < INVIS_THRESHOLD && plane.opacity < INVIS_THRESHOLD
        ? 0
        : lerp(plane.opacity, target, 0.18);
    const fullyOpaque = plane.opacity > 0.99;
    const alpha = fullyOpaque ? 1 : plane.opacity;
    const isHovered = plane.instanceKey === hoveredInstanceKey ? 1 : 0;
    const isSelected = plane.entry.id === selectedUniverseId ? 1 : 0;
    const isBreaching = isSelected && interactionState === "entering" ? 1 : 0;

    plane.hoverTarget = lerp(plane.hoverTarget, isHovered, 0.16);
    plane.selectedTarget = lerp(plane.selectedTarget, isSelected, 0.14);
    plane.breachTarget = lerp(plane.breachTarget, isBreaching, 0.1);

    material.uniforms.uOpacity.value = alpha;
    material.uniforms.uHover.value = plane.hoverTarget;
    material.uniforms.uSelected.value = plane.selectedTarget;
    material.uniforms.uBreach.value = plane.breachTarget;
    material.uniforms.uDetail.value = absoluteDepth < 75 ? 1.0 : 0.0;
    if (!reduced && alpha > INVIS_THRESHOLD) {
      material.uniforms.uTime.value = elapsedTime;
    }
    mesh.quaternion.copy(activeCamera.quaternion);
    material.depthWrite = false;
    mesh.visible = plane.opacity > INVIS_THRESHOLD;
  }

  // Update dimensional connection filaments between portals
  for (const filament of allFilaments) {
    const isLit =
      filament.fromInstanceKey === hoveredInstanceKey ||
      filament.toInstanceKey === hoveredInstanceKey ||
      filament.fromId === selectedUniverseId ||
      filament.toId === selectedUniverseId
        ? 1
        : 0;
    const currentLit = filament.material.uniforms.uHighlight.value as number;
    filament.material.uniforms.uHighlight.value = lerp(currentLit, isLit, 0.12);
    const distZ = Math.abs(filament.midZ - cameraGrid.camZ);
    const fade =
      distZ <= DEPTH_FADE_START
        ? 1
        : Math.max(
            0,
            1 -
              (distZ - DEPTH_FADE_START) /
                Math.max(DEPTH_FADE_END - DEPTH_FADE_START, 0.0001),
          );
    filament.material.uniforms.uOpacity.value = fade;
    filament.mesh.visible = fade > INVIS_THRESHOLD;
    if (!reduced && filament.mesh.visible) {
      filament.material.uniforms.uTime.value = elapsedTime;
    }
  }
}

function updateCamera(delta: number): void {
  const activeCamera = camera.current;
  if (!(activeCamera instanceof THREE.PerspectiveCamera)) return;

  const now = performance.now();
  const forward = state.keys.has("w") || state.keys.has("arrowup");
  const backward = state.keys.has("s") || state.keys.has("arrowdown");
  const left = state.keys.has("a") || state.keys.has("arrowleft");
  const right = state.keys.has("d") || state.keys.has("arrowright");
  const up = state.keys.has("e");
  const down = state.keys.has("q");
  if (forward) state.targetVel.z -= KEYBOARD_SPEED;
  if (backward) state.targetVel.z += KEYBOARD_SPEED;
  if (left) state.targetVel.x -= KEYBOARD_SPEED;
  if (right) state.targetVel.x += KEYBOARD_SPEED;
  if (down) state.targetVel.y -= KEYBOARD_SPEED;
  if (up) state.targetVel.y += KEYBOARD_SPEED;

  if (forward || backward || left || right || up || down) {
    focusedPosition = null;
    flightCurve = null;
    markInteracted();
  }

  // Ride-the-filament curved Bezier flight between connected portals
  if (flightCurve && flightProgress < 1 && !state.isDragging) {
    flightProgress = Math.min(1, flightProgress + delta * 1.15);
    const eased = 1 - Math.pow(1 - flightProgress, 3);
    const pt = flightCurve.getPoint(eased);
    state.basePos.x = pt.x;
    state.basePos.y = pt.y;
    state.basePos.z = pt.z;
    if (flightProgress >= 1) {
      flightCurve = null;
    }
  } else if (focusedPosition && !state.isDragging) {
    const targetZ = focusedPosition.z + Math.max(focusedRadius * 3.4, 14);
    const focusOffsetY = isTouchDevice
      ? -Math.max(focusedRadius * 0.7, 2.2)
      : 0;
    state.basePos.x = lerp(state.basePos.x, focusedPosition.x, 0.08);
    state.basePos.y = lerp(
      state.basePos.y,
      focusedPosition.y + focusOffsetY,
      0.08,
    );
    state.basePos.z = lerp(state.basePos.z, targetZ, 0.08);
  }

  // Dynamic cinematic FOV + subtle breathing
  const targetFov = focusedPosition ? 50 : 60;
  if (Math.abs(activeCamera.fov - targetFov) > 0.05) {
    activeCamera.fov = lerp(activeCamera.fov, targetFov, 0.08);
    activeCamera.updateProjectionMatrix();
  }

  const reduced = prefersReducedMotion();
  const breathX =
    !reduced && !state.isDragging ? Math.sin(elapsedTime * 0.45) * 0.22 : 0;
  const breathY =
    !reduced && !state.isDragging ? Math.cos(elapsedTime * 0.35) * 0.16 : 0;

  const isZooming = Math.abs(state.velocity.z) > 0.05;
  const zoomFactor = clamp(state.basePos.z / 50, 0.3, 2);
  const driftAmount = 8 * zoomFactor;
  const driftLerp = isZooming ? 0.2 : 0.12;

  if (state.isDragging || isTouchDevice) {
    if (!state.isDragging) {
      state.drift.x = lerp(state.drift.x, 0, driftLerp);
      state.drift.y = lerp(state.drift.y, 0, driftLerp);
    }
  } else {
    state.drift.x = lerp(state.drift.x, state.mouse.x * driftAmount, driftLerp);
    state.drift.y = lerp(state.drift.y, state.mouse.y * driftAmount, driftLerp);
  }

  state.targetVel.z += state.scrollAccum;
  state.scrollAccum *= 0.86;
  state.targetVel.x = clamp(state.targetVel.x, -MAX_VELOCITY, MAX_VELOCITY);
  state.targetVel.y = clamp(state.targetVel.y, -MAX_VELOCITY, MAX_VELOCITY);
  state.targetVel.z = clamp(state.targetVel.z, -MAX_VELOCITY, MAX_VELOCITY);
  state.velocity.x = lerp(state.velocity.x, state.targetVel.x, VELOCITY_LERP);
  state.velocity.y = lerp(state.velocity.y, state.targetVel.y, VELOCITY_LERP);
  state.velocity.z = lerp(state.velocity.z, state.targetVel.z, VELOCITY_LERP);
  state.basePos.x += state.velocity.x;
  state.basePos.y += state.velocity.y;
  state.basePos.z += state.velocity.z;
  activeCamera.position.set(
    state.basePos.x + state.drift.x + breathX,
    state.basePos.y + state.drift.y + breathY,
    state.basePos.z,
  );
  state.targetVel.x *= VELOCITY_DECAY;
  state.targetVel.y *= VELOCITY_DECAY;
  state.targetVel.z *= VELOCITY_DECAY;

  const cx = Math.floor(state.basePos.x / CHUNK_SIZE);
  const cy = Math.floor(state.basePos.y / CHUNK_SIZE);
  const cz = Math.floor(state.basePos.z / CHUNK_SIZE);
  cameraGrid.cx = cx;
  cameraGrid.cy = cy;
  cameraGrid.cz = cz;
  cameraGrid.camZ = state.basePos.z;

  const chunkKey = `${cx},${cy},${cz}`;
  if (chunkKey !== state.lastChunkKey) {
    state.pendingChunk = { cx, cy, cz };
    state.lastChunkKey = chunkKey;
  }
  const throttleMs = getChunkUpdateThrottleMs(
    isZooming,
    Math.abs(state.velocity.z),
  );
  if (
    state.pendingChunk &&
    shouldThrottleUpdate(state.lastChunkUpdate, throttleMs, now)
  ) {
    const { cx: updateX, cy: updateY, cz: updateZ } = state.pendingChunk;
    state.pendingChunk = null;
    state.lastChunkUpdate = now;
    updateChunks(updateX, updateY, updateZ);
  }

  activeCamera.updateMatrixWorld();
  void delta;
}

function setBackground(): void {
  const isLight = theme === "light";
  const lightValue = isLight ? 1 : 0;
  const color = new THREE.Color(isLight ? "#ffffff" : "#000000");
  scene.background = color;
  scene.fog = new THREE.Fog(color, DEPTH_FADE_START - 20, DEPTH_FADE_END + 60);

  backdrop.setTheme(isLight);
  for (const plane of allPlanes) {
    plane.material.uniforms.uLightMode.value = lightValue;
  }
  const targetBlending = isLight
    ? THREE.NormalBlending
    : THREE.AdditiveBlending;
  for (const filament of allFilaments) {
    filament.material.uniforms.uLightMode.value = lightValue;
    if (filament.material.blending !== targetBlending) {
      filament.material.blending = targetBlending;
      filament.material.needsUpdate = true;
    }
  }
}

$effect(() => {
  theme;
  setBackground();
});

$effect(() => {
  if (!jumpTargetId) return;
  let nearest: OrbInstance | null = null;
  let bestDist = Infinity;
  const camPos = new THREE.Vector3(
    state.basePos.x,
    state.basePos.y,
    state.basePos.z,
  );
  for (const p of allPlanes) {
    if (p.entry.id !== jumpTargetId) continue;
    const d = p.position.distanceTo(camPos);
    if (d < bestDist) {
      bestDist = d;
      nearest = p;
    }
  }
  if (nearest) {
    const start = camPos.clone();
    const end = new THREE.Vector3(
      nearest.position.x,
      nearest.position.y,
      nearest.position.z + Math.max(nearest.mesh.scale.x * 3.4, 14),
    );
    const mid = start.clone().lerp(end, 0.5);
    mid.y += start.distanceTo(end) * 0.14;
    flightCurve = new THREE.QuadraticBezierCurve3(start, mid, end);
    flightProgress = 0;
    flightTargetRadius = nearest.mesh.scale.x;
    focusedPosition = nearest.position.clone();
    focusedRadius = flightTargetRadius;
    onSelectUniverse?.(nearest.entry, getAccentHex(nearest));
  }
});

useTask((delta) => {
  updateCamera(delta);
  backdrop.points.position.copy(camera.current.position);
  updatePlaneFades(delta);
  backdrop.update(elapsedTime, prefersReducedMotion());
});

onMount(() => {
  const activeCamera = camera.current;
  activeCamera.position.set(0, 0, INITIAL_CAMERA_Z);
  state.basePos = { x: 0, y: 0, z: INITIAL_CAMERA_Z };
  backdrop.points.position.copy(activeCamera.position);
  updateChunks(0, 0, 0);
  void loadTextures();

  const canvas = renderer.domElement;
  canvas.style.cursor = "grab";
  const setCursor = (cursor: string) => {
    canvas.style.cursor = cursor;
  };
  const pickOrb = (clientX: number, clientY: number): OrbInstance | null => {
    pointerNdc.x = (clientX / window.innerWidth) * 2 - 1;
    pointerNdc.y = -(clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, activeCamera);
    const meshes: THREE.Object3D[] = [];
    for (const p of allPlanes) {
      if (p.mesh.visible && p.opacity > 0.2) meshes.push(p.mesh);
    }
    const hits = raycaster.intersectObjects(meshes, false);
    const hitKey = hits[0]?.object?.userData?.instanceKey as string | undefined;
    if (!hitKey) return null;
    for (const p of allPlanes) {
      if (p.instanceKey === hitKey) return p;
    }
    return null;
  };

  const onMouseDown = (event: MouseEvent) => {
    state.isDragging = true;
    dragDistance = 0;
    state.lastMouse = { x: event.clientX, y: event.clientY };
    setCursor("grabbing");
  };
  const onMouseUp = (event: MouseEvent) => {
    const wasClick = state.isDragging && dragDistance < 6;
    state.isDragging = false;
    setCursor("grab");
    if (wasClick) {
      markInteracted();
      const hit = pickOrb(event.clientX, event.clientY);
      if (hit) {
        flightCurve = null;
        focusedPosition = hit.position.clone();
        focusedRadius = hit.mesh.scale.x;
        onSelectUniverse?.(hit.entry, getAccentHex(hit));
      } else if (selectedUniverseId) {
        focusedPosition = null;
        flightCurve = null;
        onSelectUniverse?.(null);
      }
    }
  };
  const onMouseLeave = () => {
    state.mouse = { x: 0, y: 0 };
    state.isDragging = false;
    hoveredInstanceKey = null;
    onHoverUniverse?.(null);
    setCursor("grab");
  };
  const onMouseMove = (event: MouseEvent) => {
    state.mouse = {
      x: (event.clientX / window.innerWidth) * 2 - 1,
      y: -(event.clientY / window.innerHeight) * 2 + 1,
    };
    if (state.isDragging) {
      const dx = event.clientX - state.lastMouse.x;
      const dy = event.clientY - state.lastMouse.y;
      dragDistance += Math.hypot(dx, dy);
      if (dragDistance > 6) {
        focusedPosition = null;
        flightCurve = null;
        markInteracted();
      }
      state.targetVel.x -= dx * 0.025;
      state.targetVel.y += dy * 0.025;
      state.lastMouse = { x: event.clientX, y: event.clientY };
      return;
    }
    const hit = pickOrb(event.clientX, event.clientY);
    hoveredInstanceKey = hit?.instanceKey ?? null;
    onHoverUniverse?.(hit?.entry ?? null, hit ? getAccentHex(hit) : undefined);
    setCursor(hit ? "pointer" : "grab");
  };
  const onWheel = (event: WheelEvent) => {
    event.preventDefault();
    focusedPosition = null;
    flightCurve = null;
    markInteracted();
    const rawDelta = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
    const clampedDelta = clamp(rawDelta, -120, 120);
    state.scrollAccum += clampedDelta * 0.0085;
  };
  let touchDragDistance = 0;
  let touchWasMulti = false;

  const onTouchStart = (event: TouchEvent) => {
    event.preventDefault();
    const touches = Array.from(event.touches);
    state.lastTouches = touches;
    state.lastTouchDist = getTouchDistance(touches);
    if (touches.length === 1) {
      touchDragDistance = 0;
      touchWasMulti = false;
      state.isDragging = true;
      setCursor("grabbing");
    } else {
      touchWasMulti = true;
      state.isDragging = false;
    }
  };
  const onTouchMove = (event: TouchEvent) => {
    event.preventDefault();
    const touches = Array.from(event.touches);
    if (
      touches.length === 1 &&
      state.lastTouches.length >= 1 &&
      !touchWasMulti
    ) {
      const touch = touches[0];
      const last = state.lastTouches[0];
      if (touch && last) {
        const dx = touch.clientX - last.clientX;
        const dy = touch.clientY - last.clientY;
        touchDragDistance += Math.hypot(dx, dy);
        if (touchDragDistance > 10) {
          focusedPosition = null;
          flightCurve = null;
          markInteracted();
          state.targetVel.x -= dx * 0.032;
          state.targetVel.y += dy * 0.032;
        }
      }
    } else if (touches.length === 2 && state.lastTouchDist > 0) {
      touchWasMulti = true;
      state.isDragging = false;
      focusedPosition = null;
      flightCurve = null;
      markInteracted();
      const distance = getTouchDistance(touches);
      state.scrollAccum += (state.lastTouchDist - distance) * 0.014;
      state.lastTouchDist = distance;
    }
    state.lastTouches = touches;
  };
  const onTouchEnd = (event: TouchEvent) => {
    const remainingTouches = Array.from(event.touches);
    state.lastTouches = remainingTouches;
    state.lastTouchDist = getTouchDistance(remainingTouches);
    if (remainingTouches.length === 0) {
      state.isDragging = false;
      setCursor("grab");
    }

    if (
      !touchWasMulti &&
      remainingTouches.length === 0 &&
      touchDragDistance < 12
    ) {
      const touch = event.changedTouches[0];
      if (touch) {
        markInteracted();
        const hit = pickOrb(touch.clientX, touch.clientY);
        if (hit) {
          if (hit.entry.id === selectedUniverseId) {
            onEnterUniverse?.(hit.entry);
          } else {
            flightCurve = null;
            focusedPosition = hit.position.clone();
            focusedRadius = hit.mesh.scale.x;
            onSelectUniverse?.(hit.entry, getAccentHex(hit));
          }
        } else if (selectedUniverseId) {
          focusedPosition = null;
          flightCurve = null;
          onSelectUniverse?.(null);
        }
      }
    }
  };
  const onTouchCancel = () => {
    state.lastTouches = [];
    state.lastTouchDist = 0;
    state.isDragging = false;
    touchWasMulti = false;
    setCursor("grab");
  };
  const onDoubleClick = (event: MouseEvent) => {
    const hit = pickOrb(event.clientX, event.clientY);
    if (hit) {
      onEnterUniverse?.(hit.entry);
    }
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      focusedPosition = null;
      onSelectUniverse?.(null);
      return;
    }
    if (event.key === "Enter" && selectedUniverseId) {
      const selected = Array.from(allPlanes).find(
        (p) => p.entry.id === selectedUniverseId,
      );
      if (selected) {
        onEnterUniverse?.(selected.entry);
        return;
      }
    }
    state.keys.add(event.key.toLowerCase());
  };
  const onKeyUp = (event: KeyboardEvent) =>
    state.keys.delete(event.key.toLowerCase());

  canvas.addEventListener("mousedown", onMouseDown);
  canvas.addEventListener("dblclick", onDoubleClick);
  window.addEventListener("mouseup", onMouseUp);
  window.addEventListener("mousemove", onMouseMove);
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  canvas.addEventListener("mouseleave", onMouseLeave);
  canvas.addEventListener("wheel", onWheel, { passive: false });
  canvas.addEventListener("touchstart", onTouchStart, { passive: false });
  canvas.addEventListener("touchmove", onTouchMove, { passive: false });
  canvas.addEventListener("touchend", onTouchEnd, { passive: false });
  canvas.addEventListener("touchcancel", onTouchCancel, { passive: true });

  return () => {
    canvas.removeEventListener("mousedown", onMouseDown);
    canvas.removeEventListener("dblclick", onDoubleClick);
    window.removeEventListener("mouseup", onMouseUp);
    window.removeEventListener("mousemove", onMouseMove);
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    canvas.removeEventListener("mouseleave", onMouseLeave);
    canvas.removeEventListener("wheel", onWheel);
    canvas.removeEventListener("touchstart", onTouchStart);
    canvas.removeEventListener("touchmove", onTouchMove);
    canvas.removeEventListener("touchend", onTouchEnd);
    canvas.removeEventListener("touchcancel", onTouchCancel);
  };
});

onDestroy(() => {
  destroyed = true;
  for (const key of chunkPlanes.keys()) removeChunk(key);
  orbGeometry.dispose();
  backdrop.dispose();
  for (const texture of textureCache.values()) texture.dispose();
  textureCache.clear();
  loadingTextures.clear();
});
</script>

<T.PerspectiveCamera
  makeDefault
  position={[0, 0, INITIAL_CAMERA_Z]}
  fov={60}
  near={1}
  far={500}
/>
