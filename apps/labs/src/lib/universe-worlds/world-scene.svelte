<script lang="ts">
import { T, useTask, useThrelte } from "@threlte/core";
import { prefersReducedMotion } from "@mulverse/ui";
import type { UniverseId } from "@mulverse/universes";
import * as THREE from "three";
import { onDestroy, onMount, untrack } from "svelte";
import type { OrbConfig } from "#lib/universe-explorer/registry/universe-registry";

type Props = {
  identityId: UniverseId;
  orb: OrbConfig;
  pointerX?: number;
  pointerY?: number;
  scrollProgress?: number;
  active?: boolean;
};

let {
  identityId,
  orb,
  pointerX = 0,
  pointerY = 0,
  scrollProgress = 0,
  active = true,
}: Props = $props();

const { camera, scene } = useThrelte();

const worldGroup = new THREE.Group();
const disposables: Array<{ dispose: () => void }> = [];

let elapsedTime = 0;
let smoothPointerX = 0;
let smoothPointerY = 0;
let smoothScroll = 0;
let reducedMotion = false;

let animatedMeshes: Array<{
  obj: THREE.Object3D;
  basePos: THREE.Vector3;
  speed: number;
  phase: number;
  mode: "float" | "spin" | "bounce" | "stepped";
}> = [];
let emberParticles: THREE.Points | null = null;
let emberBaseY: Float32Array | null = null;

function clearWorld(): void {
  while (worldGroup.children.length > 0) {
    const child = worldGroup.children[0];
    if (child) worldGroup.remove(child);
  }
  for (const d of disposables) {
    d.dispose();
  }
  disposables.length = 0;
  animatedMeshes = [];
  emberParticles = null;
  emberBaseY = null;
}

function addInkMesh(
  geo: THREE.BufferGeometry,
  colorHex: string,
  outlineScale = 1.07,
): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshToonMaterial({ color: colorHex });
  const mesh = new THREE.Mesh(geo, mat);
  const outlineMat = new THREE.MeshBasicMaterial({
    color: "#000000",
    side: THREE.BackSide,
  });
  const outline = new THREE.Mesh(geo, outlineMat);
  outline.scale.setScalar(outlineScale);
  g.add(mesh, outline);
  disposables.push(mat, outlineMat);
  return g;
}

function buildWorld(id: UniverseId, orbConfig: OrbConfig): void {
  clearWorld();

  if (id === "chroma-toon") {
    // 100% Cel-Shaded Cartoon 3D World with thick black ink outlines
    const dirLight = new THREE.DirectionalLight("#ffffff", 2.2);
    dirLight.position.set(5, 8, 6);
    const ambLight = new THREE.AmbientLight("#ffffff", 0.9);
    worldGroup.add(dirLight, ambLight);

    const torusGeo = new THREE.TorusKnotGeometry(1.15, 0.36, 72, 16);
    const sphereGeo = new THREE.SphereGeometry(0.65, 24, 24);
    const coneGeo = new THREE.ConeGeometry(0.6, 1.3, 16);
    const boxGeo = new THREE.BoxGeometry(0.9, 0.9, 0.9);
    disposables.push(torusGeo, sphereGeo, coneGeo, boxGeo);

    const shapes: Array<{
      geo: THREE.BufferGeometry;
      color: string;
      pos: [number, number, number];
      speed: number;
      phase: number;
    }> = [
      {
        geo: torusGeo,
        color: "#FF3B9A",
        pos: [2.4, 0.4, -0.5],
        speed: 1.3,
        phase: 0,
      },
      {
        geo: sphereGeo,
        color: "#BEF264",
        pos: [-3.2, 1.6, -1.5],
        speed: 1.7,
        phase: 1.1,
      },
      {
        geo: coneGeo,
        color: "#38BDF8",
        pos: [4.2, -1.6, -2.0],
        speed: 1.5,
        phase: 2.3,
      },
      {
        geo: boxGeo,
        color: "#FACC15",
        pos: [-2.2, -1.9, -1.0],
        speed: 1.4,
        phase: 3.4,
      },
      {
        geo: sphereGeo,
        color: "#FB923C",
        pos: [0.4, 2.5, -2.4],
        speed: 1.9,
        phase: 4.2,
      },
    ];

    for (const s of shapes) {
      const inked = addInkMesh(s.geo, s.color, 1.07);
      inked.position.set(s.pos[0], s.pos[1], s.pos[2]);
      worldGroup.add(inked);
      animatedMeshes.push({
        obj: inked,
        basePos: inked.position.clone(),
        speed: s.speed,
        phase: s.phase,
        mode: "bounce",
      });
    }
    return;
  }

  if (id === "monolith-mono") {
    // 100% 1-Bit Brutalist Wireframe Hypercubes & Architectural Grid
    const cubeGeo = new THREE.BoxGeometry(1.8, 1.8, 1.8);
    const edgesGeo = new THREE.EdgesGeometry(cubeGeo);
    const outerGeo = new THREE.BoxGeometry(3.2, 3.2, 3.2);
    const outerEdges = new THREE.EdgesGeometry(outerGeo);
    const lineMat = new THREE.LineBasicMaterial({ color: "#000000" });
    const faintMat = new THREE.LineBasicMaterial({
      color: "#000000",
      transparent: true,
      opacity: 0.25,
    });
    disposables.push(
      cubeGeo,
      edgesGeo,
      outerGeo,
      outerEdges,
      lineMat,
      faintMat,
    );

    const innerCube = new THREE.LineSegments(edgesGeo, lineMat);
    innerCube.position.set(2.0, 0.4, 0);
    const outerCube = new THREE.LineSegments(outerEdges, faintMat);
    outerCube.position.set(2.0, 0.4, 0);

    const grid = new THREE.GridHelper(28, 28, "#000000", "#000000");
    grid.position.set(0, -3.2, -2);
    const gridMat = grid.material as THREE.Material;
    gridMat.transparent = true;
    gridMat.opacity = 0.14;

    worldGroup.add(innerCube, outerCube, grid);
    animatedMeshes.push(
      {
        obj: innerCube,
        basePos: innerCube.position.clone(),
        speed: 0.6,
        phase: 0,
        mode: "stepped",
      },
      {
        obj: outerCube,
        basePos: outerCube.position.clone(),
        speed: -0.35,
        phase: 1,
        mode: "stepped",
      },
    );
    return;
  }

  if (id === "cryo-void") {
    // 100% Sub-Zero Refractive Ice Crystals & Laser-Frost Shards
    const light1 = new THREE.DirectionalLight("#38BDF8", 2.4);
    light1.position.set(4, 6, 5);
    const light2 = new THREE.PointLight("#EAF7FF", 2.0, 20);
    light2.position.set(-4, -2, 4);
    worldGroup.add(light1, light2);

    const crystalGeo = new THREE.OctahedronGeometry(1.4, 0);
    const shardGeo = new THREE.OctahedronGeometry(0.45, 0);
    const iceMat = new THREE.MeshStandardMaterial({
      color: "#0D2133",
      emissive: "#0B3B59",
      roughness: 0.15,
      metalness: 0.85,
      flatShading: true,
    });
    const wireMat = new THREE.MeshBasicMaterial({
      color: "#38BDF8",
      wireframe: true,
      transparent: true,
      opacity: 0.45,
    });
    disposables.push(crystalGeo, shardGeo, iceMat, wireMat);

    const mainCrystal = new THREE.Group();
    mainCrystal.add(
      new THREE.Mesh(crystalGeo, iceMat),
      new THREE.Mesh(crystalGeo, wireMat),
    );
    mainCrystal.position.set(2.2, 0.4, 0);
    mainCrystal.scale.set(1, 1.45, 1);
    worldGroup.add(mainCrystal);
    animatedMeshes.push({
      obj: mainCrystal,
      basePos: mainCrystal.position.clone(),
      speed: 0.45,
      phase: 0,
      mode: "float",
    });

    for (let i = 0; i < 8; i++) {
      const shard = new THREE.Mesh(shardGeo, wireMat);
      const angle = (i / 8) * Math.PI * 2;
      shard.position.set(
        2.2 + Math.cos(angle) * 3.4,
        (Math.sin(i * 1.7) - 0.2) * 2.2,
        Math.sin(angle) * 2.2 - 1.5,
      );
      worldGroup.add(shard);
      animatedMeshes.push({
        obj: shard,
        basePos: shard.position.clone(),
        speed: 0.7 + i * 0.1,
        phase: i,
        mode: "spin",
      });
    }
    return;
  }

  if (id === "solar-ember") {
    // 100% Volcanic Solar Eclipse & Rising Magma Embers
    const coreGeo = new THREE.SphereGeometry(1.55, 48, 48);
    const coreMat = new THREE.MeshBasicMaterial({ color: "#050202" });
    const ringGeo = new THREE.TorusGeometry(1.75, 0.08, 24, 96);
    const ringMat = new THREE.MeshBasicMaterial({
      color: orbConfig.palette.secondary,
    });
    const haloGeo = new THREE.TorusGeometry(2.2, 0.025, 16, 96);
    const haloMat = new THREE.MeshBasicMaterial({
      color: orbConfig.palette.glow,
      transparent: true,
      opacity: 0.5,
    });
    disposables.push(coreGeo, coreMat, ringGeo, ringMat, haloGeo, haloMat);

    const eclipse = new THREE.Group();
    eclipse.add(
      new THREE.Mesh(coreGeo, coreMat),
      new THREE.Mesh(ringGeo, ringMat),
      new THREE.Mesh(haloGeo, haloMat),
    );
    eclipse.position.set(2.0, 0.4, -0.5);
    worldGroup.add(eclipse);
    animatedMeshes.push({
      obj: eclipse,
      basePos: eclipse.position.clone(),
      speed: 0.35,
      phase: 0,
      mode: "float",
    });

    const count = 260;
    const pos = new Float32Array(count * 3);
    emberBaseY = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 14;
      const y = (Math.random() - 0.5) * 10;
      pos[i * 3 + 1] = y;
      emberBaseY[i] = y;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 6 - 1;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const pMat = new THREE.PointsMaterial({
      color: "#FF4D2D",
      size: 0.07,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
    });
    disposables.push(pGeo, pMat);
    emberParticles = new THREE.Points(pGeo, pMat);
    worldGroup.add(emberParticles);
    return;
  }

  // master: Nordic Dimensional Singularity Rings
  const ring1Geo = new THREE.TorusGeometry(2.1, 0.02, 16, 120);
  const ring2Geo = new THREE.TorusGeometry(1.5, 0.015, 16, 100);
  const ring3Geo = new THREE.TorusGeometry(2.7, 0.012, 16, 120);
  const accentMat = new THREE.MeshBasicMaterial({
    color: orbConfig.palette.secondary,
  });
  const subtleMat = new THREE.MeshBasicMaterial({
    color: orbConfig.palette.primary,
    transparent: true,
    opacity: 0.55,
  });
  disposables.push(ring1Geo, ring2Geo, ring3Geo, accentMat, subtleMat);

  const r1 = new THREE.Mesh(ring1Geo, accentMat);
  const r2 = new THREE.Mesh(ring2Geo, subtleMat);
  const r3 = new THREE.Mesh(ring3Geo, subtleMat);
  r1.position.set(2.0, 0.3, 0);
  r2.position.set(2.0, 0.3, 0);
  r3.position.set(2.0, 0.3, 0);
  r2.rotation.x = Math.PI / 3;
  r3.rotation.y = Math.PI / 4;
  worldGroup.add(r1, r2, r3);
  animatedMeshes.push(
    {
      obj: r1,
      basePos: r1.position.clone(),
      speed: 0.4,
      phase: 0,
      mode: "spin",
    },
    {
      obj: r2,
      basePos: r2.position.clone(),
      speed: -0.6,
      phase: 1.5,
      mode: "spin",
    },
    {
      obj: r3,
      basePos: r3.position.clone(),
      speed: 0.25,
      phase: 2.8,
      mode: "spin",
    },
  );
}

$effect(() => {
  buildWorld(identityId, orb);
});

onMount(() => {
  reducedMotion = prefersReducedMotion();
  buildWorld(
    untrack(() => identityId),
    untrack(() => orb),
  );
  scene.add(worldGroup);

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

  const factor = reducedMotion ? 1 : 1 - Math.exp(-dt * 5);
  smoothPointerX = THREE.MathUtils.lerp(smoothPointerX, pointerX, factor);
  smoothPointerY = THREE.MathUtils.lerp(smoothPointerY, pointerY, factor);
  smoothScroll = THREE.MathUtils.lerp(smoothScroll, scrollProgress, factor);

  for (const item of animatedMeshes) {
    if (item.mode === "bounce") {
      const t = elapsedTime * item.speed + item.phase;
      item.obj.position.y = item.basePos.y + Math.abs(Math.sin(t)) * 0.55;
      const squash = 1 + Math.sin(t * 2) * 0.08;
      item.obj.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
      item.obj.rotation.y = t * 0.6;
      item.obj.rotation.z = Math.sin(t * 0.7) * 0.25;
    } else if (item.mode === "stepped") {
      const steppedT =
        Math.floor(elapsedTime * 4) * 0.25 * item.speed + item.phase;
      item.obj.rotation.x = steppedT;
      item.obj.rotation.y = steppedT * 1.25;
    } else if (item.mode === "float") {
      const t = elapsedTime * item.speed + item.phase;
      item.obj.position.y = item.basePos.y + Math.sin(t) * 0.35;
      item.obj.rotation.y = t * 0.5;
    } else {
      const t = elapsedTime * item.speed + item.phase;
      item.obj.rotation.x = t * 0.7;
      item.obj.rotation.y = t;
    }
  }

  if (emberParticles && emberBaseY && !reducedMotion) {
    const posAttr = emberParticles.geometry.getAttribute(
      "position",
    ) as THREE.BufferAttribute;
    for (let i = 0; i < posAttr.count; i++) {
      const y = ((emberBaseY[i] + elapsedTime * 0.9 + 5) % 10) - 5;
      posAttr.setY(i, y);
    }
    posAttr.needsUpdate = true;
  }

  const activeCamera = camera.current;
  if (activeCamera instanceof THREE.PerspectiveCamera) {
    activeCamera.position.set(
      smoothPointerX * 0.7,
      -smoothPointerY * 0.4 + smoothScroll * 0.9,
      8.5 - smoothScroll * 1.5,
    );
    activeCamera.lookAt(0.4, smoothScroll * 0.3, 0);
  }
});

onDestroy(() => {
  scene.remove(worldGroup);
  clearWorld();
});
</script>

<T.PerspectiveCamera makeDefault position={[0, 0, 8.5]} fov={42} near={0.1} far={120} />
