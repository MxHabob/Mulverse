<script lang="ts">
  import { T, useTask, useThrelte } from "@threlte/core";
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
  import { generateChunkPlanesCached, getChunkUpdateThrottleMs, shouldThrottleUpdate } from "./utils";
  import type { ChunkData, MediaItem } from "./types";
  import type { LabsTheme } from "#lib/labs-context";

  type Props = {
    media: MediaItem[];
    theme: LabsTheme;
    isTouchDevice: boolean;
    onTextureProgress?: (progress: number) => void;
  };

  type CameraGridState = {
    cx: number;
    cy: number;
    cz: number;
    camZ: number;
  };

  type PlaneInstance = {
    mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
    material: THREE.MeshBasicMaterial;
    position: THREE.Vector3;
    url: string;
    chunk: ChunkData;
    opacity: number;
    frame: number;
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

  let { media, theme, isTouchDevice, onTextureProgress }: Props = $props();
  const { camera, renderer, scene } = useThrelte();
  const planeGeometry = new THREE.PlaneGeometry(1, 1);
  const textureLoader = new THREE.TextureLoader();
  const textureCache = new Map<string, THREE.Texture>();
  const loadingTextures = new Map<string, Promise<THREE.Texture | undefined>>();
  const chunkPlanes = new Map<string, PlaneInstance[]>();
  const allPlanes = new Set<PlaneInstance>();
  const cameraGrid: CameraGridState = { cx: 0, cy: 0, cz: 0, camZ: INITIAL_CAMERA_Z };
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
    return Math.hypot(first.clientX - second.clientX, first.clientY - second.clientY);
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
        resolve(configured);
      };

      const handleError = (error: unknown) => {
        console.error("Texture load failed:", item.url, error);
        resolve(undefined);
      };

      if (item.url.startsWith("data:image/svg+xml")) {
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, item.width);
        canvas.height = Math.max(1, item.height);
        const texture = configureTexture(new THREE.CanvasTexture(canvas));
        const image = new Image();
        image.onload = () => {
          canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
          texture.needsUpdate = true;
          handleLoad(texture);
        };
        image.onerror = handleError;
        image.src = item.url;
        return;
      }

      textureLoader.load(item.url, handleLoad, undefined, handleError);
    });

    loadingTextures.set(item.url, request);
    return request;
  }

  function attachTexture(url: string, texture: THREE.Texture): void {
    for (const plane of allPlanes) {
      if (plane.url !== url) continue;
      plane.material.map = texture;
      plane.material.needsUpdate = true;
      plane.ready = true;
      plane.opacity = 0;
    }
  }

  async function loadTextures(): Promise<void> {
    const uniqueMedia = [...new Map(media.map((item) => [item.url, item])).values()];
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
      })
    );
  }

  function createChunk(chunk: ChunkData): void {
    const planes = generateChunkPlanesCached(chunk.cx, chunk.cy, chunk.cz);
    const instances: PlaneInstance[] = [];

    for (const plane of planes) {
      const item = media[plane.mediaIndex % media.length];
      if (!item) continue;

      const material = new THREE.MeshBasicMaterial({
        map: textureCache.get(item.url) ?? null,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(planeGeometry, material);
      const aspect = item.width > 0 && item.height > 0 ? item.width / item.height : 1;
      mesh.position.copy(plane.position);
      mesh.scale.set(plane.scale.y * aspect, plane.scale.y, 1);
      mesh.visible = false;
      scene.add(mesh);

      const instance: PlaneInstance = {
        mesh,
        material,
        position: plane.position,
        url: item.url,
        chunk,
        opacity: 0,
        frame: 0,
        ready: textureCache.has(item.url),
      };
      instances.push(instance);
      allPlanes.add(instance);
    }

    chunkPlanes.set(chunk.key, instances);
  }

  function removeChunk(key: string): void {
    const instances = chunkPlanes.get(key);
    if (!instances) return;

    for (const instance of instances) {
      scene.remove(instance.mesh);
      instance.material.dispose();
      allPlanes.delete(instance);
    }
    chunkPlanes.delete(key);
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

  function updatePlaneFades(): void {
    for (const plane of allPlanes) {
      const { material, mesh } = plane;
      if (!plane.ready) continue;

      plane.frame = (plane.frame + 1) & 1;
      if (plane.opacity < INVIS_THRESHOLD && !mesh.visible && plane.frame === 0) continue;

      const chunk = plane.chunk;
      const chunkDistance = Math.max(
        Math.abs(chunk.cx - cameraGrid.cx),
        Math.abs(chunk.cy - cameraGrid.cy),
        Math.abs(chunk.cz - cameraGrid.cz)
      );
      const absoluteDepth = Math.abs(plane.position.z - cameraGrid.camZ);

      if (absoluteDepth > DEPTH_FADE_END + 50) {
        plane.opacity = 0;
        material.opacity = 0;
        material.depthWrite = false;
        mesh.visible = false;
        continue;
      }

      const gridFade =
        chunkDistance <= RENDER_DISTANCE
          ? 1
          : Math.max(
              0,
              1 - (chunkDistance - RENDER_DISTANCE) / Math.max(CHUNK_FADE_MARGIN, 0.0001)
            );
      const depthFade =
        absoluteDepth <= DEPTH_FADE_START
          ? 1
          : Math.max(
              0,
              1 - (absoluteDepth - DEPTH_FADE_START) / Math.max(DEPTH_FADE_END - DEPTH_FADE_START, 0.0001)
            );
      const target = Math.min(gridFade, depthFade * depthFade);

      plane.opacity =
        target < INVIS_THRESHOLD && plane.opacity < INVIS_THRESHOLD
          ? 0
          : lerp(plane.opacity, target, 0.18);
      const fullyOpaque = plane.opacity > 0.99;
      material.opacity = fullyOpaque ? 1 : plane.opacity;
      material.depthWrite = fullyOpaque;
      mesh.visible = plane.opacity > INVIS_THRESHOLD;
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
    state.scrollAccum *= 0.8;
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
      state.basePos.x + state.drift.x,
      state.basePos.y + state.drift.y,
      state.basePos.z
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
    const throttleMs = getChunkUpdateThrottleMs(isZooming, Math.abs(state.velocity.z));
    if (state.pendingChunk && shouldThrottleUpdate(state.lastChunkUpdate, throttleMs, now)) {
      const { cx: updateX, cy: updateY, cz: updateZ } = state.pendingChunk;
      state.pendingChunk = null;
      state.lastChunkUpdate = now;
      updateChunks(updateX, updateY, updateZ);
    }

    activeCamera.updateMatrixWorld();
    void delta;
  }

  function setBackground(): void {
    const color = new THREE.Color(theme === "dark" ? "#000000" : "#ffffff");
    scene.background = color;
    scene.fog = new THREE.Fog(color, DEPTH_FADE_START - 20, DEPTH_FADE_END + 60);
  }

  $effect(() => {
    theme;
    setBackground();
  });

  useTask((delta) => {
    updateCamera(delta);
    updatePlaneFades();
  });

  onMount(() => {
    const activeCamera = camera.current;
    activeCamera.position.set(0, 0, INITIAL_CAMERA_Z);
    state.basePos = { x: 0, y: 0, z: INITIAL_CAMERA_Z };
    updateChunks(0, 0, 0);
    void loadTextures();

    const canvas = renderer.domElement;
    canvas.style.cursor = "grab";
    const setCursor = (cursor: string) => {
      canvas.style.cursor = cursor;
    };
    const onMouseDown = (event: MouseEvent) => {
      state.isDragging = true;
      state.lastMouse = { x: event.clientX, y: event.clientY };
      setCursor("grabbing");
    };
    const onMouseUp = () => {
      state.isDragging = false;
      setCursor("grab");
    };
    const onMouseLeave = () => {
      state.mouse = { x: 0, y: 0 };
      state.isDragging = false;
      setCursor("grab");
    };
    const onMouseMove = (event: MouseEvent) => {
      state.mouse = {
        x: (event.clientX / window.innerWidth) * 2 - 1,
        y: -(event.clientY / window.innerHeight) * 2 + 1,
      };
      if (!state.isDragging) return;
      state.targetVel.x -= (event.clientX - state.lastMouse.x) * 0.025;
      state.targetVel.y += (event.clientY - state.lastMouse.y) * 0.025;
      state.lastMouse = { x: event.clientX, y: event.clientY };
    };
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      state.scrollAccum += event.deltaY * 0.006;
    };
    const onTouchStart = (event: TouchEvent) => {
      event.preventDefault();
      state.lastTouches = Array.from(event.touches);
      state.lastTouchDist = getTouchDistance(state.lastTouches);
      setCursor("grabbing");
    };
    const onTouchMove = (event: TouchEvent) => {
      event.preventDefault();
      const touches = Array.from(event.touches);
      if (touches.length === 1 && state.lastTouches.length >= 1) {
        const touch = touches[0];
        const last = state.lastTouches[0];
        if (touch && last) {
          state.targetVel.x -= (touch.clientX - last.clientX) * 0.02;
          state.targetVel.y += (touch.clientY - last.clientY) * 0.02;
        }
      } else if (touches.length === 2 && state.lastTouchDist > 0) {
        const distance = getTouchDistance(touches);
        state.scrollAccum += (state.lastTouchDist - distance) * 0.006;
        state.lastTouchDist = distance;
      }
      state.lastTouches = touches;
    };
    const onTouchEnd = (event: TouchEvent) => {
      state.lastTouches = Array.from(event.touches);
      state.lastTouchDist = getTouchDistance(state.lastTouches);
      setCursor("grab");
    };
    const onKeyDown = (event: KeyboardEvent) => state.keys.add(event.key.toLowerCase());
    const onKeyUp = (event: KeyboardEvent) => state.keys.delete(event.key.toLowerCase());

    canvas.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mouseup", onMouseUp);
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    canvas.addEventListener("mouseleave", onMouseLeave);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    canvas.addEventListener("touchstart", onTouchStart, { passive: false });
    canvas.addEventListener("touchmove", onTouchMove, { passive: false });
    canvas.addEventListener("touchend", onTouchEnd, { passive: false });

    return () => {
      canvas.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mouseup", onMouseUp);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      canvas.removeEventListener("mouseleave", onMouseLeave);
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("touchstart", onTouchStart);
      canvas.removeEventListener("touchmove", onTouchMove);
      canvas.removeEventListener("touchend", onTouchEnd);
    };
  });

  onDestroy(() => {
    destroyed = true;
    for (const key of chunkPlanes.keys()) removeChunk(key);
    planeGeometry.dispose();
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
