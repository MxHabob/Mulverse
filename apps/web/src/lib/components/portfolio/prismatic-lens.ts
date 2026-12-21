import * as THREE from "three";

const VERTEX_SHADER = `
  uniform float uVelocity;
  uniform float uViewportHeight;
  varying vec2 vUv;
  varying float vScreenY;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    float normalizedY = (worldPos.y + uViewportHeight * 0.5) / max(uViewportHeight, 1.0);
    vScreenY = clamp(normalizedY, 0.0, 1.0);

    float topEdge = smoothstep(0.94, 1.02, vScreenY);
    float bottomEdge = smoothstep(0.06, -0.02, vScreenY);
    float edge = max(topEdge, bottomEdge);

    vec3 displaced = position;
    float scrollBoost = clamp(abs(uVelocity) * 0.002, 0.0, 0.025);
    displaced.x *= 1.0 - (edge * (0.065 + scrollBoost));

    gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  uniform sampler2D uTexture;
  uniform vec2 uImageSize;
  uniform vec2 uPlaneSize;
  uniform float uVelocity;
  uniform float uRadius;
  uniform float uHasTexture;

  varying vec2 vUv;
  varying float vScreenY;

  vec2 getCoverUv(vec2 uv, vec2 imageSize, vec2 planeSize) {
    vec2 s = planeSize;
    vec2 i = max(imageSize, vec2(1.0));
    float rs = s.x / max(s.y, 1.0);
    float ri = i.x / max(i.y, 1.0);
    vec2 ratio = rs < ri
      ? vec2(i.x * s.y / i.y, s.y)
      : vec2(s.x, i.y * s.x / i.x);
    vec2 newUv = uv * (s / ratio) + (1.0 - s / ratio) * 0.5;
    return clamp(newUv, 0.001, 0.999);
  }

  float roundedRectSdf(vec2 p, vec2 halfSize, float radius) {
    vec2 q = abs(p) - halfSize + vec2(radius);
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
  }

  void main() {
    if (uHasTexture < 0.5) {
      discard;
    }

    vec2 pixelPos = (vUv - 0.5) * uPlaneSize;
    float dist = roundedRectSdf(pixelPos, uPlaneSize * 0.5, uRadius);
    float alpha = 1.0 - smoothstep(-1.0, 1.0, dist);
    if (alpha <= 0.001) {
      discard;
    }

    vec2 baseUv = getCoverUv(vUv, uImageSize, uPlaneSize);

    float topLens = smoothstep(0.93, 1.0, vScreenY);
    float bottomLens = smoothstep(0.07, 0.0, vScreenY);
    float edgeLens = max(topLens, bottomLens);
    float velocityBoost = clamp(abs(uVelocity) * 0.025, 0.0, 0.25);
    float lens = clamp(edgeLens + edgeLens * velocityBoost, 0.0, 1.0);

    if (lens <= 0.002) {
      vec3 crisp = texture2D(uTexture, baseUv).rgb;
      gl_FragColor = vec4(crisp, alpha);
      return;
    }

    float gridSize = mix(95.0, 18.0, lens);
    vec2 aspectGrid = vec2(gridSize * (uPlaneSize.x / max(uPlaneSize.y, 1.0)), gridSize);
    vec2 mosaicUv = (floor(baseUv * aspectGrid) + 0.5) / aspectGrid;
    vec2 sampleUv = mix(baseUv, mosaicUv, smoothstep(0.08, 0.65, lens));

    float split = lens * 0.036;
    vec2 dir = vec2(0.45, 1.0);

    float r = texture2D(uTexture, clamp(sampleUv + dir * split, 0.001, 0.999)).r;
    float g = texture2D(uTexture, clamp(sampleUv, 0.001, 0.999)).g;
    float b = texture2D(uTexture, clamp(sampleUv - dir * split, 0.001, 0.999)).b;

    gl_FragColor = vec4(r, g, b, alpha);
  }
`;

export type PrismaticCardItem = {
  element: HTMLElement;
  src: string;
  onTextureReady?: () => void;
};

type CardMeshEntry = {
  element: HTMLElement;
  src: string;
  onTextureReady?: () => void;
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  material: THREE.ShaderMaterial;
  radius: number;
  loaded: boolean;
};

export function createPrismaticLensScene(
  canvas: HTMLCanvasElement,
  root: HTMLElement,
  items: PrismaticCardItem[],
  scroller: HTMLElement | null,
): () => void {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: false,
    powerPreference: "high-performance",
  });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  canvas.style.visibility = "hidden";

  const scene = new THREE.Scene();
  let width = window.innerWidth;
  let height = window.innerHeight;

  const camera = new THREE.OrthographicCamera(
    -width / 2,
    width / 2,
    height / 2,
    -height / 2,
    -100,
    100,
  );
  camera.position.z = 10;

  const geometry = new THREE.PlaneGeometry(1, 1, 16, 16);
  const loader = new THREE.TextureLoader();
  const textures: THREE.Texture[] = [];
  const entries: CardMeshEntry[] = [];
  let destroyed = false;
  let texturesStarted = false;

  for (const item of items) {
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      uniforms: {
        uTexture: { value: null },
        uImageSize: { value: new THREE.Vector2(1, 1) },
        uPlaneSize: { value: new THREE.Vector2(1, 1) },
        uVelocity: { value: 0 },
        uViewportHeight: { value: height },
        uRadius: { value: 12 },
        uHasTexture: { value: 0 },
      },
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.visible = false;
    scene.add(mesh);

    const radius =
      Number.parseFloat(window.getComputedStyle(item.element).borderRadius) ||
      12;

    entries.push({
      element: item.element,
      src: item.src,
      onTextureReady: item.onTextureReady,
      mesh,
      material,
      radius,
      loaded: false,
    });
  }

  const startTextureLoads = () => {
    if (texturesStarted || destroyed) return;
    texturesStarted = true;

    for (const entry of entries) {
      if (entry.loaded) continue;
      entry.loaded = true;
      loader.load(entry.src, (texture) => {
        if (destroyed) {
          texture.dispose();
          return;
        }
        texture.minFilter = THREE.LinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.generateMipmaps = false;
        textures.push(texture);

        const img = texture.image as
          | {
              naturalWidth?: number;
              naturalHeight?: number;
              width?: number;
              height?: number;
            }
          | undefined;
        entry.material.uniforms.uTexture.value = texture;
        entry.material.uniforms.uImageSize.value.set(
          img?.naturalWidth || img?.width || 1200,
          img?.naturalHeight || img?.height || 800,
        );
        entry.material.uniforms.uHasTexture.value = 1;
        entry.onTextureReady?.();
        scheduleFrame();
      });
    }
  };

  let isSectionNearView = false;
  let lastScrollTop = scroller?.scrollTop ?? window.scrollY;
  let targetVelocity = 0;
  let smoothVelocity = 0;
  let rafId = 0;

  const renderFrame = () => {
    rafId = 0;
    if (destroyed) return;

    if (!isSectionNearView) {
      renderer.clear();
      return;
    }

    const currentScrollTop = scroller?.scrollTop ?? window.scrollY;
    const delta = currentScrollTop - lastScrollTop;
    lastScrollTop = currentScrollTop;

    targetVelocity = Math.max(-24, Math.min(24, delta * 0.45));
    smoothVelocity += (targetVelocity - smoothVelocity) * 0.16;
    if (Math.abs(smoothVelocity) < 0.01 && Math.abs(delta) < 0.1) {
      smoothVelocity = 0;
    }

    let anyVisible = false;

    for (const entry of entries) {
      const rect = entry.element.getBoundingClientRect();
      const inView =
        rect.width > 0 &&
        rect.height > 0 &&
        rect.bottom >= -40 &&
        rect.top <= height + 40;

      if (!inView || entry.material.uniforms.uHasTexture.value < 0.5) {
        entry.mesh.visible = false;
        continue;
      }

      anyVisible = true;
      entry.mesh.visible = true;
      entry.mesh.scale.set(rect.width, rect.height, 1);
      entry.mesh.position.set(
        rect.left + rect.width * 0.5 - width * 0.5,
        -(rect.top + rect.height * 0.5 - height * 0.5),
        0,
      );
      entry.material.uniforms.uPlaneSize.value.set(rect.width, rect.height);
      entry.material.uniforms.uVelocity.value = smoothVelocity;
      entry.material.uniforms.uRadius.value = entry.radius;
    }

    if (anyVisible) {
      renderer.render(scene, camera);
    } else {
      renderer.clear();
    }

    // Keep animating only while velocity is still settling
    if (Math.abs(smoothVelocity) > 0.01 || Math.abs(delta) > 0.1) {
      scheduleFrame();
    }
  };

  function scheduleFrame() {
    if (rafId || destroyed || !isSectionNearView) return;
    rafId = window.requestAnimationFrame(renderFrame);
  }

  const handleResize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    renderer.setSize(width, height, false);
    camera.left = -width / 2;
    camera.right = width / 2;
    camera.top = height / 2;
    camera.bottom = -height / 2;
    camera.updateProjectionMatrix();

    for (const entry of entries) {
      entry.radius =
        Number.parseFloat(
          window.getComputedStyle(entry.element).borderRadius,
        ) || 12;
      entry.material.uniforms.uViewportHeight.value = height;
    }
    if (!isSectionNearView) {
      renderer.clear();
      return;
    }
    scheduleFrame();
  };

  const handleScroll = () => {
    if (!isSectionNearView) return;
    scheduleFrame();
  };

  const sectionObserver = new IntersectionObserver(
    ([entry]) => {
      isSectionNearView = Boolean(entry?.isIntersecting);
      canvas.style.visibility = isSectionNearView ? "visible" : "hidden";
      if (isSectionNearView) {
        startTextureLoads();
        scheduleFrame();
      } else {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        renderer.clear();
      }
    },
    { root: scroller, rootMargin: "500px 0px" },
  );
  sectionObserver.observe(root);

  handleResize();
  window.addEventListener("resize", handleResize, { passive: true });
  (scroller ?? window).addEventListener("scroll", handleScroll, {
    passive: true,
  });

  return () => {
    destroyed = true;
    sectionObserver.disconnect();
    if (rafId) window.cancelAnimationFrame(rafId);
    window.removeEventListener("resize", handleResize);
    (scroller ?? window).removeEventListener("scroll", handleScroll);
    for (const entry of entries) {
      entry.material.dispose();
    }
    for (const texture of textures) {
      texture.dispose();
    }
    geometry.dispose();
    renderer.dispose();
  };
}
