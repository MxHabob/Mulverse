<script lang="ts">
import { onMount } from "svelte";
import * as THREE from "three";
import { prefersReducedMotion } from "@mulverse/ui";

let {
  photos,
  activeIndex = 0,
  isActive = true,
}: {
  photos: string[];
  activeIndex: number;
  isActive?: boolean;
} = $props();

let host: HTMLDivElement;
let webglFailed = $state(false);
let reduceMotion = $state(false);

let applyPortraitIndex: ((index: number) => void) | undefined;

$effect(() => {
  const index = activeIndex;
  applyPortraitIndex?.(index);
});

onMount(() => {
  reduceMotion = prefersReducedMotion();
  if (reduceMotion || !host) return;

  const mobileLayout = window.matchMedia("(max-width: 811px)").matches;

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
  } catch {
    webglFailed = true;
    return;
  }

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, mobileLayout ? 1.25 : 1.75),
  );
  renderer.setClearColor(0x000000, 0);
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 40);
  camera.position.set(0, 0, 4.6);

  // 1. Vertical Digital Rain Streaks (background layer)
  const rainCount = mobileLayout ? 500 : 1100;
  const rainPos = new Float32Array(rainCount * 3);
  const rainSpeed = new Float32Array(rainCount);
  const rainAlpha = new Float32Array(rainCount);
  for (let i = 0; i < rainCount; i += 1) {
    const col = Math.floor(Math.random() * 58) / 58;
    rainPos[i * 3] = (col - 0.5) * 9.5 + (Math.random() - 0.5) * 0.03;
    rainPos[i * 3 + 1] = (Math.random() - 0.5) * 6.5;
    rainPos[i * 3 + 2] = -1.4 - Math.random() * 1.8;
    rainSpeed[i] = 0.45 + Math.random() * 1.1;
    rainAlpha[i] = 0.1 + Math.random() * 0.25;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPos, 3));
  rainGeo.setAttribute("aAlpha", new THREE.BufferAttribute(rainAlpha, 1));
  const rainMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uPixelRatio: { value: renderer.getPixelRatio() },
    },
    vertexShader: `
      attribute float aAlpha;
      varying float vAlpha;
      uniform float uPixelRatio;
      void main() {
        vAlpha = aAlpha;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (5.5 * uPixelRatio) / max(1.0, -mv.z);
      }
    `,
    fragmentShader: `
      varying float vAlpha;
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = max(abs(uv.x) * 2.8, abs(uv.y) * 0.85);
        float mask = smoothstep(0.5, 0.1, d);
        gl_FragColor = vec4(0.76, 0.86, 1.0, mask * vAlpha);
      }
    `,
  });
  const rainPoints = new THREE.Points(rainGeo, rainMat);
  scene.add(rainPoints);

  // 2. Depth-Displaced Portrait Mesh with Hexagonal Halftone Stippling, Rim Light & Topographic Isolines
  const fallbackTex = new THREE.DataTexture(
    new Uint8Array([0, 0, 0, 0]),
    1,
    1,
    THREE.RGBAFormat,
  );
  fallbackTex.needsUpdate = true;

  const isRtl = document.documentElement.dir === "rtl";
  const portraitX = mobileLayout ? 0 : isRtl ? -1.15 : 1.15;

  const portraitUniforms = {
    uTexStart: { value: fallbackTex as THREE.Texture },
    uTexTarget: { value: fallbackTex as THREE.Texture },
    uMorph: { value: 1 },
    uSlideDir: { value: 1 },
    uTime: { value: 0 },
    uPointer: { value: new THREE.Vector2(99, 99) },
    uTilt: { value: new THREE.Vector2(0, 0) },
    uWaveY: { value: -0.5 },
    uWaveActive: { value: 0 },
    uGridScale: { value: mobileLayout ? 130.0 : 185.0 },
  };

  const portraitGeo = new THREE.PlaneGeometry(1.65, 1.65, 64, 64);
  const portraitMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    uniforms: portraitUniforms,
    vertexShader: `
      uniform sampler2D uTexStart;
      uniform sampler2D uTexTarget;
      uniform float uMorph;
      uniform float uSlideDir;
      uniform vec2 uPointer;

      varying vec2 vUv;

      vec4 sampleSlide(sampler2D tex, vec2 uv) {
        if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec4(0.0);
        return texture2D(tex, uv);
      }

      float sampleDepth(vec2 uv) {
        float t = 1.0 - pow(1.0 - clamp(uMorph, 0.0, 1.0), 3.0);
        vec4 c0 = sampleSlide(uTexStart, uv + vec2(uSlideDir * t * 0.28, 0.0));
        vec4 c1 = sampleSlide(uTexTarget, uv - vec2(uSlideDir * (1.0 - t) * 0.28, 0.0));
        vec4 c = mix(c0, c1, t);
        float lum = dot(c.rgb, vec3(0.299, 0.587, 0.114));
        return lum * c.a;
      }

      void main() {
        vUv = uv;
        vec3 pos = position;

        float depth = sampleDepth(uv);
        pos.z += depth * 0.22;

        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uTexStart;
      uniform sampler2D uTexTarget;
      uniform float uMorph;
      uniform float uSlideDir;
      uniform float uTime;
      uniform vec2 uTilt;
      uniform float uWaveY;
      uniform float uWaveActive;
      uniform float uGridScale;

      varying vec2 vUv;

      vec4 sampleSlide(sampler2D tex, vec2 uv) {
        if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec4(0.0);
        return texture2D(tex, uv);
      }

      vec4 samplePortrait(vec2 uv) {
        float t = 1.0 - pow(1.0 - clamp(uMorph, 0.0, 1.0), 3.0);
        vec4 c0 = sampleSlide(uTexStart, uv + vec2(uSlideDir * t * 0.28, 0.0));
        vec4 c1 = sampleSlide(uTexTarget, uv - vec2(uSlideDir * (1.0 - t) * 0.28, 0.0));
        return mix(c0, c1, t);
      }

      float lumOf(vec4 c) {
        return dot(c.rgb, vec3(0.299, 0.587, 0.114)) * c.a;
      }

      // Hexagonal grid helper returning local offset from nearest hex center and hex UV
      vec4 hexGrid(vec2 p) {
        vec2 r = vec2(1.0, 1.7320508);
        vec2 h = r * 0.5;
        vec2 a = mod(p, r) - h;
        vec2 b = mod(p - h, r) - h;
        vec2 gv = dot(a, a) < dot(b, b) ? a : b;
        vec2 id = p - gv;
        return vec4(gv, id);
      }

      void main() {
        vec2 uv = vUv;
        vec4 tex = samplePortrait(uv);
        if (tex.a < 0.04) discard;

        // Smooth macro-normal from wide soft samples (avoids harsh eyebrow/beard edge artifacts)
        vec2 eps = vec2(0.024, 0.028);
        float lL = lumOf(samplePortrait(uv - vec2(eps.x, 0.0)));
        float lR = lumOf(samplePortrait(uv + vec2(eps.x, 0.0)));
        float lD = lumOf(samplePortrait(uv - vec2(0.0, eps.y)));
        float lU = lumOf(samplePortrait(uv + vec2(0.0, eps.y)));
        vec3 normal = normalize(vec3((lL - lR) * 0.85, (lD - lU) * 0.85, 0.85));

        // Volumetric Spotlight Key/Rim Light matching the beam coming from bottom-left (-10, -3.5)
        vec3 lightDir = normalize(vec3(-0.82, -0.26, 0.50));
        float diffuse = max(0.0, dot(normal, lightDir));
        float sideFalloff = smoothstep(0.85, 0.15, uv.x);
        float rim = pow(max(0.0, 1.0 - max(0.0, normal.z)), 2.0) * sideFalloff;

        // Sweeping diagonal light beam across the portrait
        float beamCoord = uv.y * 0.85 + uv.x * 0.45;
        float beamDist = (beamCoord - uWaveY) / 0.14;
        float lightBeam = exp(-beamDist * beamDist) * uWaveActive;

        float baseLum = pow(lumOf(tex), 1.08);
        float lit = clamp(baseLum * 0.68 + diffuse * 0.34 + rim * 0.3 + lightBeam * 0.42, 0.0, 1.0);

        // Fine Hexagonal Halftone Stipple Pattern
        vec2 aspectUv = uv * uGridScale;
        vec4 hx = hexGrid(aspectUv);
        float distToDot = length(hx.xy);

        // Soft bottom fade
        float bottomFade = smoothstep(0.0, 0.28, uv.y);
        float dotRadius = mix(0.08, 0.43, lit);
        float dotMask = smoothstep(dotRadius + 0.12, dotRadius - 0.12, distToDot);

        // Blend cool volumetric blue shadows with warm spotlight ivory highlights
        vec3 shadowBlue = vec3(0.24, 0.48, 0.78);
        vec3 baseTint = vec3(0.68, 0.79, 0.94);
        vec3 warmBeamTint = vec3(1.0, 0.92, 0.76);
        vec3 waveTint = vec3(0.86, 0.96, 1.0);

        vec3 color = mix(shadowBlue, baseTint, smoothstep(0.1, 0.6, lit));
        color = mix(color, warmBeamTint, clamp(diffuse * 0.55 + rim * 0.65, 0.0, 0.85));
        color = mix(color, waveTint, lightBeam * 0.75);

        float alpha = dotMask * (0.14 + lit * 0.78) * bottomFade * tex.a;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(color, min(1.0, alpha));
      }
    `,
  });

  const portraitMesh = new THREE.Mesh(portraitGeo, portraitMat);
  portraitMesh.position.set(portraitX, -0.05, 0);
  scene.add(portraitMesh);

  // Texture loading & caching
  const loader = new THREE.TextureLoader();
  const textureCache = new Map<string, THREE.Texture>();
  let currentLoadedIndex = -1;
  let morphProgress = 1;
  let disposed = false;

  const loadPortraitTexture = (url: string): Promise<THREE.Texture | null> =>
    new Promise((resolve) => {
      const cached = textureCache.get(url);
      if (cached) {
        resolve(cached);
        return;
      }
      loader.load(
        url,
        (tex) => {
          if (disposed) {
            tex.dispose();
            resolve(null);
            return;
          }
          tex.minFilter = THREE.LinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.wrapS = THREE.ClampToEdgeWrapping;
          tex.wrapT = THREE.ClampToEdgeWrapping;
          textureCache.set(url, tex);
          resolve(tex);
        },
        undefined,
        () => resolve(null),
      );
    });

  applyPortraitIndex = (index: number) => {
    if (disposed || photos.length === 0) return;
    const safeIdx = ((index % photos.length) + photos.length) % photos.length;
    if (safeIdx === currentLoadedIndex) return;
    const prevIdx = currentLoadedIndex;
    currentLoadedIndex = safeIdx;

    if (prevIdx >= 0) {
      const forward =
        (safeIdx - prevIdx + photos.length) % photos.length <=
        photos.length / 2;
      portraitUniforms.uSlideDir.value = (forward ? 1 : -1) * (isRtl ? -1 : 1);
    }

    const url = photos[safeIdx];
    if (!url) return;

    void loadPortraitTexture(url).then((tex) => {
      if (disposed || !tex || currentLoadedIndex !== safeIdx) return;
      const prevTex = portraitUniforms.uTexTarget.value;
      if (prevTex === fallbackTex) {
        portraitUniforms.uTexStart.value = tex;
        portraitUniforms.uTexTarget.value = tex;
        morphProgress = 1;
      } else {
        portraitUniforms.uTexStart.value = prevTex;
        portraitUniforms.uTexTarget.value = tex;
        morphProgress = 0;
      }
      portraitUniforms.uMorph.value = morphProgress;
    });
  };

  applyPortraitIndex(activeIndex);
  for (const url of photos) {
    void loadPortraitTexture(url);
  }

  // Pointer tracking
  const targetPointer = new THREE.Vector2(99, 99);
  const targetTilt = new THREE.Vector2(0, 0);

  let isVisible = true;
  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      isVisible = entries[0]?.isIntersecting ?? true;
    },
    { threshold: 0.01 },
  );
  intersectionObserver.observe(host);

  const handlePointerMove = (event: PointerEvent): void => {
    if (!isActive || !isVisible) return;
    const rect = host.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((event.clientY - rect.top) / rect.height) * 2 - 1);
    targetPointer.set(nx * 2.1 - portraitX, ny * 1.55);
    targetTilt.set(nx, ny);
  };

  const handlePointerLeave = (): void => {
    targetPointer.set(99, 99);
    targetTilt.set(0, 0);
  };

  window.addEventListener("pointermove", handlePointerMove, { passive: true });
  window.addEventListener("pointerleave", handlePointerLeave, {
    passive: true,
  });

  // Resize handling
  const updateSize = (): void => {
    const w = Math.max(1, host.clientWidth);
    const h = Math.max(1, host.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    const pr = renderer.getPixelRatio();
    rainMat.uniforms.uPixelRatio.value = pr;
  };
  updateSize();
  const resizeObserver = new ResizeObserver(updateSize);
  resizeObserver.observe(host);

  // Render loop
  let rafId = 0;
  let lastTime = performance.now();

  const tick = (now: number): void => {
    rafId = window.requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (!isActive || !isVisible) return;

    portraitUniforms.uTime.value += dt;
    if (morphProgress < 1) {
      morphProgress = Math.min(1, morphProgress + dt * 3.2);
      portraitUniforms.uMorph.value = morphProgress;
    }

    // Periodic diagonal light beam sweeping across the face every 4.2s
    const cycle = portraitUniforms.uTime.value % 4.2;
    if (cycle < 2.2) {
      const p = cycle / 2.2;
      portraitUniforms.uWaveY.value = -0.25 + p * 1.85;
      portraitUniforms.uWaveActive.value = Math.sin(p * Math.PI);
    } else {
      portraitUniforms.uWaveActive.value = 0;
    }

    portraitUniforms.uPointer.value.lerp(targetPointer, 0.1);
    portraitUniforms.uTilt.value.lerp(targetTilt, 0.08);
    camera.position.x = -portraitUniforms.uTilt.value.x * 0.16;
    camera.position.y = -portraitUniforms.uTilt.value.y * 0.1;
    camera.lookAt(0, 0, 0);

    // Update digital rain
    const rainAttr = rainGeo.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < rainCount; i += 1) {
      let y = rainPos[i * 3 + 1] - rainSpeed[i] * dt;
      if (y < -3.2) y = 3.2;
      rainPos[i * 3 + 1] = y;
    }
    rainAttr.needsUpdate = true;

    renderer.render(scene, camera);
  };

  rafId = window.requestAnimationFrame(tick);

  return () => {
    disposed = true;
    window.cancelAnimationFrame(rafId);
    window.removeEventListener("pointermove", handlePointerMove);
    window.removeEventListener("pointerleave", handlePointerLeave);
    intersectionObserver.disconnect();
    resizeObserver.disconnect();
    rainGeo.dispose();
    rainMat.dispose();
    portraitGeo.dispose();
    portraitMat.dispose();
    fallbackTex.dispose();
    for (const tex of textureCache.values()) {
      tex.dispose();
    }
    renderer.dispose();
    renderer.domElement.remove();
  };
});
</script>

<div class="team-particle-portrait" bind:this={host} aria-hidden="true">
	{#if (reduceMotion || webglFailed) && photos[activeIndex]}
		<img
			class="team-particle-fallback"
			src={photos[activeIndex]}
			alt=""
			decoding="async"
		/>
	{/if}
</div>

<style>
	.team-particle-portrait {
		position: absolute;
		inset: 0;
		z-index: 1;
		overflow: hidden;
		pointer-events: none;
	}

	.team-particle-portrait :global(canvas) {
		display: block;
		width: 100%;
		height: 100%;
	}

	.team-particle-fallback {
		position: absolute;
		inset-block-start: 50%;
		inset-inline-start: 50%;
		width: min(56vh, 38rem);
		height: min(68vh, 46rem);
		transform: translate(-50%, -50%);
		object-fit: cover;
		filter: grayscale(1) contrast(1.25) brightness(0.78);
		mask-image: radial-gradient(ellipse 68% 72% at 50% 45%, #000 45%, transparent 100%);
		opacity: 0.72;
	}
</style>
