import {
  ACESFilmicToneMapping,
  type BufferAttribute,
  type BufferGeometry,
  Color,
  Group,
  MathUtils,
  Mesh,
  PerspectiveCamera,
  Points,
  Scene,
  WebGLRenderer,
} from "three";
import { createSpaceBackdrop } from "../yggdrasil/space-backdrop.js";
import { buildYggdrasilTreeData } from "../yggdrasil/yggdrasil-geometry.js";
import {
  createNexusNodeMaterial,
  createTemporalMotesMaterial,
  createTimelineStrandMaterial,
  setMaterialLightMode,
} from "../yggdrasil/yggdrasil-shaders.js";

function shiftGeometryColors(
  geometry: BufferGeometry,
  attributeNames: readonly string[],
  hueOffset: number,
): void {
  const color = new Color();
  for (const name of attributeNames) {
    const attr = geometry.getAttribute(name) as BufferAttribute | undefined;
    if (!attr) continue;
    for (let i = 0; i < attr.count; i++) {
      color.setRGB(attr.getX(i), attr.getY(i), attr.getZ(i));
      color.offsetHSL(hueOffset, 0.04, 0);
      attr.setXYZ(i, color.r, color.g, color.b);
    }
    attr.needsUpdate = true;
  }
}

export function createFloatingMeshScene(
  host: HTMLElement,
  mobile: boolean,
): () => void {
  const renderer = new WebGLRenderer({
    alpha: true,
    antialias: !mobile,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, mobile ? 1 : 1.5),
  );
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.setClearColor(0x000000, 1);
  renderer.domElement.setAttribute("aria-hidden", "true");
  renderer.domElement.style.cssText =
    "position:absolute;inset:0;display:block;width:100%;height:100%;pointer-events:none";
  host.append(renderer.domElement);

  const scene = new Scene();
  const baseCameraZ = mobile ? 14.5 : 12.5;
  const camera = new PerspectiveCamera(42, 1, 0.1, 300);
  camera.position.set(0, 6.4, baseCameraZ);

  const treeData = buildYggdrasilTreeData();
  const hueOffset = Math.random();
  shiftGeometryColors(
    treeData.canopyGeometry,
    ["aColorA", "aColorB"],
    hueOffset,
  );
  shiftGeometryColors(
    treeData.tendrilGeometry,
    ["aColorA", "aColorB"],
    hueOffset,
  );
  shiftGeometryColors(treeData.nexusGeometry, ["color"], hueOffset);
  shiftGeometryColors(treeData.motesGeometry, ["color"], hueOffset);

  const backdrop = createSpaceBackdrop(mobile ? 600 : 1000);
  backdrop.setTheme(false);
  scene.add(backdrop.points);

  const canopyMaterial = createTimelineStrandMaterial({
    opacity: 0.9,
    pulseIntensity: 1.2,
  });
  const tendrilMaterial = createTimelineStrandMaterial({
    opacity: 0.74,
    pulseIntensity: 0.95,
  });
  const nexusMaterial = createNexusNodeMaterial();
  const motesMaterial = createTemporalMotesMaterial();

  const strandMaterials = [canopyMaterial, tendrilMaterial];

  // Keep dark-cosmos shader contrast inside the pitch-black hero-art stage
  for (const mat of strandMaterials) {
    setMaterialLightMode(mat, false);
  }
  setMaterialLightMode(nexusMaterial, false);
  setMaterialLightMode(motesMaterial, false);

  const treeGroup = new Group();
  treeGroup.position.set(mobile ? 0 : 0.4, -0.8, 0);

  const canopyMesh = new Mesh(treeData.canopyGeometry, canopyMaterial);
  const tendrilMesh = new Mesh(treeData.tendrilGeometry, tendrilMaterial);
  const nexusPoints = new Points(treeData.nexusGeometry, nexusMaterial);
  const motesPoints = new Points(treeData.motesGeometry, motesMaterial);

  canopyMesh.frustumCulled = false;
  tendrilMesh.frustumCulled = false;
  nexusPoints.frustumCulled = false;
  motesPoints.frustumCulled = false;

  treeGroup.add(canopyMesh, tendrilMesh, nexusPoints, motesPoints);
  scene.add(treeGroup);

  let targetPointerX = 0;
  let targetPointerY = 0;
  let smoothPointerX = 0;
  let smoothPointerY = 0;
  let scrollProgress = 0;
  let smoothScroll = 0;
  let elapsedTime = 0;
  let frame = 0;
  let lastTime = performance.now();
  let disposed = false;

  const scroller = document.getElementById("main-content");

  const updateScroll = (): void => {
    const scrollTop = scroller ? scroller.scrollTop : window.scrollY;
    const vh = Math.max(1, window.innerHeight);
    scrollProgress = Math.min(1, Math.max(0, scrollTop / vh));
  };

  const onPointerMove = (event: PointerEvent): void => {
    if (event.pointerType === "touch") return;
    targetPointerX = (event.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    targetPointerY =
      (event.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
  };

  const onPointerLeave = (): void => {
    targetPointerX = 0;
    targetPointerY = 0;
  };

  const resize = (): void => {
    if (disposed) return;
    const { width, height } = host.getBoundingClientRect();
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  };

  const render = (now: number): void => {
    if (disposed) return;
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    elapsedTime += dt;

    for (const mat of strandMaterials) {
      mat.uniforms.uTime.value = elapsedTime;
      mat.uniforms.uReducedMotion.value = 0;
    }
    nexusMaterial.uniforms.uTime.value = elapsedTime;
    nexusMaterial.uniforms.uReducedMotion.value = 0;
    motesMaterial.uniforms.uTime.value = elapsedTime;
    motesMaterial.uniforms.uReducedMotion.value = 0;

    backdrop.update(elapsedTime, false);

    const lerpFactor = 1 - Math.exp(-dt * 4.5);
    smoothPointerX = MathUtils.lerp(smoothPointerX, targetPointerX, lerpFactor);
    smoothPointerY = MathUtils.lerp(smoothPointerY, targetPointerY, lerpFactor);
    smoothScroll = MathUtils.lerp(smoothScroll, scrollProgress, lerpFactor);

    const autoSpin = elapsedTime * 0.042;
    treeGroup.rotation.y = autoSpin + smoothPointerX * 0.16;
    treeGroup.rotation.x = smoothPointerY * 0.07;

    const targetCamX = smoothPointerX * 1.1;
    const targetCamY = 6.4 - smoothPointerY * 0.7 + smoothScroll * 2.2;
    const targetCamZ = baseCameraZ - smoothScroll * 2.4;

    camera.position.set(targetCamX, targetCamY, targetCamZ);
    backdrop.points.position.copy(camera.position);
    camera.lookAt(mobile ? 0 : 0.2, 6.6 + smoothScroll * 1.4, 0);

    renderer.render(scene, camera);
    frame = requestAnimationFrame(render);
  };

  let isHostVisible = true;
  const startLoop = (): void => {
    if (!frame && !document.hidden && isHostVisible && !disposed) {
      lastTime = performance.now();
      frame = requestAnimationFrame(render);
    }
  };
  const stopLoop = (): void => {
    if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  };

  const visibilityObserver = new IntersectionObserver(
    (entries) => {
      isHostVisible = entries[0]?.isIntersecting ?? true;
      if (isHostVisible) {
        startLoop();
      } else {
        stopLoop();
      }
    },
    { threshold: 0 },
  );
  visibilityObserver.observe(host);

  const onVisibilityChange = (): void => {
    if (document.hidden) {
      stopLoop();
    } else {
      startLoop();
    }
  };

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  document.documentElement.addEventListener("mouseleave", onPointerLeave, {
    passive: true,
  });
  (scroller ?? window).addEventListener("scroll", updateScroll, {
    passive: true,
  });
  document.addEventListener("visibilitychange", onVisibilityChange);

  resize();
  updateScroll();
  renderer.compile(scene, camera);
  renderer.render(scene, camera);
  startLoop();

  return () => {
    disposed = true;
    stopLoop();
    visibilityObserver.disconnect();
    resizeObserver.disconnect();
    window.removeEventListener("pointermove", onPointerMove);
    document.documentElement.removeEventListener("mouseleave", onPointerLeave);
    (scroller ?? window).removeEventListener("scroll", updateScroll);
    document.removeEventListener("visibilitychange", onVisibilityChange);
    scene.remove(backdrop.points);
    scene.remove(treeGroup);
    backdrop.dispose();
    treeData.trunkGeometry.dispose();
    treeData.canopyGeometry.dispose();
    treeData.tendrilGeometry.dispose();
    treeData.rootsGeometry.dispose();
    treeData.nexusGeometry.dispose();
    treeData.motesGeometry.dispose();
    for (const mat of strandMaterials) {
      mat.dispose();
    }
    nexusMaterial.dispose();
    motesMaterial.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}
