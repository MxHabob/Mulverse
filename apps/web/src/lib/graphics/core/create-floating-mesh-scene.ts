import type { WebGLRenderTarget } from "three";
import {
  Color,
  DynamicDrawUsage,
  EquirectangularReflectionMapping,
  InstancedMesh,
  Matrix4,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PMREMGenerator,
  Quaternion,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from "three";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
import referenceEnvironmentUrl from "#lib/assets/studio_small_09_1k.hdr?url";
import { readCssColor } from "../read-css-color.js";

function readMeshTokenColor(token: string, fallbackHex: string): Color {
  try {
    const vec = readCssColor(token);
    return new Color().setRGB(vec.x, vec.y, vec.z, SRGBColorSpace);
  } catch {
    return new Color(fallbackHex);
  }
}

type FloatingBall = {
  position: Vector3;
  offset: Vector3;
  factor: number;
  radius: number;
  color: Color;
};

function createBalls(
  count: number,
  transparentCount: number,
  dark: Color,
  firstAccent: Color,
  mobile: boolean,
): FloatingBall[] {
  const fixedDarkCount = mobile ? 4 : 7;
  const spread = (range: number): number => (Math.random() - 0.5) * range;
  return Array.from({ length: count }, (_, index) => ({
    position: new Vector3(spread(mobile ? 10 : 20), spread(10), spread(20)),
    offset: new Vector3(spread(mobile ? 14 : 40), spread(10), spread(10)),
    factor: 20 + Math.floor(Math.random() * 81),
    radius: mobile ? 0.8 : 1,
    color:
      index < fixedDarkCount || index >= count - transparentCount
        ? dark.clone()
        : firstAccent.clone(),
  }));
}

function setInstance(
  mesh: InstancedMesh,
  index: number,
  ball: FloatingBall,
  quaternion: Quaternion,
  matrix: Matrix4,
): void {
  matrix.compose(
    ball.position,
    quaternion,
    new Vector3(ball.radius, ball.radius, ball.radius),
  );
  mesh.setMatrixAt(index, matrix);
}

export function createFloatingMeshScene(
  host: HTMLElement,
  mobile: boolean,
): () => void {
  const renderer = new WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, mobile ? 1.15 : 1.5),
  );
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.setAttribute("aria-hidden", "true");
  renderer.domElement.style.cssText =
    "position:absolute;inset:0;display:block;width:100%;height:100%;pointer-events:none";
  host.append(renderer.domElement);

  const scene = new Scene();
  const camera = new PerspectiveCamera(20, 1, 0.1, 100);
  camera.position.set(0, 0, 20);

  const count = mobile ? 10 : 18;
  const transparentCount = mobile ? 2 : 5;
  const readPalette = (): { accents: [Color, Color]; dark: Color } => ({
    accents: [
      readMeshTokenColor("--brand-primary", "#2f5bea"),
      readMeshTokenColor("--effect-mesh-accent-3", "#888888"),
    ],
    dark: readMeshTokenColor("--effect-mesh-dark", "#1a1a1a"),
  });
  let { accents, dark } = readPalette();
  const fixedDarkCount = mobile ? 3 : 7;
  const balls = createBalls(count, transparentCount, dark, accents[0], mobile);
  const normalCount = count - transparentCount;
  const geometry = new SphereGeometry(1, mobile ? 20 : 32, mobile ? 12 : 16);
  const normalMesh = new InstancedMesh(
    geometry,
    new MeshStandardMaterial({ roughness: 0.5, metalness: 0.2 }),
    normalCount,
  );
  const glassMesh = new InstancedMesh(
    geometry,
    new MeshPhysicalMaterial({
      metalness: 0.08,
      roughness: 0,
      transmission: 1,
      thickness: 4,
      ior: 1.5,
      clearcoat: 1,
      clearcoatRoughness: 0,
      attenuationDistance: 0.5,
      envMapIntensity: 1.3,
    }),
    transparentCount,
  );
  normalMesh.instanceMatrix.setUsage(DynamicDrawUsage);
  glassMesh.instanceMatrix.setUsage(DynamicDrawUsage);
  for (let index = 0; index < count; index += 1) {
    const ball = balls[index];
    if (index < normalCount) {
      normalMesh.setColorAt(index, ball.color);
    }
    setInstance(
      index < normalCount ? normalMesh : glassMesh,
      index < normalCount ? index : index - normalCount,
      ball,
      new Quaternion(),
      new Matrix4(),
    );
  }
  normalMesh.instanceColor?.setUsage(DynamicDrawUsage);
  scene.add(normalMesh, glassMesh);

  const matrix = new Matrix4();
  const rotation = new Quaternion();
  const scale = new Vector3();
  const axis = new Vector3(0, 0, 1);
  let frame = 0;
  const startTime = performance.now();
  let lastTime = startTime;
  let visible = true;
  let disposed = false;
  let intersection: IntersectionObserver | undefined;
  let environment: WebGLRenderTarget | undefined;

  const resize = (): void => {
    const { width, height } = host.getBoundingClientRect();
    if (!width || !height || disposed) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  };

  const render = (now: number): void => {
    frame = 0;
    if (disposed || document.hidden || !visible) return;
    const delta = Math.min((now - lastTime) / 1000, 0.04);
    lastTime = now;
    const elapsed = Math.max(0, (now - startTime) * 0.001);
    const accentIndex = Math.floor(elapsed / 5) % accents.length;
    const targetAccent = accents[accentIndex];
    if (!targetAccent) {
      throw new Error(`Missing mesh accent at index ${accentIndex}.`);
    }

    for (let index = 0; index < balls.length; index += 1) {
      const ball = balls[index];
      const phase = ball.factor + elapsed * 0.25;
      ball.position.set(
        ball.offset.x + Math.cos(phase * 0.7) * 1.4,
        ball.offset.y + Math.sin(phase * 0.9) * 0.9,
        ball.offset.z + Math.sin(phase * 0.5) * 0.8,
      );
      rotation.setFromAxisAngle(axis, phase * 0.12);
      if (index < normalCount) {
        if (index >= fixedDarkCount) {
          ball.color.lerp(targetAccent, 1 - Math.exp(-0.1 * delta));
          normalMesh.setColorAt(index, ball.color);
        }
        matrix.compose(ball.position, rotation, scale.setScalar(ball.radius));
        normalMesh.setMatrixAt(index, matrix);
      } else {
        const glassIndex = index - normalCount;
        matrix.compose(ball.position, rotation, scale.setScalar(ball.radius));
        glassMesh.setMatrixAt(glassIndex, matrix);
      }
    }

    normalMesh.instanceMatrix.needsUpdate = true;
    glassMesh.instanceMatrix.needsUpdate = true;
    if (normalMesh.instanceColor) normalMesh.instanceColor.needsUpdate = true;
    renderer.render(scene, camera);
    frame = requestAnimationFrame(render);
  };

  const start = (): void => {
    if (!frame && visible && !document.hidden && !disposed) {
      lastTime = performance.now();
      frame = requestAnimationFrame(render);
    }
  };
  const onVisibility = (): void => {
    if (document.hidden) {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    } else {
      start();
    }
  };

  const initializeEnvironment = async (): Promise<void> => {
    const texture = await new HDRLoader().loadAsync(referenceEnvironmentUrl);
    if (disposed) {
      texture.dispose();
      return;
    }

    texture.mapping = EquirectangularReflectionMapping;
    const pmrem = new PMREMGenerator(renderer);
    try {
      environment = pmrem.fromEquirectangular(texture);
      scene.environment = environment.texture;
    } finally {
      texture.dispose();
      pmrem.dispose();
    }
  };

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);
  const themeObserver = new MutationObserver(() => {
    const palette = readPalette();
    accents = palette.accents;
    dark = palette.dark;
    for (let index = 0; index < normalCount; index += 1) {
      if (index < fixedDarkCount) {
        balls[index].color.copy(dark);
        normalMesh.setColorAt(index, balls[index].color);
      }
    }
    if (normalMesh.instanceColor) normalMesh.instanceColor.needsUpdate = true;
  });
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
  intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) start();
    else if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  });
  intersection.observe(host);
  document.addEventListener("visibilitychange", onVisibility);
  resize();
  void initializeEnvironment().catch((error: unknown) => {
    if (!disposed) {
      console.error(
        "[FloatingMeshes] Unable to load the reference environment.",
        error,
      );
    }
  });

  return () => {
    disposed = true;
    if (frame) cancelAnimationFrame(frame);
    resizeObserver.disconnect();
    themeObserver.disconnect();
    intersection?.disconnect();
    document.removeEventListener("visibilitychange", onVisibility);
    environment?.dispose();
    geometry.dispose();
    normalMesh.material.dispose();
    glassMesh.material.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}
