<script lang="ts">
import { prefersReducedMotion } from "@mulverse/ui";
import { onMount } from "svelte";
import type {
  ShaderMaterial as ShaderMaterialType,
  Texture as TextureType,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";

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
    uniform float uIntensity;

    void main() {
      vec3 fluidColor = texture2D(tFluid, vUv).rgb;
      float intensity = clamp(length(fluidColor) * uIntensity, 0.0, 1.0);
      gl_FragColor = vec4(uPostColor * intensity, intensity);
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

let host: HTMLDivElement;

onMount(() => {
  if (prefersReducedMotion()) return;
  let disposed = false;
  let disposeScene = (): void => {};

  const initialize = async (): Promise<void> => {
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
      Uniform,
      Vector2,
      Vector3,
      WebGLRenderer,
      WebGLRenderTarget,
    } = await import("three");
    if (disposed || prefersReducedMotion()) return;

    const isMobile = window.innerWidth < 812;
    const dyeResolution = isMobile ? 64 : 256;
    const simulationResolution = isMobile ? 16 : 64;
    const densityDissipation = isMobile ? 0.955 : 0.965;
    const force = 1;
    const swirl = 3;
    const radius = isMobile ? 0.11 : 0.15;
    const pointerEvents: Splat[] = [];
    const previousPointer = new Vector2();
    const geometry = new PlaneGeometry(2, 2);
    let hasMoved = false;
    let lastPointerAt = 0;
    let frame = 0;

    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({
        alpha: true,
        antialias: false,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);
    renderer.autoClear = false;
    host.append(renderer.domElement);

    const simulationScene = new Scene();
    const simulationCamera = new Camera();
    const initialBounds = host.getBoundingClientRect();
    const supportsHalfFloat =
      renderer.capabilities.isWebGL2 ||
      renderer.extensions.has("OES_texture_half_float");
    const textureType = supportsHalfFloat ? HalfFloatType : undefined;

    const createTarget = (
      width: number,
      height: number,
      format: typeof RGBAFormat | typeof RGFormat | typeof RedFormat,
    ): Target =>
      new WebGLRenderTarget(width, height, {
        format,
        type: textureType,
        minFilter: LinearFilter,
        magFilter: LinearFilter,
        depthBuffer: false,
        stencilBuffer: false,
      });

    const createDoubleTarget = (
      width: number,
      height: number,
      format: typeof RGBAFormat | typeof RGFormat | typeof RedFormat,
    ): DoubleTarget => {
      let read = createTarget(width, height, format);
      let write = createTarget(width, height, format);
      return {
        get read() {
          return read;
        },
        get write() {
          return write;
        },
        swap() {
          [read, write] = [write, read];
        },
      };
    };

    const density = createDoubleTarget(
      dyeResolution,
      dyeResolution,
      RGBAFormat,
    );
    const velocity = createDoubleTarget(
      simulationResolution,
      simulationResolution,
      RGFormat,
    );
    const divergence = createTarget(
      simulationResolution,
      simulationResolution,
      RedFormat,
    );
    const curl = createTarget(
      simulationResolution,
      simulationResolution,
      RedFormat,
    );
    const pressureTarget = createDoubleTarget(
      simulationResolution,
      simulationResolution,
      RedFormat,
    );

    const uniforms = {
      uTarget: new Uniform<TextureType | null>(null),
      uVelocity: new Uniform<TextureType | null>(null),
      uSource: new Uniform<TextureType | null>(null),
      uTexture: new Uniform<TextureType | null>(null),
      uCurl: new Uniform<TextureType | null>(null),
      uDivergence: new Uniform<TextureType | null>(null),
      uPressure: new Uniform<TextureType | null>(null),
      tFluid: new Uniform<TextureType | null>(null),
      texelSize: new Uniform(new Vector2()),
      uColor: new Uniform(new Vector3(1, 1, 1)),
      uPostColor: new Uniform(new Color(0xffffff)),
      uPointer: new Uniform(new Vector2()),
      uRadius: new Uniform(radius / 100),
      aspectRatio: new Uniform(
        Math.max(1, initialBounds.width) / Math.max(1, initialBounds.height),
      ),
      uClearValue: new Uniform(0),
      uCurlValue: new Uniform(1),
      dt: new Uniform(0.016),
      uDissipation: new Uniform(1),
      uIntensity: new Uniform(0.03),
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
      uniforms.uClearValue.value = 0;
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

      if (performance.now() - lastPointerAt < 2000) {
        frame = requestAnimationFrame(renderFrame);
      }
    };

    const onVisibilityChange = (): void => {
      if (document.hidden && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else if (
        !document.hidden &&
        performance.now() - lastPointerAt < 2000 &&
        !frame
      ) {
        frame = requestAnimationFrame(renderFrame);
      }
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);
    resize();

    disposeScene = () => {
      if (frame) cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      geometry.dispose();
      for (const material of Object.values(materials)) material.dispose();
      density.read.dispose();
      density.write.dispose();
      velocity.read.dispose();
      velocity.write.dispose();
      divergence.dispose();
      curl.dispose();
      pressureTarget.read.dispose();
      pressureTarget.write.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  };

  void initialize().catch((error: unknown) => {
    if (!disposed) {
      console.error(
        "[FluidCursor] Unable to initialize WebGL fluid trail.",
        error,
      );
    }
  });

  return () => {
    disposed = true;
    disposeScene();
  };
});
</script>

<div
  class="pointer-events-none fixed inset-0 z-[120] overflow-hidden mix-blend-difference [&_canvas]:block [&_canvas]:size-full [&_canvas]:pointer-events-none"
  bind:this={host}
  aria-hidden="true"
></div>
