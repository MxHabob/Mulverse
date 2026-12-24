import type { WebGLRenderTarget } from "three";
import {
  AdditiveBlending,
  AmbientLight,
  Color,
  DirectionalLight,
  DoubleSide,
  EquirectangularReflectionMapping,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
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

type WorldKind = "prime" | "accent" | "obsidian" | "pearl";

type WorldSpec = {
  kind: WorldKind;
  radius: number;
  position: [number, number, number];
  parallax: number;
  floatSpeed: number;
  floatAmp: number;
  phase: number;
  scrollSpread: [number, number];
};

const DESKTOP_WORLDS: WorldSpec[] = [
  // Central Prime Universe — refractive iridescent glass lens
  {
    kind: "prime",
    radius: 1.42,
    position: [0.15, 0.14, 0],
    parallax: 0.45,
    floatSpeed: 0.7,
    floatAmp: 0.1,
    phase: 0,
    scrollSpread: [0, 0.35],
  },
  // Lower-left Brand Primary World — pulls eye diagonally downward
  {
    kind: "accent",
    radius: 0.62,
    position: [-2.05, -0.78, 1.35],
    parallax: 0.95,
    floatSpeed: 0.95,
    floatAmp: 0.13,
    phase: 1.2,
    scrollSpread: [-0.9, -0.4],
  },
  // Upper-right Obsidian Mirror World
  {
    kind: "obsidian",
    radius: 0.78,
    position: [2.15, 0.72, -0.8],
    parallax: 0.6,
    floatSpeed: 0.65,
    floatAmp: 0.11,
    phase: 2.5,
    scrollSpread: [0.85, 0.4],
  },
  // Lower-right Pearl Glass World — foreground depth accent
  {
    kind: "pearl",
    radius: 0.36,
    position: [1.65, -0.95, 1.8],
    parallax: 1.15,
    floatSpeed: 1.1,
    floatAmp: 0.09,
    phase: 3.8,
    scrollSpread: [0.7, -0.55],
  },
  // Upper-left Distant Obsidian World
  {
    kind: "obsidian",
    radius: 0.44,
    position: [-2.55, 0.92, -2.1],
    parallax: 0.3,
    floatSpeed: 0.55,
    floatAmp: 0.08,
    phase: 4.4,
    scrollSpread: [-0.55, 0.3],
  },
  // Deep Background Accent World
  {
    kind: "accent",
    radius: 0.28,
    position: [-0.95, 1.28, -2.9],
    parallax: 0.22,
    floatSpeed: 0.8,
    floatAmp: 0.07,
    phase: 5.1,
    scrollSpread: [-0.3, 0.45],
  },
  // Deep Lower-Center Distant Pearl World (subtle downward anchor)
  {
    kind: "pearl",
    radius: 0.22,
    position: [0.42, -1.35, -1.6],
    parallax: 0.4,
    floatSpeed: 0.9,
    floatAmp: 0.06,
    phase: 2.0,
    scrollSpread: [0.2, -0.5],
  },
];

const MOBILE_WORLDS: WorldSpec[] = [
  {
    kind: "prime",
    radius: 1.18,
    position: [0.05, 0.12, 0],
    parallax: 0.35,
    floatSpeed: 0.7,
    floatAmp: 0.09,
    phase: 0,
    scrollSpread: [0, 0.3],
  },
  {
    kind: "accent",
    radius: 0.48,
    position: [-1.22, -0.82, 1.1],
    parallax: 0.75,
    floatSpeed: 0.95,
    floatAmp: 0.11,
    phase: 1.2,
    scrollSpread: [-0.6, -0.35],
  },
  {
    kind: "obsidian",
    radius: 0.58,
    position: [1.28, 0.68, -0.7],
    parallax: 0.5,
    floatSpeed: 0.65,
    floatAmp: 0.09,
    phase: 2.5,
    scrollSpread: [0.6, 0.3],
  },
  {
    kind: "pearl",
    radius: 0.28,
    position: [0.98, -0.95, 1.45],
    parallax: 0.9,
    floatSpeed: 1.1,
    floatAmp: 0.07,
    phase: 3.8,
    scrollSpread: [0.45, -0.45],
  },
  {
    kind: "obsidian",
    radius: 0.34,
    position: [-1.35, 0.85, -1.8],
    parallax: 0.25,
    floatSpeed: 0.55,
    floatAmp: 0.07,
    phase: 4.4,
    scrollSpread: [-0.4, 0.25],
  },
];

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
    Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.75),
  );
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.setAttribute("aria-hidden", "true");
  renderer.domElement.style.cssText =
    "position:absolute;inset:0;display:block;width:100%;height:100%;pointer-events:none";
  host.append(renderer.domElement);

  const scene = new Scene();
  const baseCameraZ = mobile ? 10.6 : 8.6;
  const camera = new PerspectiveCamera(28, 1, 0.1, 100);
  camera.position.set(0, 0, baseCameraZ);

  const readPalette = () => ({
    primary: readMeshTokenColor("--brand-primary", "#2f5bea"),
    dark: readMeshTokenColor("--effect-mesh-dark", "#10131e"),
  });
  let { primary, dark } = readPalette();

  // Studio-grade minimal lighting
  scene.add(new AmbientLight(0xffffff, 0.65));

  const keyLight = new DirectionalLight(0xffffff, 2.4);
  keyLight.position.set(-3.5, 5.5, 6);
  scene.add(keyLight);

  const rimLight = new DirectionalLight(0xdbe7ff, 1.4);
  rimLight.position.set(4.5, -3, -4);
  scene.add(rimLight);

  const brandLight = new PointLight(primary, 22, 16, 1.4);
  brandLight.position.set(-1.8, -1.2, 3.2);
  scene.add(brandLight);

  const root = new Group();
  scene.add(root);

  // Soft cosmic halo behind the Prime Universe (no hard rings or wireframes)
  const haloGeo = new PlaneGeometry(mobile ? 5.8 : 7.4, mobile ? 5.8 : 7.4);
  const haloMat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: AdditiveBlending,
    uniforms: {
      uColor: { value: primary.clone() },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uTime;
      varying vec2 vUv;

      void main() {
        vec2 centered = vUv - 0.5;
        float dist = length(centered) * 2.0;
        float pulse = 0.92 + 0.08 * sin(uTime * 1.1);
        float coreGlow = exp(-dist * dist * 4.2) * 0.42;
        float ring = smoothstep(0.32, 0.54, dist) * (1.0 - smoothstep(0.54, 0.88, dist)) * 0.22;
        float alpha = (coreGlow + ring) * pulse * (1.0 - smoothstep(0.75, 1.0, dist));
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
  const haloMesh = new Mesh(haloGeo, haloMat);
  haloMesh.position.set(0.15, 0.14, -1.4);
  root.add(haloMesh);

  // Shared high-resolution sphere geometry for crisp silhouettes
  const sphereGeo = new SphereGeometry(1, mobile ? 40 : 64, mobile ? 40 : 64);

  const primeMat = new MeshPhysicalMaterial({
    color: new Color(0xf4f7ff),
    metalness: 0.04,
    roughness: 0.05,
    transmission: 0.94,
    thickness: 2.6,
    ior: 1.45,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    iridescence: 0.88,
    iridescenceIOR: 1.32,
    envMapIntensity: 1.8,
  });

  const accentMat = new MeshPhysicalMaterial({
    color: primary.clone(),
    emissive: primary.clone(),
    emissiveIntensity: 0.28,
    metalness: 0.15,
    roughness: 0.12,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    iridescence: 0.35,
    envMapIntensity: 1.5,
  });

  const obsidianMat = new MeshPhysicalMaterial({
    color: dark.clone(),
    metalness: 0.9,
    roughness: 0.09,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.65,
  });

  const pearlMat = new MeshPhysicalMaterial({
    color: new Color(0xeef2ff),
    metalness: 0.05,
    roughness: 0.16,
    transmission: 0.68,
    thickness: 1.2,
    ior: 1.38,
    clearcoat: 0.9,
    iridescence: 0.75,
    envMapIntensity: 1.55,
  });

  const materialByKind: Record<WorldKind, MeshPhysicalMaterial> = {
    prime: primeMat,
    accent: accentMat,
    obsidian: obsidianMat,
    pearl: pearlMat,
  };

  const specs = mobile ? MOBILE_WORLDS : DESKTOP_WORLDS;
  const worlds = specs.map((spec) => {
    const mesh = new Mesh(sphereGeo, materialByKind[spec.kind]);
    mesh.scale.setScalar(spec.radius);
    mesh.position.set(spec.position[0], spec.position[1], spec.position[2]);
    root.add(mesh);
    return { spec, mesh };
  });

  let targetPointerX = 0;
  let targetPointerY = 0;
  let smoothPointerX = 0;
  let smoothPointerY = 0;
  let targetScroll = 0;
  let smoothScroll = 0;

  let frame = 0;
  const startTime = performance.now();
  let visible = true;
  let disposed = false;
  let environment: WebGLRenderTarget | undefined;

  const scroller = document.getElementById("main-content");

  const updateScroll = (): void => {
    const scrollTop = scroller ? scroller.scrollTop : window.scrollY;
    const viewportHeight = Math.max(window.innerHeight, 1);
    targetScroll = Math.min(
      1,
      Math.max(0, scrollTop / (viewportHeight * 0.85)),
    );
  };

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
    const elapsed = Math.max(0, (now - startTime) * 0.001);

    smoothPointerX += (targetPointerX - smoothPointerX) * 0.065;
    smoothPointerY += (targetPointerY - smoothPointerY) * 0.065;
    smoothScroll += (targetScroll - smoothScroll) * 0.08;

    haloMat.uniforms.uTime.value = elapsed;

    // Gentle camera glide forward & downward on scroll — draws user into the page
    camera.position.z = baseCameraZ - smoothScroll * 1.8;
    camera.position.y = -smoothScroll * 0.45;
    camera.rotation.x = -smoothScroll * 0.05;

    root.rotation.y = smoothPointerX * 0.14;
    root.rotation.x = -smoothPointerY * 0.09;

    for (const { spec, mesh } of worlds) {
      const floatY =
        Math.sin(elapsed * spec.floatSpeed + spec.phase) * spec.floatAmp;
      const driftX =
        Math.cos(elapsed * spec.floatSpeed * 0.6 + spec.phase) *
        spec.floatAmp *
        0.45;

      mesh.position.x =
        spec.position[0] +
        driftX +
        smoothPointerX * spec.parallax * 0.28 +
        spec.scrollSpread[0] * smoothScroll;
      mesh.position.y =
        spec.position[1] +
        floatY -
        smoothPointerY * spec.parallax * 0.2 +
        spec.scrollSpread[1] * smoothScroll;
      mesh.position.z = spec.position[2] + smoothScroll * spec.parallax * 0.65;
    }

    haloMesh.position.x = 0.15 + smoothPointerX * 0.12;
    haloMesh.position.y = 0.14 - smoothPointerY * 0.08 + smoothScroll * 0.25;

    renderer.render(scene, camera);
    frame = requestAnimationFrame(render);
  };

  const start = (): void => {
    if (!frame && visible && !document.hidden && !disposed) {
      frame = requestAnimationFrame(render);
    }
  };

  const onPointerMove = (event: PointerEvent): void => {
    if (event.pointerType === "touch") return;
    const rect = host.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    targetPointerX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    targetPointerY = ((event.clientY - rect.top) / rect.height) * 2 - 1;
  };

  const onPointerLeave = (): void => {
    targetPointerX = 0;
    targetPointerY = 0;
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
    primary = palette.primary;
    dark = palette.dark;
    brandLight.color.copy(primary);
    accentMat.color.copy(primary);
    accentMat.emissive.copy(primary);
    obsidianMat.color.copy(dark);
    haloMat.uniforms.uColor.value.copy(primary);
  });
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });

  const intersection = new IntersectionObserver(([entry]) => {
    visible = Boolean(entry?.isIntersecting);
    if (visible) start();
    else if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  });
  intersection.observe(host);

  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("pointerleave", onPointerLeave, { passive: true });
  (scroller ?? window).addEventListener("scroll", updateScroll, {
    passive: true,
  });
  document.addEventListener("visibilitychange", onVisibility);

  updateScroll();
  resize();
  start();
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
    intersection.disconnect();
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerleave", onPointerLeave);
    (scroller ?? window).removeEventListener("scroll", updateScroll);
    document.removeEventListener("visibilitychange", onVisibility);
    environment?.dispose();
    haloGeo.dispose();
    haloMat.dispose();
    sphereGeo.dispose();
    primeMat.dispose();
    accentMat.dispose();
    obsidianMat.dispose();
    pearlMat.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}
