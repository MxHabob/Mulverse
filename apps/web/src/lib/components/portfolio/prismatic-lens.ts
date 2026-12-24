import * as THREE from "three";

const VERTEX_SHADER = `
  uniform vec2 uPlaneSize;
  uniform float uOffset;
  uniform float uCurve;
  uniform float uVelocity;
  uniform float uViewportHeight;
  varying vec2 vUv;
  varying float vScreenY;
  varying float vAngle;

  void main() {
    vUv = uv;
    vec3 pos = vec3(position.x * uPlaneSize.x, position.y * uPlaneSize.y, position.z);

    float velNorm = clamp(abs(uVelocity) / 28.0, 0.0, 1.0);
    float velEase = velNorm * velNorm * (3.0 - 2.0 * velNorm);

    float worldY = uOffset + pos.y;
    float flatHalf = uViewportHeight * mix(0.28, 0.11, velEase);
    float distFromFlat = max(abs(worldY) - flatHalf, 0.0);
    float signedEdgeY = sign(worldY) * distFromFlat;

    float activeCurve = uCurve * (1.0 + velEase * 1.05);
    float maxAngle = mix(0.42, 0.68, velEase);
    float angle = clamp(signedEdgeY * activeCurve, -maxAngle, maxAngle);
    pos.y += (sin(angle) / activeCurve) - signedEdgeY;
    pos.z += (1.0 - cos(angle)) / activeCurve;

    // Subtle directional lean driven by scroll velocity (bounded for narrow viewports)
    float normLocalY = pos.y / max(uPlaneSize.y, 1.0);
    pos.z -= clamp(uVelocity, -24.0, 24.0) * normLocalY * 0.45;

    vAngle = angle;

    vec4 worldPos = modelMatrix * vec4(pos, 1.0);
    float normalizedY = (worldPos.y + uViewportHeight * 0.5) / max(uViewportHeight, 1.0);
    vScreenY = clamp(normalizedY, 0.0, 1.0);

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  uniform sampler2D uTexture;
  uniform vec2 uImageSize;
  uniform vec2 uPlaneSize;
  uniform float uVelocity;
  uniform float uRadius;
  uniform float uHasTexture;
  uniform vec2 uTilt;
  uniform float uFocus;
  uniform float uBlur;

  varying vec2 vUv;
  varying float vScreenY;
  varying float vAngle;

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

    vec2 baseUv = getCoverUv(vUv, uImageSize, uPlaneSize) - uTilt * 0.012 * uFocus;

    float topLens = smoothstep(0.93, 1.0, vScreenY);
    float bottomLens = smoothstep(0.07, 0.0, vScreenY);
    float edgeLens = max(topLens, bottomLens);
    float velocityBoost = clamp(abs(uVelocity) * 0.025, 0.0, 0.25);
    float lens = clamp(edgeLens + edgeLens * velocityBoost, 0.0, 1.0);

    vec3 color;
    if (lens <= 0.002) {
      color = texture2D(uTexture, clamp(baseUv, 0.001, 0.999)).rgb;
    } else {
      float gridSize = mix(95.0, 18.0, lens);
      vec2 aspectGrid = vec2(gridSize * (uPlaneSize.x / max(uPlaneSize.y, 1.0)), gridSize);
      vec2 mosaicUv = (floor(baseUv * aspectGrid) + 0.5) / aspectGrid;
      vec2 sampleUv = mix(baseUv, mosaicUv, smoothstep(0.08, 0.65, lens));

      float split = lens * 0.036;
      vec2 dir = vec2(0.45, 1.0);

      float r = texture2D(uTexture, clamp(sampleUv + dir * split, 0.001, 0.999)).r;
      float g = texture2D(uTexture, clamp(sampleUv, 0.001, 0.999)).g;
      float b = texture2D(uTexture, clamp(sampleUv - dir * split, 0.001, 0.999)).b;
      color = vec3(r, g, b);
    }

    // Camera rack-focus depth-of-field blur
    if (uBlur > 0.002) {
      float r = uBlur * 0.011;
      vec3 acc = color * 0.2;
      acc += texture2D(uTexture, clamp(baseUv + vec2(r, 0.0), 0.001, 0.999)).rgb * 0.1;
      acc += texture2D(uTexture, clamp(baseUv - vec2(r, 0.0), 0.001, 0.999)).rgb * 0.1;
      acc += texture2D(uTexture, clamp(baseUv + vec2(0.0, r), 0.001, 0.999)).rgb * 0.1;
      acc += texture2D(uTexture, clamp(baseUv - vec2(0.0, r), 0.001, 0.999)).rgb * 0.1;
      acc += texture2D(uTexture, clamp(baseUv + vec2(r * 0.7, r * 0.7), 0.001, 0.999)).rgb * 0.1;
      acc += texture2D(uTexture, clamp(baseUv + vec2(-r * 0.7, r * 0.7), 0.001, 0.999)).rgb * 0.1;
      acc += texture2D(uTexture, clamp(baseUv + vec2(r * 0.7, -r * 0.7), 0.001, 0.999)).rgb * 0.1;
      acc += texture2D(uTexture, clamp(baseUv + vec2(-r * 0.7, -r * 0.7), 0.001, 0.999)).rgb * 0.1;
      color = acc;
    }

    // Gentle cylindrical depth shading as cards curve away on scroll
    float curveShade = 0.86 + 0.14 * pow(cos(vAngle), 2.0);
    color *= curveShade;

    gl_FragColor = vec4(color, alpha);
  }
`;

export type PrismaticCardItem = {
  element: HTMLElement;
  src: string;
  onTextureReady?: () => void;
  onTextureLost?: () => void;
};

type CardMeshEntry = {
  element: HTMLElement;
  cardElement: HTMLElement | null;
  src: string;
  onTextureReady?: () => void;
  onTextureLost?: () => void;
  readyNotified: boolean;
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  material: THREE.ShaderMaterial;
  radius: number;
  loaded: boolean;
  targetTiltX: number;
  targetTiltY: number;
  smoothTiltX: number;
  smoothTiltY: number;
  smoothFocus: number;
  focusPulse: number;
};

export function createPrismaticLensScene(
  canvas: HTMLCanvasElement,
  root: HTMLElement,
  items: PrismaticCardItem[],
  scroller: HTMLElement | null,
): () => void {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: false,
      powerPreference: "high-performance",
    });
  } catch {
    canvas.style.visibility = "hidden";
    return () => {};
  }
  renderer.setClearColor(0x000000, 0);
  const maxDpr = window.innerWidth < 812 ? 1.25 : 1.5;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  canvas.style.visibility = "hidden";

  const scene = new THREE.Scene();
  let width = canvas.clientWidth || window.innerWidth;
  let height = canvas.clientHeight || window.innerHeight;

  const FOV = 45;
  const getCameraDistance = (h: number) =>
    h / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  const getDrumCurve = (h: number) =>
    Math.min(0.001, 0.65 / Math.max(h, 520));

  const initialCameraDistance = getCameraDistance(height);
  const camera = new THREE.PerspectiveCamera(
    FOV,
    width / Math.max(height, 1),
    10,
    initialCameraDistance + 4000,
  );
  camera.position.z = initialCameraDistance;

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
        uOffset: { value: 0 },
        uCurve: { value: getDrumCurve(height) },
        uVelocity: { value: 0 },
        uViewportHeight: { value: height },
        uRadius: { value: 12 },
        uHasTexture: { value: 0 },
        uTilt: { value: new THREE.Vector2(0, 0) },
        uFocus: { value: 0 },
        uBlur: { value: 0 },
      },
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.visible = false;
    mesh.frustumCulled = false;
    scene.add(mesh);

    const radius =
      Number.parseFloat(window.getComputedStyle(item.element).borderRadius) ||
      12;

    entries.push({
      element: item.element,
      cardElement: item.element.closest(".featured-card"),
      src: item.src,
      onTextureReady: item.onTextureReady,
      onTextureLost: item.onTextureLost,
      readyNotified: false,
      mesh,
      material,
      radius,
      loaded: false,
      targetTiltX: 0,
      targetTiltY: 0,
      smoothTiltX: 0,
      smoothTiltY: 0,
      smoothFocus: 0,
      focusPulse: 0,
    });
  }

  let hoveredEntry: CardMeshEntry | null = null;
  const cleanups: Array<() => void> = [];

  for (const entry of entries) {
    const hoverTarget = entry.cardElement ?? entry.element;
    const onEnter = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      hoveredEntry = entry;
      entry.focusPulse = 0.95;
      scheduleFrame();
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      if (hoveredEntry !== entry) {
        hoveredEntry = entry;
        entry.focusPulse = 0.65;
      }
      const rect = entry.element.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      entry.targetTiltX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      entry.targetTiltY = ((event.clientY - rect.top) / rect.height) * 2 - 1;
      scheduleFrame();
    };
    const onLeave = () => {
      if (hoveredEntry === entry) hoveredEntry = null;
      entry.targetTiltX = 0;
      entry.targetTiltY = 0;
      entry.focusPulse = 0.45;
      scheduleFrame();
    };
    hoverTarget.addEventListener("pointerenter", onEnter, { passive: true });
    hoverTarget.addEventListener("pointermove", onMove, { passive: true });
    hoverTarget.addEventListener("pointerleave", onLeave, { passive: true });
    cleanups.push(() => {
      hoverTarget.removeEventListener("pointerenter", onEnter);
      hoverTarget.removeEventListener("pointermove", onMove);
      hoverTarget.removeEventListener("pointerleave", onLeave);
    });
  }

  const pendingTextureQueue: Array<{
    entry: CardMeshEntry;
    texture: THREE.Texture;
    imgW: number;
    imgH: number;
  }> = [];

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
        pendingTextureQueue.push({
          entry,
          texture,
          imgW: img?.naturalWidth || img?.width || 1200,
          imgH: img?.naturalHeight || img?.height || 800,
        });
        scheduleFrame();
      });
    }
  };

  let isSectionNearView = false;
  let lastScrollTop = scroller?.scrollTop ?? window.scrollY;
  let lastFrameTime = performance.now();
  let targetVelocity = 0;
  let smoothVelocity = 0;
  let rafId = 0;

  const renderFrame = (now = performance.now()) => {
    rafId = 0;
    if (destroyed) return;

    if (!isSectionNearView) {
      lastFrameTime = now;
      renderer.clear();
      return;
    }

    // Upload at most 1 texture per frame to prevent GPU/main-thread micro-freezes
    const nextUpload = pendingTextureQueue.shift();
    if (nextUpload) {
      renderer.initTexture(nextUpload.texture);
      nextUpload.entry.material.uniforms.uTexture.value = nextUpload.texture;
      nextUpload.entry.material.uniforms.uImageSize.value.set(
        nextUpload.imgW,
        nextUpload.imgH,
      );
      nextUpload.entry.material.uniforms.uHasTexture.value = 1;
    }

    const dtMs = Math.max(4, Math.min(48, now - lastFrameTime));
    lastFrameTime = now;
    const dtNorm = dtMs / 16.6667;

    const currentScrollTop = scroller?.scrollTop ?? window.scrollY;
    const delta = currentScrollTop - lastScrollTop;
    lastScrollTop = currentScrollTop;

    const instantSpeed = delta / dtNorm;
    targetVelocity = Math.max(-32, Math.min(32, instantSpeed * 0.65));
    const lerpRate =
      Math.abs(targetVelocity) > Math.abs(smoothVelocity) ? 0.22 : 0.1;
    const alpha = 1 - Math.pow(1 - lerpRate, dtNorm);
    smoothVelocity += (targetVelocity - smoothVelocity) * alpha;
    if (Math.abs(smoothVelocity) < 0.02 && Math.abs(delta) < 0.1) {
      smoothVelocity = 0;
    }

    let anyVisible = false;
    let needsMoreFrames =
      Math.abs(smoothVelocity) > 0.01 || Math.abs(delta) > 0.1;

    for (const entry of entries) {
      const targetFocus = hoveredEntry === entry ? 1 : 0;

      entry.smoothTiltX += (entry.targetTiltX - entry.smoothTiltX) * 0.09;
      entry.smoothTiltY += (entry.targetTiltY - entry.smoothTiltY) * 0.09;
      entry.smoothFocus += (targetFocus - entry.smoothFocus) * 0.12;
      entry.focusPulse *= 0.9;
      if (entry.focusPulse < 0.002) entry.focusPulse = 0;

      if (
        Math.abs(entry.targetTiltX - entry.smoothTiltX) > 0.002 ||
        Math.abs(entry.targetTiltY - entry.smoothTiltY) > 0.002 ||
        Math.abs(targetFocus - entry.smoothFocus) > 0.002 ||
        entry.focusPulse > 0.002
      ) {
        needsMoreFrames = true;
      }

      const rect = entry.element.getBoundingClientRect();
      const inView =
        rect.width > 0 &&
        rect.height > 0 &&
        rect.bottom >= -240 &&
        rect.top <= height + 240;

      if (!inView || entry.material.uniforms.uHasTexture.value < 0.5) {
        entry.mesh.visible = false;
        continue;
      }

      anyVisible = true;
      entry.mesh.visible = true;

      const cardCenterX = rect.left + rect.width * 0.5 - width * 0.5;
      const cardCenterY = rect.top + rect.height * 0.5 - height * 0.5;

      entry.mesh.scale.set(1, 1, 1);
      entry.mesh.position.set(
        cardCenterX + entry.smoothTiltX * 5,
        -cardCenterY - entry.smoothTiltY * 4,
        0,
      );
      entry.mesh.rotation.y = entry.smoothTiltX * 0.065;
      entry.mesh.rotation.x = -entry.smoothTiltY * 0.045;
      entry.mesh.rotation.z = 0;

      entry.material.uniforms.uPlaneSize.value.set(rect.width, rect.height);
      entry.material.uniforms.uOffset.value = -cardCenterY;
      entry.material.uniforms.uVelocity.value = smoothVelocity;
      entry.material.uniforms.uRadius.value = entry.radius;
      entry.material.uniforms.uTilt.value.set(
        entry.smoothTiltX,
        entry.smoothTiltY,
      );
      entry.material.uniforms.uFocus.value = entry.smoothFocus;
      entry.material.uniforms.uBlur.value = entry.focusPulse;
    }

    if (anyVisible && !renderer.getContext().isContextLost()) {
      renderer.render(scene, camera);
      for (const entry of entries) {
        if (entry.mesh.visible && !entry.readyNotified) {
          entry.readyNotified = true;
          entry.onTextureReady?.();
        } else if (!entry.mesh.visible && entry.readyNotified) {
          entry.readyNotified = false;
          entry.onTextureLost?.();
        }
      }
    } else {
      renderer.clear();
      for (const entry of entries) {
        if (entry.readyNotified) {
          entry.readyNotified = false;
          entry.onTextureLost?.();
        }
      }
    }

    // Keep animating while velocity, texture uploads, or 3D hover states are settling
    if (needsMoreFrames || pendingTextureQueue.length > 0) {
      scheduleFrame();
    }
  };

  function scheduleFrame() {
    if (rafId || destroyed || !isSectionNearView) return;
    rafId = window.requestAnimationFrame(renderFrame);
  }

  let sizedOnce = false;
  const handleResize = () => {
    const nextWidth = canvas.clientWidth || window.innerWidth;
    const nextHeight = canvas.clientHeight || window.innerHeight;
    if (
      sizedOnce &&
      Math.abs(nextWidth - width) < 2 &&
      Math.abs(nextHeight - height) < 2
    ) {
      return;
    }
    sizedOnce = true;
    width = nextWidth;
    height = nextHeight;
    renderer.setSize(width, height, false);
    const cameraDistance = getCameraDistance(height);
    camera.aspect = width / Math.max(height, 1);
    camera.far = cameraDistance + 4000;
    camera.position.z = cameraDistance;
    camera.updateProjectionMatrix();

    const drumCurve = getDrumCurve(height);
    for (const entry of entries) {
      entry.radius =
        Number.parseFloat(
          window.getComputedStyle(entry.element).borderRadius,
        ) || 12;
      entry.material.uniforms.uViewportHeight.value = height;
      entry.material.uniforms.uCurve.value = drumCurve;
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
        for (const entry of entries) {
          if (entry.readyNotified) {
            entry.readyNotified = false;
            entry.onTextureLost?.();
          }
        }
        renderer.clear();
      }
    },
    { root: scroller, rootMargin: "500px 0px" },
  );
  sectionObserver.observe(root);

  const onContextLost = () => {
    for (const entry of entries) {
      if (entry.readyNotified) {
        entry.readyNotified = false;
        entry.onTextureLost?.();
      }
    }
    canvas.style.visibility = "hidden";
  };
  canvas.addEventListener("webglcontextlost", onContextLost);

  const initialRect = root.getBoundingClientRect();
  const vh = window.innerHeight || 900;
  if (initialRect.bottom >= -500 && initialRect.top <= vh + 500) {
    isSectionNearView = true;
    canvas.style.visibility = "visible";
    startTextureLoads();
  }

  handleResize();
  window.addEventListener("resize", handleResize, { passive: true });
  (scroller ?? window).addEventListener("scroll", handleScroll, {
    passive: true,
  });

  return () => {
    destroyed = true;
    for (const cleanup of cleanups) cleanup();
    sectionObserver.disconnect();
    canvas.removeEventListener("webglcontextlost", onContextLost);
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
