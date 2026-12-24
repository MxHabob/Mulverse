import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";

const GRID_SIZE = 2;
const GRID_COUNT = 4;
const BRICKS_NAME_REGEX = /^parts_[012]/;
const SHADOW_DURATION_MS = 2000;
const SHADOW_OPACITY = 0.22;

const RADIAL_BLUR_SHADER = {
  uniforms: {
    tDiffuse: { value: null },
    uBlur: { value: 0.01 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uBlur;
    varying vec2 vUv;

    void main() {
      vec2 dir = vUv - vec2(0.5);
      float dist = length(dir);
      vec2 stepUv = dir * uBlur * dist * 0.85;

      vec4 sum = vec4(0.0);
      sum += texture2D(tDiffuse, clamp(vUv - stepUv * 2.0, 0.001, 0.999)) * 0.12;
      sum += texture2D(tDiffuse, clamp(vUv - stepUv, 0.001, 0.999)) * 0.22;
      sum += texture2D(tDiffuse, vUv) * 0.32;
      sum += texture2D(tDiffuse, clamp(vUv + stepUv, 0.001, 0.999)) * 0.22;
      sum += texture2D(tDiffuse, clamp(vUv + stepUv * 2.0, 0.001, 0.999)) * 0.12;

      gl_FragColor = sum;
    }
  `,
};

const MAIN_LIGHT_POSITIONS = [
  {
    coord: new THREE.Vector3(-1, 1, 10),
    target: new THREE.Vector3(-0.2, 0, 3),
  },
  { coord: new THREE.Vector3(1, 1, 10), target: new THREE.Vector3(0.2, 0, 3) },
  { coord: new THREE.Vector3(1, -1, 10), target: new THREE.Vector3(0.2, 0, 3) },
  {
    coord: new THREE.Vector3(-1, -1, 10),
    target: new THREE.Vector3(-0.2, 0, 3),
  },
];

const COLOR_LIGHT_POSITIONS = [
  {
    coord: new THREE.Vector3(-1, 0.9, 8),
    target: new THREE.Vector3(-0.2, 0, 2),
  },
  { coord: new THREE.Vector3(1, 0.9, 8), target: new THREE.Vector3(0.2, 0, 2) },
  {
    coord: new THREE.Vector3(1, -0.9, 8),
    target: new THREE.Vector3(0.2, 0, 2),
  },
  {
    coord: new THREE.Vector3(-1, -0.9, 8),
    target: new THREE.Vector3(-0.2, 0, 2),
  },
];

const COLOR_STOPS = [
  new THREE.Color(0xff2d2d),
  new THREE.Color(0x00c853),
  new THREE.Color(0x1e40ff),
];

const IDLE_COLOR = new THREE.Color(0xffffff);
const PEAK_COLOR = new THREE.Color(0xa245c1);
const GRID_START_EMISSIVE = new THREE.Color(0x070707);

function easeInOutSine(t: number): number {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

function clampScope(value: number, min: number, max: number): number {
  if (max <= min) return 0;
  return Math.min(1, Math.max(0, (value - min) / (max - min)));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function loopVal(val: number, min: number, max: number): number {
  const span = max - min;
  return ((((val - min) % span) + span) % span) + min;
}

function applySpiralTwist(
  material: THREE.MeshStandardMaterial,
  spiralUniform: { value: number },
): void {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSpiral = spiralUniform;
    shader.vertexShader = `uniform float uSpiral;\n${shader.vertexShader}`;
    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      `
      #include <begin_vertex>
      vec4 spiralWorld = modelMatrix * vec4(transformed, 1.0);
      float spiralStr = pow(uSpiral * 0.5, 2.0);
      float spiralAngle = spiralWorld.z * spiralStr;
      float cs = cos(spiralAngle);
      float sn = sin(spiralAngle);
      transformed.xy = mat2(cs, -sn, sn, cs) * transformed.xy;
      `,
    );
  };
}

function bakeSkinnedGeometry(
  mesh: THREE.Mesh | THREE.SkinnedMesh,
): THREE.BufferGeometry {
  const geometry = mesh.geometry.clone();
  const position = geometry.getAttribute("position");

  if (!(position instanceof THREE.BufferAttribute)) {
    return geometry;
  }

  if (mesh instanceof THREE.SkinnedMesh) {
    const skinnedVertex = new THREE.Vector3();
    for (let index = 0; index < position.count; index += 1) {
      skinnedVertex.fromBufferAttribute(position, index);
      mesh.applyBoneTransform(index, skinnedVertex);
      position.setXYZ(index, skinnedVertex.x, skinnedVertex.y, skinnedVertex.z);
    }
  }

  position.needsUpdate = true;
  return geometry;
}

export type PortalSceneController = {
  setProgress: (progress: number) => void;
  resize: (width: number, height: number) => void;
  destroy: () => void;
};

type BrickItem = {
  mesh: THREE.Mesh;
  cycleDuration: number;
  baseScale: THREE.Vector3;
  basePosition: THREE.Vector3;
  xRange: number;
  yRange: number;
  scaleRange: number;
};

type ShadowTrail = {
  group: THREE.Group;
  points: THREE.Points;
  material: THREE.PointsMaterial;
  geometry: THREE.BufferGeometry;
  ageMs: number;
};

export function createPortalScene(
  canvas: HTMLCanvasElement,
  host: HTMLElement,
): PortalSceneController {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: false,
    antialias: false,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
  renderer.setClearColor(0x0a0808, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a0808);
  scene.fog = new THREE.FogExp2(0x0a0808, 0.05);

  const cameraGroup = new THREE.Group();
  scene.add(cameraGroup);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 250);
  camera.position.set(0, 0, 5);
  cameraGroup.add(camera);

  // Post-processing pipeline (Bloom + Radial Motion Blur)
  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.75,
    0.15,
    0.15,
  );
  composer.addPass(bloomPass);

  const blurPass = new ShaderPass(RADIAL_BLUR_SHADER);
  composer.addPass(blurPass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  const spiralUniform = { value: 0 };
  let speedValue = 1.5;

  // Environment HDR
  const pmrem = new THREE.PMREMGenerator(renderer);
  let envTexture: THREE.Texture | null = null;
  let assetsLoaded = false;

  // Main lights (white -> violet peak on spiral)
  const mainLights = MAIN_LIGHT_POSITIONS.map(({ coord, target }) => {
    const light = new THREE.DirectionalLight(0xffffff, 0.9);
    light.position.copy(coord);
    light.target.position.copy(target);
    scene.add(light);
    scene.add(light.target);
    return light;
  });

  // Color lights (RGB cycle fading out on spiral)
  const colorLights = COLOR_LIGHT_POSITIONS.map(({ coord, target }) => {
    const light = new THREE.DirectionalLight(0xff2d2d, 50);
    light.position.copy(coord);
    light.target.position.copy(target);
    scene.add(light);
    scene.add(light.target);
    return light;
  });

  // Grid materials & state
  const gridMaterial = new THREE.MeshStandardMaterial({
    color: 0x0a0808,
    emissive: 0x070707,
    metalness: 1,
    roughness: 0.1,
  });
  applySpiralTwist(gridMaterial, spiralUniform);

  const bricksMaterial = new THREE.MeshStandardMaterial({
    color: 0x050505,
    metalness: 1,
    roughness: 0.2,
  });
  applySpiralTwist(bricksMaterial, spiralUniform);

  const gridOuter = new THREE.Group();
  gridOuter.scale.setScalar(5);
  scene.add(gridOuter);

  const gridOffset = new THREE.Group();
  gridOffset.position.set(0, 0, GRID_SIZE * (-GRID_COUNT + 1));
  gridOuter.add(gridOffset);

  const translateableGrid = new THREE.Group();
  gridOffset.add(translateableGrid);

  const bricks: BrickItem[] = [];

  // Astronaut state
  const astronautOuter = new THREE.Group();
  astronautOuter.scale.setScalar(0.25);
  astronautOuter.rotation.set(Math.PI * 0.3, Math.PI, 0);
  astronautOuter.position.set(0, -0.2, 0);
  scene.add(astronautOuter);

  let astronautModel: THREE.Object3D | null = null;
  let sourceMesh: THREE.Mesh | THREE.SkinnedMesh | null = null;
  let mixer: THREE.AnimationMixer | null = null;
  const bounceDir = { x: 0.1, y: 0.5 };
  const bouncePos = { x: 0, y: 0 };
  const bounceRot = { z: 0, x: 0 };

  const shadows: ShadowTrail[] = [];
  let lastShadowSpawnMs = 0;

  let destroyed = false;
  let isVisible = false;
  let rafId = 0;
  let scrollProgress = 0;
  let gridCoord = 0;
  let bricksCoord = 0;
  const clock = new THREE.Clock();
  const mixedColor = new THREE.Color(0xff2d2d);
  const workingColor = new THREE.Color();
  const tmpPos = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();
  const tmpScale = new THREE.Vector3();

  const spawnShadow = () => {
    if (!sourceMesh || shadows.length > 14) return;
    const now = performance.now();
    if (now - lastShadowSpawnMs < 110) return;
    lastShadowSpawnMs = now;

    sourceMesh.updateWorldMatrix(true, false);
    sourceMesh.getWorldPosition(tmpPos);
    sourceMesh.getWorldQuaternion(tmpQuat);
    sourceMesh.getWorldScale(tmpScale);

    const bakedGeo = bakeSkinnedGeometry(sourceMesh);
    const mat = new THREE.PointsMaterial({
      color: mixedColor.clone(),
      size: 0.03,
      opacity: SHADOW_OPACITY,
      transparent: true,
      depthWrite: false,
    });

    const pts = new THREE.Points(bakedGeo, mat);
    pts.position.copy(tmpPos);
    pts.quaternion.copy(tmpQuat);
    pts.scale.copy(tmpScale);

    const group = new THREE.Group();
    group.add(pts);
    scene.add(group);

    shadows.push({
      group,
      points: pts,
      material: mat,
      geometry: bakedGeo,
      ageMs: 0,
    });
  };

  const loadAssets = () => {
    if (assetsLoaded || destroyed) return;
    assetsLoaded = true;

    new RGBELoader().load("/portal/env/warehouse.hdr", (hdr) => {
      if (destroyed) {
        hdr.dispose();
        return;
      }
      envTexture = pmrem.fromEquirectangular(hdr).texture;
      scene.environment = envTexture;
      scene.environmentIntensity = 0.2;
      hdr.dispose();
      pmrem.dispose();
    });

    const gltfLoader = new GLTFLoader();

    gltfLoader.load("/portal/grid/grid.glb", (gltf) => {
      if (destroyed) return;
      for (let i = 0; i < GRID_COUNT; i += 1) {
        const tile = SkeletonUtils.clone(gltf.scene);
        tile.position.set(0, 0, i * GRID_SIZE);
        tile.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.castShadow = false;
            child.receiveShadow = false;
            const isBrick = BRICKS_NAME_REGEX.test(child.name);
            child.material = isBrick ? bricksMaterial : gridMaterial;

            if (isBrick) {
              bricks.push({
                mesh: child,
                cycleDuration: 1.5 + Math.random() * 1.5,
                baseScale: child.scale.clone(),
                basePosition: child.position.clone(),
                scaleRange: 0.75 + Math.random() * 1.25,
                xRange: child.name.startsWith("parts_1")
                  ? Math.random() * 0.04
                  : 0,
                yRange: !child.name.startsWith("parts_1")
                  ? Math.random() * 0.04
                  : 0,
              });
            }
          }
        });
        translateableGrid.add(tile);
      }
    });

    gltfLoader.load("/portal/astronaut/astronaut.glb", (gltf) => {
      if (destroyed) return;
      astronautModel = gltf.scene;
      astronautModel.traverse((item) => {
        if (item instanceof THREE.Mesh || item instanceof THREE.SkinnedMesh) {
          item.castShadow = false;
          item.receiveShadow = false;
          if (!sourceMesh) {
            sourceMesh = item;
          }
        }
      });
      astronautOuter.add(astronautModel);

      if (gltf.animations.length > 0) {
        mixer = new THREE.AnimationMixer(astronautModel);
        for (const clip of gltf.animations) {
          mixer.clipAction(clip).reset().play();
        }
      }
    });
  };

  const renderLoop = () => {
    rafId = 0;
    if (destroyed || !isVisible) return;

    const delta = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    // ScrollController progression
    const orbitProgress = easeInOutSine(clampScope(scrollProgress, 0.0, 0.5));
    cameraGroup.rotation.y = orbitProgress * Math.PI * 2;
    speedValue = lerp(1.5, 5.0, clampScope(scrollProgress, 0, 1));
    spiralUniform.value = lerp(0, 1, clampScope(scrollProgress, 0.6, 1.0));
    blurPass.uniforms.uBlur.value = lerp(
      0.01,
      0.1,
      clampScope(scrollProgress, 0, 1),
    );

    // MainLight & Grid emissive update
    const mainIntensity = lerp(0.9, 500, spiralUniform.value);
    const colorEase = clampScope(spiralUniform.value, 0, 0.2);
    workingColor.copy(IDLE_COLOR).lerp(PEAK_COLOR, colorEase);
    for (const light of mainLights) {
      light.intensity = mainIntensity;
      light.color.copy(workingColor);
    }
    gridMaterial.emissive.copy(GRID_START_EMISSIVE).lerp(PEAK_COLOR, colorEase);

    // ColorLight cycling
    const colorTime = elapsed / 2.5;
    const cIdx = Math.floor(colorTime) % COLOR_STOPS.length;
    const nextIdx = (cIdx + 1) % COLOR_STOPS.length;
    mixedColor.lerpColors(
      COLOR_STOPS[cIdx],
      COLOR_STOPS[nextIdx],
      colorTime - Math.floor(colorTime),
    );
    const colorIntensity = lerp(50, 0, spiralUniform.value);
    for (const light of colorLights) {
      light.color.copy(mixedColor);
      light.intensity = colorIntensity;
    }

    // Loop grid tiles
    const dampStep = delta * speedValue;
    gridCoord += dampStep;
    const tiles = translateableGrid.children;
    for (let i = 0; i < tiles.length; i += 1) {
      tiles[i].position.z = loopVal(
        i * GRID_SIZE + gridCoord,
        0,
        GRID_SIZE * GRID_COUNT,
      );
    }

    // Animate bricks
    bricksCoord += dampStep * 0.5;
    for (const brick of bricks) {
      const cycleTime =
        (bricksCoord % brick.cycleDuration) / brick.cycleDuration;
      const phase = Math.sin(cycleTime * Math.PI * 2) * 0.5 + 0.5;
      const scaleFactor = 1 - phase * brick.scaleRange;
      brick.mesh.scale.set(
        brick.baseScale.x * scaleFactor,
        brick.baseScale.y * scaleFactor,
        brick.baseScale.z * scaleFactor,
      );
      brick.mesh.position.set(
        brick.basePosition.x + (phase - 0.5) * brick.xRange * 2,
        brick.basePosition.y + (phase - 0.5) * brick.yRange * 2,
        brick.basePosition.z,
      );
    }

    // Astronaut animation, bounce & shadow trail spawning
    mixer?.update(delta);
    if (astronautModel) {
      const strength = 1 - spiralUniform.value;
      bouncePos.x += bounceDir.x * delta;
      bouncePos.y += bounceDir.y * delta;
      astronautModel.position.x = bouncePos.x * strength;
      astronautModel.position.y = bouncePos.y * strength;

      bounceRot.z += bounceDir.y * delta * 1.5;
      bounceRot.x += bounceDir.x * delta * 1.5;
      astronautModel.rotation.z = bounceRot.z * strength;
      astronautModel.rotation.x = bounceRot.x * strength;

      let isHit = false;
      if (bouncePos.x < -1 || bouncePos.x > 1) {
        bounceDir.x *= -1;
        isHit = true;
      }
      if (bouncePos.y < -1 || bouncePos.y > 1) {
        bounceDir.y *= -1;
        isHit = true;
      }
      if (spiralUniform.value > 0.1 && spiralUniform.value <= 0.9) {
        isHit = true;
      }
      if (isHit) {
        spawnShadow();
      }
    }

    // Update AstronautShadow trails
    for (let i = shadows.length - 1; i >= 0; i -= 1) {
      const s = shadows[i];
      s.ageMs += delta * 1000;
      const progress = s.ageMs / SHADOW_DURATION_MS;
      if (progress >= 1) {
        scene.remove(s.group);
        s.geometry.dispose();
        s.material.dispose();
        shadows.splice(i, 1);
        continue;
      }
      s.material.opacity = (1 - progress) * SHADOW_OPACITY;
      s.material.color.copy(mixedColor);
      s.group.position.z += delta * speedValue * 2;
    }

    composer.render();
    rafId = window.requestAnimationFrame(renderLoop);
  };

  const startLoop = () => {
    if (rafId || destroyed || !isVisible) return;
    clock.start();
    rafId = window.requestAnimationFrame(renderLoop);
  };

  const resize = (width: number, height: number) => {
    const safeW = Math.max(1, width);
    const safeH = Math.max(1, height);
    renderer.setSize(safeW, safeH, false);
    composer.setSize(safeW, safeH);
    bloomPass.resolution.set(safeW, safeH);
    camera.aspect = safeW / safeH;
    camera.updateProjectionMatrix();
  };

  const observer = new IntersectionObserver(
    ([entry]) => {
      isVisible = Boolean(entry?.isIntersecting);
      if (isVisible) {
        loadAssets();
        startLoop();
      } else if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    },
    { rootMargin: "450px 0px" },
  );
  observer.observe(host);

  return {
    setProgress: (progress: number) => {
      scrollProgress = Math.min(1, Math.max(0, progress));
    },
    resize,
    destroy: () => {
      destroyed = true;
      observer.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
      for (const s of shadows) {
        scene.remove(s.group);
        s.geometry.dispose();
        s.material.dispose();
      }
      shadows.length = 0;
      envTexture?.dispose();
      pmrem.dispose();
      gridMaterial.dispose();
      bricksMaterial.dispose();
      composer.dispose();
      renderer.dispose();
    },
  };
}
