<script lang="ts">
import { onMount } from "svelte";
import * as THREE from "three";
import { LightProbeGenerator } from "three/examples/jsm/lights/LightProbeGenerator.js";
import { prefersReducedMotion } from "@mulverse/ui";
import { registerRouteAsset } from "#lib/motion/route-assets.js";
import BeamCompositor from "../../graphics/volumetric/BeamCompositor.js";
import { CameraRig } from "../../graphics/volumetric/CameraRig.js";
import {
  Arm,
  BackgroundPlane,
  FloatingObjects,
  LightGradient,
} from "../../graphics/volumetric/objects.js";

let { sceneState }: { sceneState: { progress: number } } = $props();
let host: HTMLDivElement;

onMount(() => {
  if (prefersReducedMotion() || !host) return;

  const mobileLayout = window.matchMedia("(max-width: 811px)").matches;
  const pixelRatio = Math.min(
    window.devicePixelRatio || 1,
    mobileLayout ? 1 : 1.5,
  );
  const targetFrameInterval = mobileLayout ? 1000 / 30 : 0;

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: false,
      powerPreference: "high-performance",
    });
  } catch (error) {
    console.error("[AboutHeroScene] WebGL unavailable:", error);
    return;
  }

  let width = Math.max(1, host.clientWidth || window.innerWidth);
  let height = Math.max(1, host.clientHeight || window.innerHeight);
  let aspectRatio = width / height;

  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x010204);

  const camera = new THREE.PerspectiveCamera(45, aspectRatio, 0.1, 100);
  camera.position.set(0, 0, 8);

  const responsiveDistanceScale = () =>
    THREE.MathUtils.clamp(1.7 / aspectRatio, 1, 1.5);

  const rig = new CameraRig(camera, {
    target: new THREE.Vector3(-0.5, 0, -1),
    xLimit: [-1.5, 1.5],
    yLimit: [-1, 1],
    zLimit: [8, 6],
    smoothTime: 0.4,
  });
  rig.distanceScale = responsiveDistanceScale();

  // Spotlight matching three-volumetric-light
  const spotLight = new THREE.SpotLight(0xfff2dd, 600);
  spotLight.position.set(-10, -3.5, -1);
  spotLight.target.position.set(9, 2.5, -1);
  spotLight.angle = 0.225;
  spotLight.penumbra = 0.35;
  spotLight.decay = 2.6;
  spotLight.distance = 40;
  spotLight.castShadow = true;
  const shadowSize = mobileLayout ? 512 : 768;
  spotLight.shadow.mapSize.set(shadowSize, shadowSize);
  spotLight.shadow.camera.near = 1;
  spotLight.shadow.camera.far = 40;
  spotLight.shadow.bias = -0.002;
  scene.add(spotLight);
  scene.add(spotLight.target);

  const backgroundPlane = new BackgroundPlane();
  backgroundPlane.update(camera);
  scene.add(backgroundPlane.mesh);

  const floatingObjects = new FloatingObjects();
  floatingObjects.setBasePosition(-0.28, 0.32, -0.35);
  floatingObjects.setCellScale(rig.distanceScale);
  scene.add(floatingObjects);

  const bounds = new THREE.Box3(
    new THREE.Vector3(-8, -6, -4.5),
    new THREE.Vector3(8, 6, 2),
  );
  const compositor = new BeamCompositor(spotLight, bounds, {
    width,
    height,
    pixelRatio,
  });
  compositor.addOccluder(backgroundPlane.mesh);
  scene.add(compositor.particlesFine.points);
  scene.add(compositor.particlesMedium.points);

  const lightGradient = new LightGradient(
    spotLight,
    compositor.beam.material.uniforms,
    { blueSpread: 3 },
  );

  const lightProbe = new THREE.LightProbe();
  scene.add(lightProbe);
  const probeRenderTarget = new THREE.WebGLCubeRenderTarget(64);
  const probeCamera = new THREE.CubeCamera(0.1, 50, probeRenderTarget);

  let armModel: Arm | null = null;
  let disposed = false;

  const updateLightProbe = async () => {
    if (disposed || !armModel) return;
    compositor.captureProbe(renderer, scene, probeCamera, [armModel]);
    try {
      const probe = await LightProbeGenerator.fromCubeRenderTarget(
        renderer,
        probeRenderTarget,
      );
      if (disposed) return;
      lightProbe.sh.copy(probe.sh);
      lightProbe.intensity = 3;
    } catch {
      // Ignore probe failure on restricted contexts
    }
  };

  void registerRouteAsset(
    Arm.load("/volumetric/arm_bones.glb").then((arm) => {
      if (disposed) return;
      armModel = arm;
      armModel.position.set(2, -1.75, 1.5);
      armModel.rotation.x = 1.5;
      armModel.rotation.y = 3.14;
      armModel.rotation.z = -2.6;
      armModel.scale.setScalar(3.5);
      scene.add(armModel);
      compositor.addOccluder(armModel);
      probeCamera.position.copy(armModel.position);

      compositor.update(0);
      compositor.render(renderer, scene, camera);
      compositor.update(0);
      void updateLightProbe();
    }),
  );

  let visible = false;
  let frame = 0;
  let lastNow = 0;
  let elapsed = 0;

  const renderLoop = (now: number): void => {
    frame = 0;
    if (disposed || !visible || document.hidden) return;
    if (targetFrameInterval && now - lastNow < targetFrameInterval) {
      frame = window.requestAnimationFrame(renderLoop);
      return;
    }

    const dt = lastNow ? Math.min(0.05, (now - lastNow) / 1000) : 0.016;
    lastNow = now;
    elapsed += dt;

    // Retract ONLY the hand downward toward the camera after detailPanel exits; keep the floating emblem visible
    const teamFade = THREE.MathUtils.smoothstep(
      sceneState.progress,
      0.52,
      0.62,
    );
    const retractEase = teamFade * teamFade * (3 - 2 * teamFade);

    if (armModel) {
      armModel.visible = retractEase < 0.98;
      armModel.position.set(
        2 + retractEase * 0.8,
        -1.75 - retractEase * 4.5,
        1.5 + retractEase * 4.2,
      );
    }

    compositor.beam.material.uniforms.uIntensity.value =
      0.7 - retractEase * 0.22;

    rig.update(dt);
    if (armModel?.visible) armModel.update(elapsed);
    floatingObjects.update(elapsed);
    backgroundPlane.update(camera);
    compositor.update(elapsed);
    compositor.render(renderer, scene, camera);

    frame = window.requestAnimationFrame(renderLoop);
  };

  const start = () => {
    if (!frame && visible && !disposed && !document.hidden) {
      lastNow = 0;
      frame = window.requestAnimationFrame(renderLoop);
    }
  };

  const stop = () => {
    if (frame) {
      window.cancelAnimationFrame(frame);
      frame = 0;
    }
  };

  const handleResize = () => {
    const nextWidth = Math.max(1, host.clientWidth || window.innerWidth);
    const nextHeight = Math.max(1, host.clientHeight || window.innerHeight);
    if (nextWidth === width && nextHeight === height) return;
    width = nextWidth;
    height = nextHeight;
    aspectRatio = width / height;
    camera.aspect = aspectRatio;
    camera.updateProjectionMatrix();
    rig.distanceScale = responsiveDistanceScale();
    floatingObjects.setCellScale(rig.distanceScale);
    renderer.setSize(width, height, false);
    compositor.setSize(width, height, pixelRatio);
  };

  const handleVisibility = () => {
    if (document.hidden) stop();
    else start();
  };

  const observer = new IntersectionObserver(
    ([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      if (visible) start();
      else stop();
    },
    { threshold: 0.05 },
  );

  observer.observe(host);
  window.addEventListener("resize", handleResize, { passive: true });
  document.addEventListener("visibilitychange", handleVisibility);

  return () => {
    disposed = true;
    stop();
    observer.disconnect();
    window.removeEventListener("resize", handleResize);
    document.removeEventListener("visibilitychange", handleVisibility);
    rig.dispose();
    backgroundPlane.dispose();
    floatingObjects.dispose();
    lightGradient.dispose();
    compositor.dispose();
    probeRenderTarget.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
});
</script>

<div class="about-hero-scene" bind:this={host} aria-hidden="true"></div>

<style>
	.about-hero-scene {
		position: absolute;
		inset: 0;
		overflow: hidden;
		pointer-events: none;
	}

	.about-hero-scene :global(canvas) {
		display: block;
		width: 100%;
		height: 100%;
	}
</style>
