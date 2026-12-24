<script lang="ts">
import { T, useTask, useThrelte } from "@threlte/core";
import { prefersReducedMotion } from "@mulverse/ui";
import * as THREE from "three";
import { onDestroy, onMount, untrack } from "svelte";
import type { LabsTheme } from "#lib/labs-context";
import { createSpaceBackdrop } from "#lib/universe-explorer/engine/space-backdrop";
import {
  buildSacredBranchData,
  buildYggdrasilTreeData,
} from "./yggdrasil-geometry";
import {
  createLoomHaloMaterial,
  createNexusNodeMaterial,
  createTemporalMotesMaterial,
  createTimelineStrandMaterial,
  setMaterialLightMode,
} from "./yggdrasil-shaders";

type Props = {
  theme: LabsTheme;
  pointerX?: number;
  pointerY?: number;
  scrollProgress?: number;
  active?: boolean;
  mode?: "tree" | "branch";
  accentColor?: string;
  primaryColor?: string;
  secondaryColor?: string;
};

let {
  theme,
  pointerX = 0,
  pointerY = 0,
  scrollProgress = 0,
  active = true,
  mode = "tree",
  accentColor,
  primaryColor,
  secondaryColor,
}: Props = $props();

const { camera, scene } = useThrelte();

const initialMode = untrack(() => mode);
const initialAccent = untrack(() => accentColor);
const initialPrimary = untrack(() => primaryColor);
const initialSecondary = untrack(() => secondaryColor);

const treeData =
  initialMode === "branch"
    ? buildSacredBranchData(initialAccent, initialPrimary, initialSecondary)
    : buildYggdrasilTreeData();
const backdrop = createSpaceBackdrop(1400);
backdrop.setTheme(false);
scene.add(backdrop.points);

const trunkMaterial = createTimelineStrandMaterial({
  opacity: 0.96,
  pulseIntensity: 1.35,
});
const canopyMaterial = createTimelineStrandMaterial({
  opacity: 0.88,
  pulseIntensity: 1.15,
});
const tendrilMaterial = createTimelineStrandMaterial({
  opacity: 0.72,
  pulseIntensity: 0.95,
});
const rootsMaterial = createTimelineStrandMaterial({
  opacity: 0.76,
  pulseIntensity: 0.9,
});
const nexusMaterial = createNexusNodeMaterial();
const motesMaterial = createTemporalMotesMaterial();
const haloMaterial =
  initialMode === "branch"
    ? createLoomHaloMaterial(initialPrimary ?? initialAccent, initialAccent)
    : createLoomHaloMaterial();
const haloGeometry = new THREE.PlaneGeometry(18, 22);

const treeGroup = new THREE.Group();
// Offset slightly toward the upper-right/center in tree mode; center in branch mode
treeGroup.position.set(
  initialMode === "branch" ? 0 : 1.6,
  initialMode === "branch" ? 0 : 0.8,
  0,
);

const trunkMesh = new THREE.Mesh(treeData.trunkGeometry, trunkMaterial);
const canopyMesh = new THREE.Mesh(treeData.canopyGeometry, canopyMaterial);
const tendrilMesh = new THREE.Mesh(treeData.tendrilGeometry, tendrilMaterial);
const rootsMesh = new THREE.Mesh(treeData.rootsGeometry, rootsMaterial);
const nexusPoints = new THREE.Points(treeData.nexusGeometry, nexusMaterial);
const motesPoints = new THREE.Points(treeData.motesGeometry, motesMaterial);
const haloMesh = new THREE.Mesh(haloGeometry, haloMaterial);
haloMesh.position.set(0, 1.5, -2.5);

trunkMesh.frustumCulled = false;
canopyMesh.frustumCulled = false;
tendrilMesh.frustumCulled = false;
rootsMesh.frustumCulled = false;
nexusPoints.frustumCulled = false;
motesPoints.frustumCulled = false;

treeGroup.add(
  haloMesh,
  rootsMesh,
  trunkMesh,
  canopyMesh,
  tendrilMesh,
  nexusPoints,
  motesPoints,
);
scene.add(treeGroup);

let elapsedTime = 0;
let smoothPointerX = 0;
let smoothPointerY = 0;
let smoothScroll = 0;
let reducedMotion = false;

const strandMaterials = [
  trunkMaterial,
  canopyMaterial,
  tendrilMaterial,
  rootsMaterial,
];

$effect(() => {
  const isLight = theme === "light";
  backdrop.setTheme(isLight);
  for (const mat of strandMaterials) {
    setMaterialLightMode(mat, isLight);
  }
  setMaterialLightMode(nexusMaterial, isLight);
  setMaterialLightMode(motesMaterial, isLight);
  setMaterialLightMode(haloMaterial, isLight);
});

onMount(() => {
  reducedMotion = prefersReducedMotion();

  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  const onChange = () => {
    reducedMotion = mq.matches;
  };
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
});

useTask((delta) => {
  if (!active) return;

  const dt = Math.min(delta, 0.05);
  if (!reducedMotion) {
    elapsedTime += dt;
  }

  const rmValue = reducedMotion ? 1 : 0;
  for (const mat of strandMaterials) {
    mat.uniforms.uTime.value = elapsedTime;
    mat.uniforms.uReducedMotion.value = rmValue;
  }
  nexusMaterial.uniforms.uTime.value = elapsedTime;
  nexusMaterial.uniforms.uReducedMotion.value = rmValue;
  motesMaterial.uniforms.uTime.value = elapsedTime;
  motesMaterial.uniforms.uReducedMotion.value = rmValue;
  haloMaterial.uniforms.uTime.value = elapsedTime;
  haloMaterial.uniforms.uReducedMotion.value = rmValue;

  backdrop.update(elapsedTime, reducedMotion);

  const lerpFactor = reducedMotion ? 1 : 1 - Math.exp(-dt * 4.5);
  smoothPointerX = THREE.MathUtils.lerp(smoothPointerX, pointerX, lerpFactor);
  smoothPointerY = THREE.MathUtils.lerp(smoothPointerY, pointerY, lerpFactor);
  smoothScroll = THREE.MathUtils.lerp(smoothScroll, scrollProgress, lerpFactor);

  // Majestic slow rotation in tree mode; cinematic breathing sway in branch mode
  if (initialMode === "branch") {
    const sway = reducedMotion ? 0 : Math.sin(elapsedTime * 0.25) * 0.18;
    treeGroup.rotation.y = sway + smoothPointerX * 0.28;
    treeGroup.rotation.x = smoothPointerY * 0.09;
    treeGroup.rotation.z = smoothPointerX * -0.04;
  } else {
    const autoSpin = reducedMotion ? 0 : elapsedTime * 0.042;
    treeGroup.rotation.y = autoSpin + smoothPointerX * 0.16;
    treeGroup.rotation.x = smoothPointerY * 0.07;
  }

  const activeCamera = camera.current;
  if (activeCamera instanceof THREE.PerspectiveCamera) {
    const targetCamX = smoothPointerX * (initialMode === "branch" ? 1.8 : 1.4);
    const targetCamY =
      initialMode === "branch"
        ? 4.2 - smoothPointerY * 1.1 - smoothScroll * 8.4
        : 1.6 - smoothPointerY * 0.9 + smoothScroll * 3.8;
    const targetCamZ =
      initialMode === "branch"
        ? 15.5 - smoothScroll * 2.4
        : 22.5 - smoothScroll * 4.2;

    activeCamera.position.set(targetCamX, targetCamY, targetCamZ);
    backdrop.points.position.copy(activeCamera.position);
    activeCamera.lookAt(0.8, 1.4 + smoothScroll * 2.4, 0);
    haloMesh.quaternion.copy(activeCamera.quaternion);
  }
});

onDestroy(() => {
  scene.remove(backdrop.points);
  scene.remove(treeGroup);
  backdrop.dispose();
  treeData.trunkGeometry.dispose();
  treeData.canopyGeometry.dispose();
  treeData.tendrilGeometry.dispose();
  treeData.rootsGeometry.dispose();
  treeData.nexusGeometry.dispose();
  treeData.motesGeometry.dispose();
  haloGeometry.dispose();
  for (const mat of strandMaterials) {
    mat.dispose();
  }
  nexusMaterial.dispose();
  motesMaterial.dispose();
  haloMaterial.dispose();
});
</script>

<T.PerspectiveCamera makeDefault position={[0, 1.6, 22.5]} fov={42} near={0.1} far={300} />
