<script lang="ts">
import { onMount } from "svelte";
import type {
  PixelFormat,
  ShaderMaterial as ShaderMaterialType,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";
import { prefersReducedMotion } from "@mulverse/ui";

const shaders = {
  vertex: `
			varying vec2 vUv;
			varying vec2 vL;
			varying vec2 vR;
			varying vec2 vT;
			varying vec2 vB;
			uniform vec2 texelSize;

			void main() {
				vUv = uv;
				vL = vUv - vec2(texelSize.x, 0.0);
				vR = vUv + vec2(texelSize.x, 0.0);
				vT = vUv + vec2(0.0, texelSize.y);
				vB = vUv - vec2(0.0, texelSize.y);
				gl_Position = vec4(position, 1.0);
			}
		`,
  splat: `
			varying vec2 vUv;
			uniform sampler2D uTarget;
			uniform float aspectRatio;
			uniform vec3 uColor;
			uniform vec2 uPointer;
			uniform float uRadius;

			void main() {
				vec2 p = vUv - uPointer;
				p.x *= aspectRatio;
				vec3 splat = exp(-dot(p, p) / uRadius) * uColor;
				vec3 base = texture2D(uTarget, vUv).xyz;
				gl_FragColor = vec4(base + splat, 1.0);
			}
		`,
  advection: `
			precision highp float;
			varying vec2 vUv;
			uniform sampler2D uVelocity;
			uniform sampler2D uSource;
			uniform vec2 texelSize;
			uniform float dt;
			uniform float uDissipation;

			void main() {
				vec2 coord = vUv - dt * texture2D(uVelocity, vUv).xy * texelSize;
				gl_FragColor = uDissipation * texture2D(uSource, coord);
				gl_FragColor.a = 1.0;
			}
		`,
  clear: `
			varying vec2 vUv;
			uniform sampler2D uTexture;
			uniform float uClearValue;

			void main() {
				gl_FragColor = uClearValue * texture2D(uTexture, vUv);
			}
		`,
  curl: `
			precision highp float;
			varying vec2 vUv;
			varying vec2 vL;
			varying vec2 vR;
			varying vec2 vT;
			varying vec2 vB;
			uniform sampler2D uVelocity;

			void main() {
				float L = texture2D(uVelocity, vL).y;
				float R = texture2D(uVelocity, vR).y;
				float T = texture2D(uVelocity, vT).x;
				float B = texture2D(uVelocity, vB).x;
				gl_FragColor = vec4(R - L - T + B, 0.0, 0.0, 1.0);
			}
		`,
  divergence: `
			precision highp float;
			varying vec2 vUv;
			varying vec2 vL;
			varying vec2 vR;
			varying vec2 vT;
			varying vec2 vB;
			uniform sampler2D uVelocity;

			void main() {
				float L = texture2D(uVelocity, vL).x;
				float R = texture2D(uVelocity, vR).x;
				float T = texture2D(uVelocity, vT).y;
				float B = texture2D(uVelocity, vB).y;
				vec2 C = texture2D(uVelocity, vUv).xy;
				if (vL.x < 0.0) L = -C.x;
				if (vR.x > 1.0) R = -C.x;
				if (vT.y > 1.0) T = -C.y;
				if (vB.y < 0.0) B = -C.y;
				gl_FragColor = vec4(0.5 * (R - L + T - B), 0.0, 0.0, 1.0);
			}
		`,
  pressure: `
			precision highp float;
			varying vec2 vUv;
			varying vec2 vL;
			varying vec2 vR;
			varying vec2 vT;
			varying vec2 vB;
			uniform sampler2D uPressure;
			uniform sampler2D uDivergence;

			void main() {
				float L = texture2D(uPressure, vL).x;
				float R = texture2D(uPressure, vR).x;
				float T = texture2D(uPressure, vT).x;
				float B = texture2D(uPressure, vB).x;
				float divergence = texture2D(uDivergence, vUv).x;
				gl_FragColor = vec4((L + R + B + T - divergence) * 0.25, 0.0, 0.0, 1.0);
			}
		`,
  gradientSubstract: `
			precision highp float;
			varying vec2 vUv;
			varying vec2 vL;
			varying vec2 vR;
			varying vec2 vT;
			varying vec2 vB;
			uniform sampler2D uPressure;
			uniform sampler2D uVelocity;

			void main() {
				float L = texture2D(uPressure, vL).x;
				float R = texture2D(uPressure, vR).x;
				float T = texture2D(uPressure, vT).x;
				float B = texture2D(uPressure, vB).x;
				vec2 velocity = texture2D(uVelocity, vUv).xy;
				velocity -= vec2(R - L, T - B);
				gl_FragColor = vec4(velocity, 0.0, 1.0);
			}
		`,
  vorticity: `
			precision highp float;
			varying vec2 vUv;
			varying vec2 vL;
			varying vec2 vR;
			varying vec2 vT;
			varying vec2 vB;
			uniform sampler2D uVelocity;
			uniform sampler2D uCurl;
			uniform float uCurlValue;
			uniform float dt;

			void main() {
				float L = texture2D(uCurl, vL).x;
				float R = texture2D(uCurl, vR).x;
				float T = texture2D(uCurl, vT).x;
				float B = texture2D(uCurl, vB).x;
				float C = texture2D(uCurl, vUv).x;
				vec2 force = vec2(abs(T) - abs(B), abs(R) - abs(L)) * 0.5;
				force /= length(force) + 1.0;
				force *= uCurlValue * C;
				force.y *= -1.0;
				vec2 velocity = texture2D(uVelocity, vUv).xy;
				gl_FragColor = vec4(velocity + force * dt, 0.0, 1.0);
			}
		`,
  post: `
			varying vec2 vUv;
			uniform sampler2D tFluid;
			uniform vec3 uPostColor;
			uniform vec3 uBackgroundColor;
			uniform float uIntensity;

			void main() {
				vec3 fluidColor = texture2D(tFluid, vUv).rgb;
				float intensity = clamp(length(fluidColor) * uIntensity, 0.0, 1.0);
				vec3 selectedColor = uPostColor * min(length(fluidColor), 1.0);
				vec3 color = mix(uBackgroundColor, selectedColor, intensity);
				gl_FragColor = vec4(color * intensity, intensity);
			}
		`,
} as const;

type Target = WebGLRenderTarget;
type DoubleTarget = { read: Target; write: Target; swap: () => void };
type Splat = {
  mouseX: number;
  mouseY: number;
  velocityX: number;
  velocityY: number;
};

type Props = {
  paused?: boolean;
};

let { paused = false }: Props = $props();
let host: HTMLDivElement;

onMount(() => {
  if (prefersReducedMotion()) return;
  const navConnection = (
    navigator as Navigator & { connection?: { saveData?: boolean } }
  ).connection;
  const isTouchOnly = window.matchMedia(
    "(hover: none) and (pointer: coarse)",
  ).matches;
  if (isTouchOnly || navConnection?.saveData) return;

  let disposed = false;
  let started = false;
  let disposeScene = (): void => {};
  const initialize = async (firstEvent?: PointerEvent): Promise<void> => {
    if (disposed || started || prefersReducedMotion()) return;
    started = true;
    const {
      Camera,
      Color,
      HalfFloatType,
      LinearFilter,
      Mesh,
      PlaneGeometry,
      RGBAFormat,
      RGFormat,
      RedFormat,
      Scene,
      ShaderMaterial,
      Texture,
      Uniform,
      Vector2,
      Vector3,
      WebGLRenderer,
      WebGLRenderTarget,
    } = await import("three");
    const { readCssColor } = await import("../../graphics/read-css-color.js");
    if (disposed || prefersReducedMotion()) return;

    const isMobile = window.innerWidth < 812;
    const fluidColorRgb = readCssColor("--effect-fluid-color");
    const fluidBackgroundRgb = readCssColor("--effect-fluid-background");
    const fluidColor = new Color(
      fluidColorRgb.x,
      fluidColorRgb.y,
      fluidColorRgb.z,
    );
    const fluidBackground = new Color(
      fluidBackgroundRgb.x,
      fluidBackgroundRgb.y,
      fluidBackgroundRgb.z,
    );
    const dyeResolution = isMobile ? 64 : 256;
    const simulationResolution = isMobile ? 16 : 50;
    const densityDissipation = isMobile ? 0.945 : 0.955;
    const force = 1;
    const swirl = 3;
    const pressure = 0;
    const radius = isMobile ? 0.105 : 0.13;
    const pointerEvents: Splat[] = [];
    const previousPointer = new Vector2();
    const geometry = new PlaneGeometry(2, 2);
    let hasMoved = false;
    let lastPointerAt = 0;
    let frame = 0;

    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({
        antialias: false,
        alpha: true,
        premultipliedAlpha: false,
        stencil: false,
        depth: false,
        powerPreference: "low-power",
      });
    } catch (error) {
      console.error(
        "[FluidField] WebGL is unavailable; pointer effects remain disabled.",
        error,
      );
      return;
    }
    renderer.setPixelRatio(0.5);
    const initialBounds = host.getBoundingClientRect();
    renderer.setSize(initialBounds.width, initialBounds.height, false);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.id = "fluidCanvas";
    renderer.domElement.setAttribute("aria-hidden", "true");
    host.append(renderer.domElement);

    const target = (
      width: number,
      height: number,
      format: PixelFormat,
      filter: typeof LinearFilter,
    ): Target =>
      new WebGLRenderTarget(width, height, {
        type: HalfFloatType,
        format,
        minFilter: filter,
        magFilter: filter,
        depthBuffer: false,
        stencilBuffer: false,
      });
    const doubleTarget = (
      width: number,
      height: number,
      format: PixelFormat,
      filter: typeof LinearFilter,
    ): DoubleTarget => {
      const read = target(width, height, format, filter);
      const write = target(width, height, format, filter);
      return {
        read,
        write,
        swap() {
          const previous = this.read;
          this.read = this.write;
          this.write = previous;
        },
      };
    };

    const density = doubleTarget(
      dyeResolution,
      dyeResolution,
      RGBAFormat,
      LinearFilter,
    );
    const velocity = doubleTarget(
      simulationResolution,
      simulationResolution,
      RGFormat,
      LinearFilter,
    );
    const pressureTarget = doubleTarget(
      simulationResolution,
      simulationResolution,
      RedFormat,
      LinearFilter,
    );
    const divergence = target(
      simulationResolution,
      simulationResolution,
      RedFormat,
      LinearFilter,
    );
    const curl = target(
      simulationResolution,
      simulationResolution,
      RedFormat,
      LinearFilter,
    );
    const placeholderTexture = new Texture();
    const simulationScene = new Scene();
    const simulationCamera = new Camera();
    const uniforms = {
      uVelocity: new Uniform(placeholderTexture),
      uSource: new Uniform(placeholderTexture),
      uTarget: new Uniform(placeholderTexture),
      uPressure: new Uniform(placeholderTexture),
      uDivergence: new Uniform(placeholderTexture),
      uCurl: new Uniform(placeholderTexture),
      uTexture: new Uniform(placeholderTexture),
      tFluid: new Uniform(density.read.texture),
      texelSize: new Uniform(new Vector2()),
      uColor: new Uniform(new Vector3()),
      uPostColor: new Uniform(fluidColor),
      uPointer: new Uniform(new Vector2()),
      uRadius: new Uniform(radius / 100),
      aspectRatio: new Uniform(initialBounds.width / initialBounds.height),
      uClearValue: new Uniform(pressure),
      uCurlValue: new Uniform(1),
      dt: new Uniform(0.016),
      uDissipation: new Uniform(1),
      uIntensity: new Uniform(0.026),
      uBackgroundColor: new Uniform(fluidBackground),
    };

    const createMaterial = (fragmentShader: string): ShaderMaterialType =>
      new ShaderMaterial({
        uniforms,
        vertexShader: shaders.vertex,
        fragmentShader,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
      });
    const materials = {
      splat: createMaterial(shaders.splat),
      advection: createMaterial(shaders.advection),
      clear: createMaterial(shaders.clear),
      curl: createMaterial(shaders.curl),
      divergence: createMaterial(shaders.divergence),
      pressure: createMaterial(shaders.pressure),
      gradientSubstract: createMaterial(shaders.gradientSubstract),
      vorticity: createMaterial(shaders.vorticity),
      post: createMaterial(shaders.post),
    };
    materials.splat.uniforms.uColor.value.set(
      fluidColor.r,
      fluidColor.g,
      fluidColor.b,
    );
    materials.post.uniforms.tFluid.value = density.read.texture;

    const mesh = new Mesh(geometry, materials.post);
    simulationScene.add(mesh);
    const setTarget = (renderTarget: Target): void => {
      renderer.setRenderTarget(renderTarget);
      renderer.clear();
      renderer.render(simulationScene, simulationCamera);
    };
    const setMaterial = (name: keyof typeof materials): void => {
      mesh.material = materials[name];
    };
    const drawDouble = (renderTarget: DoubleTarget): void => {
      setTarget(renderTarget.write);
      renderTarget.swap();
    };
    const onPointerMove = (event: PointerEvent): void => {
      if (event.pointerType === "touch" || document.hidden || paused) return;
      const clientX = event.clientX || 0;
      const clientY = event.clientY || 0;
      const bounds = host.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const deltaX = clientX - previousPointer.x;
      const deltaY = clientY - previousPointer.y;
      if (!hasMoved) {
        hasMoved = true;
        previousPointer.set(clientX, clientY);
        return;
      }

      previousPointer.set(clientX, clientY);
      pointerEvents.push({
        mouseX: (clientX - bounds.left) / bounds.width,
        mouseY: 1 - (clientY - bounds.top) / bounds.height,
        velocityX: deltaX * force,
        velocityY: -deltaY * force,
      });
      lastPointerAt = performance.now();
      if (!frame) frame = requestAnimationFrame(renderFrame);
    };
    const resize = (): void => {
      const { width, height } = host.getBoundingClientRect();
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      uniforms.aspectRatio.value = width / height;
      uniforms.texelSize.value.set(
        1 / (simulationResolution * (width / (height + 400))),
        1 / simulationResolution,
      );
      if (!frame) frame = requestAnimationFrame(renderFrame);
    };
    const renderFrame = (): void => {
      frame = 0;
      if (disposed) return;

      while (pointerEvents.length) {
        const splat = pointerEvents.pop();
        if (!splat) continue;
        setMaterial("splat");
        uniforms.uTarget.value = velocity.read.texture;
        uniforms.uPointer.value.set(splat.mouseX, splat.mouseY);
        uniforms.uColor.value.set(splat.velocityX, splat.velocityY, 10);
        setTarget(velocity.write);
        velocity.swap();
        uniforms.uTarget.value = density.read.texture;
        setTarget(density.write);
        density.swap();
      }

      setMaterial("curl");
      uniforms.uVelocity.value = velocity.read.texture;
      setTarget(curl);

      setMaterial("vorticity");
      uniforms.uVelocity.value = velocity.read.texture;
      uniforms.uCurl.value = curl.texture;
      uniforms.uCurlValue.value = 1;
      drawDouble(velocity);

      setMaterial("divergence");
      uniforms.uVelocity.value = velocity.read.texture;
      setTarget(divergence);

      setMaterial("clear");
      uniforms.uTexture.value = pressureTarget.read.texture;
      uniforms.uClearValue.value = pressure;
      drawDouble(pressureTarget);

      setMaterial("pressure");
      uniforms.uDivergence.value = divergence.texture;
      for (let index = 0; index < swirl; index++) {
        uniforms.uPressure.value = pressureTarget.read.texture;
        drawDouble(pressureTarget);
      }

      setMaterial("gradientSubstract");
      uniforms.uPressure.value = pressureTarget.read.texture;
      uniforms.uVelocity.value = velocity.read.texture;
      drawDouble(velocity);

      setMaterial("advection");
      uniforms.uVelocity.value = velocity.read.texture;
      uniforms.uSource.value = velocity.read.texture;
      uniforms.uDissipation.value = 0.93;
      drawDouble(velocity);

      uniforms.uSource.value = density.read.texture;
      uniforms.uDissipation.value = densityDissipation;
      drawDouble(density);

      setMaterial("post");
      uniforms.tFluid.value = density.read.texture;
      renderer.setRenderTarget(null);
      renderer.clear();
      renderer.render(simulationScene, simulationCamera);

      if (
        !paused &&
        !document.hidden &&
        performance.now() - lastPointerAt < 2600
      ) {
        frame = requestAnimationFrame(renderFrame);
      } else {
        frame = 0;
      }
    };

    const onVisibilityChange = (): void => {
      if (document.hidden && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else if (
        !document.hidden &&
        !paused &&
        performance.now() - lastPointerAt < 2600 &&
        !frame
      ) {
        frame = requestAnimationFrame(renderFrame);
      }
    };

    const syncThemeColors = (): void => {
      const nextFluidRgb = readCssColor("--effect-fluid-color");
      const nextBgRgb = readCssColor("--effect-fluid-background");
      uniforms.uPostColor.value.setRGB(
        nextFluidRgb.x,
        nextFluidRgb.y,
        nextFluidRgb.z,
      );
      uniforms.uBackgroundColor.value.setRGB(
        nextBgRgb.x,
        nextBgRgb.y,
        nextBgRgb.z,
      );
    };

    const themeObserver = new MutationObserver(syncThemeColors);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);
    resize();
    if (firstEvent) {
      onPointerMove(firstEvent);
    }

    disposeScene = () => {
      if (frame) cancelAnimationFrame(frame);
      themeObserver.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      geometry.dispose();
      placeholderTexture.dispose();
      for (const material of Object.values(materials)) material.dispose();
      density.read.dispose();
      density.write.dispose();
      velocity.read.dispose();
      velocity.write.dispose();
      pressureTarget.read.dispose();
      pressureTarget.write.dispose();
      divergence.dispose();
      curl.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  };
  const onFirstPointerMove = (event: PointerEvent): void => {
    if (event.pointerType === "touch" || document.hidden || paused) return;
    window.removeEventListener("pointermove", onFirstPointerMove);
    void initialize(event).catch((error: unknown) => {
      if (!disposed)
        console.error(
          "[FluidField] Unable to initialize the WebGL scene.",
          error,
        );
    });
  };
  window.addEventListener("pointermove", onFirstPointerMove, { passive: true });
  return () => {
    disposed = true;
    window.removeEventListener("pointermove", onFirstPointerMove);
    disposeScene();
  };
});
</script>

<div class="fluid-field" data-paused={paused ? 'true' : undefined} bind:this={host} aria-hidden="true"></div>

<style>
	.fluid-field {
		position: fixed;
		z-index: var(--z-index-fluid);
		inset: 0;
		overflow: hidden;
		pointer-events: none;
		mix-blend-mode: difference;
		transition: opacity 200ms ease;
	}

	.fluid-field[data-paused='true'] {
		opacity: 0;
	}

	.fluid-field :global(canvas) {
		display: block;
		width: 100%;
		height: 100%;
		pointer-events: none;
	}
</style>
