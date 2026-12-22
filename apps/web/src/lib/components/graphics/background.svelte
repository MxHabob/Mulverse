<script lang="ts">
import { onMount } from "svelte";
import type { Uniform as UniformType, WebGLRenderer } from "three";
import { prefersReducedMotion } from "@mulverse/ui";

let host: HTMLDivElement;

const vertexShader = `
		varying vec2 vUv;

		void main() {
			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
		}
	`;

const fragmentShader = `
		vec2 fade(vec2 t) {
			return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
		}

		vec4 permute(vec4 x) {
			return mod(((x * 34.0) + 1.0) * x, 289.0);
		}

		float cnoise2(vec2 point) {
			vec4 pi = floor(point.xyxy) + vec4(0.0, 0.0, 1.0, 1.0);
			vec4 pf = fract(point.xyxy) - vec4(0.0, 0.0, 1.0, 1.0);
			pi = mod(pi, 289.0);
			vec4 ix = pi.xzxz;
			vec4 iy = pi.yyww;
			vec4 fx = pf.xzxz;
			vec4 fy = pf.yyww;
			vec4 i = permute(permute(ix) + iy);
			vec4 gx = 2.0 * fract(i * 0.0243902439) - 1.0;
			vec4 gy = abs(gx) - 0.5;
			vec4 tx = floor(gx + 0.5);
			gx -= tx;
			vec2 g00 = vec2(gx.x, gy.x);
			vec2 g10 = vec2(gx.y, gy.y);
			vec2 g01 = vec2(gx.z, gy.z);
			vec2 g11 = vec2(gx.w, gy.w);
			vec4 norm = 1.79284291400159 - 0.85373472095314 *
				vec4(dot(g00, g00), dot(g01, g01), dot(g10, g10), dot(g11, g11));
			g00 *= norm.x;
			g01 *= norm.y;
			g10 *= norm.z;
			g11 *= norm.w;
			float n00 = dot(g00, vec2(fx.x, fy.x));
			float n10 = dot(g10, vec2(fx.y, fy.y));
			float n01 = dot(g01, vec2(fx.z, fy.z));
			float n11 = dot(g11, vec2(fx.w, fy.w));
			vec2 fadeXY = fade(pf.xy);
			vec2 nX = mix(vec2(n00, n01), vec2(n10, n11), fadeXY.x);
			return 2.3 * mix(nX.x, nX.y, fadeXY.y);
		}

		uniform vec3 uColor1;
		uniform vec3 uColor2;
		uniform vec3 uColor3;
		uniform vec3 uColorAccent;
		uniform vec2 uPlaneRes;
		uniform vec2 uMouse2D;
		uniform float uLinesBlur;
		uniform float uNoise;
		uniform float uOffsetX;
		uniform float uOffsetY;
		uniform float uLinesAmount;
		uniform float uBackgroundScale;
		uniform float uTime;
		varying vec2 vUv;

		float lines(vec2 uv, float offset) {
			float a = abs(0.5 * sin(uv.y * uLinesAmount) + offset * uLinesBlur);
			return smoothstep(0.0, uLinesBlur + offset * uLinesBlur, a);
		}

		float random(vec2 point) {
			vec2 k1 = vec2(23.14069263277926, 2.665144142690225);
			return fract(cos(dot(point, k1)) * 12345.6789);
		}

		vec3 fadeLine(vec2 uv, vec2 mouse, vec3 color1, vec3 color2, vec3 color3, vec3 colorAccent) {
			mouse = (mouse + 1.0) * 0.5;
			float n1 = cnoise2(uv + vec2(uTime * 0.03, -uTime * 0.02));
			float n2 = cnoise2(uv + uOffsetX * 20.0 + vec2(-uTime * 0.02, uTime * 0.025));
			float n3 = cnoise2(uv * 0.3 + uOffsetY * 10.0);
			float noise = mix(mix(n1, n2, mouse.x), n3, mouse.y);
			vec2 baseUv = vec2(noise + 2.05) * uBackgroundScale;
			float firstPattern = lines(baseUv, 0.1);
			float secondPattern = lines(baseUv, 0.2);
			vec3 baseColor = mix(color1, color2, firstPattern);
			vec3 layered = mix(baseColor, color3, secondPattern);
			float accentBand = smoothstep(0.68, 0.98, firstPattern * secondPattern) * 0.18;
			return mix(layered, colorAccent, accentBand);
		}

		void main() {
			vec2 uv = vUv;
			uv.y += uOffsetY;
			uv.x += uOffsetX;
			uv.x *= uPlaneRes.x / uPlaneRes.y;

			vec3 finalColor = fadeLine(uv, uMouse2D, uColor1, uColor2, uColor3, uColorAccent);
			vec2 noiseUv = vUv;
			noiseUv.y *= random(vec2(noiseUv.y, 0.5));
			finalColor += random(noiseUv) * uNoise;
			gl_FragColor = vec4(finalColor, 1.0);
		}
	`;

onMount(() => {
  let disposed = false;
  let disposeScene = (): void => {};
  const initialize = async (): Promise<void> => {
    if (disposed || prefersReducedMotion()) return;

    const {
      Camera,
      Mesh,
      PlaneGeometry,
      Scene,
      ShaderMaterial,
      Uniform,
      Vector2,
      WebGLRenderer,
    } = await import("three");
    const { readCssColor } = await import("../../graphics/read-css-color.js");
    if (disposed) return;

    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({
        antialias: false,
        stencil: false,
        depth: false,
        powerPreference: "low-power",
      });
    } catch (error) {
      console.error(
        "[Background] WebGL is unavailable; the CSS background remains visible.",
        error,
      );
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1));
    const initialBounds = host.getBoundingClientRect();
    renderer.setSize(initialBounds.width, initialBounds.height, false);
    renderer.domElement.setAttribute("aria-hidden", "true");
    host.append(renderer.domElement);

    const scene = new Scene();
    const camera = new Camera();
    const geometry = new PlaneGeometry(2, 2);
    const uniforms = {
      uTime: new Uniform(0),
      uColor1: new Uniform(readCssColor("--effect-wave-primary")),
      uColor2: new Uniform(readCssColor("--effect-wave-secondary")),
      uColor3: new Uniform(readCssColor("--effect-wave-tertiary")),
      uColorAccent: new Uniform(readCssColor("--effect-wave-accent")),
      uPlaneRes: new Uniform(
        new Vector2(initialBounds.width, initialBounds.height),
      ),
      uMouse2D: new Uniform(new Vector2(1, 1)),
      uLinesBlur: new Uniform(0.49),
      uNoise: new Uniform(0.02),
      uOffsetX: new Uniform(0.34),
      uOffsetY: new Uniform(0),
      uLinesAmount: new Uniform(5),
      uBackgroundScale: new Uniform(3),
    };
    const material = new ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    const mesh = new Mesh(geometry, material);
    scene.add(mesh);

    let offsetXIncreasing = true;
    let offsetYIncreasing = true;
    let frame = 0;
    let lastFrame = performance.now();

    const updateOffset = (
      uniform: UniformType<number>,
      increasing: boolean,
    ): boolean => {
      if (uniform.value >= 5 && increasing) increasing = false;
      else if (uniform.value <= 0.1 && !increasing) increasing = true;
      uniform.value += increasing ? 0.00005 : -0.00005;
      return increasing;
    };
    const render = (now: number): void => {
      frame = 0;
      if (disposed || document.hidden) return;
      const delta = Math.min((now - lastFrame) / 1000, 0.05);
      lastFrame = now;
      uniforms.uTime.value += delta * 0.001;
      offsetXIncreasing = updateOffset(uniforms.uOffsetX, offsetXIncreasing);
      offsetYIncreasing = updateOffset(uniforms.uOffsetY, offsetYIncreasing);
      renderer.render(scene, camera);
      frame = requestAnimationFrame(render);
    };
    const resize = (): void => {
      if (disposed) return;
      const { width, height } = host.getBoundingClientRect();
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      uniforms.uPlaneRes.value.set(width, height);
      if (!frame && !document.hidden) frame = requestAnimationFrame(render);
    };
    const onVisibilityChange = (): void => {
      if (document.hidden && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else if (!document.hidden && !frame) {
        lastFrame = performance.now();
        frame = requestAnimationFrame(render);
      }
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    const themeObserver = new MutationObserver(() => {
      uniforms.uColor1.value.copy(readCssColor("--effect-wave-primary"));
      uniforms.uColor2.value.copy(readCssColor("--effect-wave-secondary"));
      uniforms.uColor3.value.copy(readCssColor("--effect-wave-tertiary"));
      uniforms.uColorAccent.value.copy(readCssColor("--effect-wave-accent"));
      if (!frame && !document.hidden) frame = requestAnimationFrame(render);
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    document.addEventListener("visibilitychange", onVisibilityChange);
    resize();
    frame = requestAnimationFrame(render);

    disposeScene = () => {
      if (frame) cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      themeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  };

  void initialize().catch((error: unknown) => {
    if (!disposed)
      console.error(
        "[Background] Unable to initialize the WebGL scene.",
        error,
      );
  });

  return () => {
    disposed = true;
    disposeScene();
  };
});
</script>

<div bind:this={host} class="background-field" aria-hidden="true"></div>

<style>
	.background-field {
		position: fixed;
		z-index: var(--z-index-background);
		inset: 0;
		overflow: hidden;
		pointer-events: none;
	}

	.background-field :global(canvas) {
		display: block;
		width: 100%;
		height: 100%;
	}
</style>
