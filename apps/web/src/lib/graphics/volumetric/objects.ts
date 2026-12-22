import * as THREE from "three";
import { MULVERSE_MARK } from "@mulverse/identity";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import {
  ascii_frag,
  ascii_vert,
  background_frag,
  background_vert,
  beam_frag,
  beam_vert,
  particles_frag,
  particles_vert,
} from "./shaders.js";

const FINGERS = ["thumb", "index", "middle", "ring", "pinky"] as const;
const FINGER_BONE_RE = /^(thumb|index|middle|ring|pinky)\.?(\d+)?$/;

export class Arm extends THREE.Group {
  mesh: THREE.Mesh | null = null;
  handBone: THREE.Bone | null = null;
  handBaseY = 0;
  fingerBones: Array<{
    bone: THREE.Bone;
    baseX: number;
    finger: number;
    segment: number;
  }> = [];

  static load(url: string): Promise<Arm> {
    return new Promise((resolve, reject) => {
      const loader = new GLTFLoader();
      const draco = new DRACOLoader();
      draco.setDecoderPath("https://www.gstatic.com/draco/v1/decoders/");
      loader.setDRACOLoader(draco);
      loader.load(
        url,
        (gltf) => {
          const root = gltf.scene;
          root.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              child.castShadow = true;
              child.receiveShadow = true;
            }
          });
          draco.dispose();
          resolve(new Arm(root));
        },
        undefined,
        (err) => {
          draco.dispose();
          reject(err);
        },
      );
    });
  }

  constructor(root: THREE.Object3D) {
    super();

    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    root.scale.setScalar(3.2 / Math.max(0.001, size.y));
    box.setFromObject(root);
    root.position.sub(box.getCenter(new THREE.Vector3()));

    root.traverse((child) => {
      if ((child as THREE.Mesh).isMesh && !this.mesh) {
        this.mesh = child as THREE.Mesh;
      }
      if ((child as THREE.Bone).isBone) {
        const bone = child as THREE.Bone;
        if (bone.name === "hand") {
          this.handBone = bone;
          this.handBaseY = bone.rotation.y;
          return;
        }
        const match = bone.name.match(FINGER_BONE_RE);
        if (!match) return;
        const fingerName = match[1] as (typeof FINGERS)[number];
        this.fingerBones.push({
          bone,
          baseX: bone.rotation.x,
          finger: FINGERS.indexOf(fingerName),
          segment: match[2] ? Number.parseInt(match[2], 10) : 0,
        });
      }
    });

    this.add(root);
  }

  update(elapsed: number): void {
    if (this.fingerBones.length) {
      const segmentRange: Array<[number, number]> = [
        [-0.05, 0.06],
        [-0.1, 0.05],
        [-0.2, 0.075],
        [0, 0.5],
      ];
      for (const { bone, baseX, finger, segment } of this.fingerBones) {
        const wave = Math.sin(elapsed * 2 + finger * 1.25 + segment * 0.15);
        const [min, max] = segmentRange[Math.min(segment, 3)] ?? [0, 0.5];
        bone.rotation.x =
          baseX + THREE.MathUtils.lerp(min, max, wave * 0.5 + 0.5) * 0.75;
      }
    }

    if (this.handBone) {
      this.handBone.rotation.y =
        this.handBaseY +
        Math.sin(elapsed * 2 - 1.2) * 0.05 +
        Math.sin(elapsed * 0.7) * 0.05;
    }
  }
}

const _forward = new THREE.Vector3();

export class BackgroundPlane {
  z: number;
  material: THREE.ShaderMaterial;
  mesh: THREE.Mesh;

  constructor(z = -4.4) {
    this.z = z;
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uColorTop: { value: new THREE.Color(0x020409) },
        uColorBottom: { value: new THREE.Color(0x18262e) },
      },
      vertexShader: background_vert,
      fragmentShader: background_frag,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.material);
  }

  update(camera: THREE.PerspectiveCamera): void {
    camera.getWorldDirection(_forward);
    const distance = (this.z - camera.position.z) / _forward.z;
    this.mesh.position
      .copy(camera.position)
      .addScaledVector(_forward, distance);
    this.mesh.quaternion.copy(camera.quaternion);

    const height =
      2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) * 0.5) * distance;
    this.mesh.scale.set(height * camera.aspect * 1.02, height * 1.02, 1);
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.material.dispose();
  }
}

const _direction = new THREE.Vector3();
const _right = new THREE.Vector3();
const _worldUp = new THREE.Vector3(0, 1, 0);

export class VolumetricBeam {
  light: THREE.SpotLight;
  bounds: THREE.Box3;
  material: THREE.ShaderMaterial;
  mesh: THREE.Mesh;

  constructor(spotLight: THREE.SpotLight, bounds: THREE.Box3) {
    this.light = spotLight;
    this.bounds = bounds;

    const direction = new THREE.Vector3()
      .subVectors(this.light.target.position, this.light.position)
      .normalize();
    const right = new THREE.Vector3()
      .crossVectors(direction, _worldUp)
      .normalize();
    const up = new THREE.Vector3().crossVectors(right, direction).normalize();

    const outer = this.light.angle;
    const inner = outer * (1.0 - this.light.penumbra);

    this.material = new THREE.ShaderMaterial({
      vertexShader: beam_vert,
      fragmentShader: beam_frag,
      defines: { STEPS: 16 },
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
      side: THREE.BackSide,
      uniforms: {
        uShadowMap: { value: null },
        uShadowMatrix: { value: this.light.shadow.matrix },
        uShadowReady: { value: false },
        uSceneDepth: { value: null },
        uDepthReady: { value: false },
        uResolution: { value: new THREE.Vector2(1, 1) },
        uCameraNear: { value: 0.1 },
        uCameraFar: { value: 100 },
        uCameraForward: { value: new THREE.Vector3(0, 0, -1) },
        uLightPosition: { value: this.light.position.clone() },
        uLightDirection: { value: direction },
        uBeamUp: { value: up },
        uBeamRight: { value: right },
        uCosInner: { value: Math.cos(inner) },
        uCosOuter: { value: Math.cos(outer) },
        uSinOuter: { value: Math.sin(outer) },
        uBoxMin: { value: this.bounds.min },
        uBoxMax: { value: this.bounds.max },
        uColorCore: { value: new THREE.Color(1, 1, 1) },
        uColorTop: { value: new THREE.Color(1, 0.737, 0.345) },
        uColorBottom: { value: new THREE.Color(0.063, 0.329, 0.549) },
        uCosHalo: { value: Math.cos(Math.min(outer * 2.4, 1.25)) },
        uHaloIntensity: { value: 0.35 },
        uShadowStrength: { value: 1.0 },
        uSmokeScale: { value: 1.5 },
        uSmokeStrength: { value: 1 },
        uSmokeRamp: { value: 3.0 },
        uIntensity: { value: 0.7 },
        uAttenuation: { value: 0.045 },
        uFalloff: { value: 0.125 },
        uTime: { value: 0 },
      },
    });

    const size = new THREE.Vector3().subVectors(bounds.max, bounds.min);
    const center = new THREE.Vector3()
      .addVectors(bounds.min, bounds.max)
      .multiplyScalar(0.5);

    const geometry = new THREE.BoxGeometry(size.x, size.y, size.z);
    this.mesh = new THREE.Mesh(geometry, this.material);
    this.mesh.position.copy(center);
    this.mesh.frustumCulled = false;
  }

  update(elapsed: number): void {
    const uniforms = this.material.uniforms;
    uniforms.uTime.value = elapsed;

    _direction
      .subVectors(this.light.target.position, this.light.position)
      .normalize();
    uniforms.uLightDirection.value.copy(_direction);
    _right.crossVectors(_direction, _worldUp).normalize();
    uniforms.uBeamRight.value.copy(_right);
    uniforms.uBeamUp.value.crossVectors(_right, _direction).normalize();
    uniforms.uLightPosition.value.copy(this.light.position);

    const outer = this.light.angle;
    uniforms.uCosOuter.value = Math.cos(outer);
    uniforms.uCosInner.value = Math.cos(outer * (1.0 - this.light.penumbra));
    uniforms.uSinOuter.value = Math.sin(outer);
    uniforms.uCosHalo.value = Math.cos(Math.min(outer * 2.4, 1.25));

    if (!uniforms.uShadowReady.value && this.light.shadow.map) {
      uniforms.uShadowMap.value = this.light.shadow.map.depthTexture;
      uniforms.uShadowReady.value = true;
    }
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.material.dispose();
  }
}

export class BeamParticles {
  material: THREE.ShaderMaterial;
  points: THREE.Points;

  constructor(
    beam: VolumetricBeam,
    count = 14,
    options: {
      length?: number;
      speed?: number;
      size?: number;
      intensity?: number;
      focusDistance?: number;
      focusRange?: number;
    } = {},
  ) {
    const {
      length = 18,
      speed = 0.6,
      size = 6,
      intensity = 0.1,
      focusDistance = 8.0,
      focusRange = 1.0,
    } = options;
    const beamUniforms = beam.material.uniforms;

    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 4);
    for (let i = 0; i < count * 4; i += 1) {
      seeds[i] = Math.random();
    }
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 4));

    this.material = new THREE.ShaderMaterial({
      vertexShader: particles_vert,
      fragmentShader: particles_frag,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
      uniforms: {
        uTime: beamUniforms.uTime,
        uLightPosition: beamUniforms.uLightPosition,
        uLightDirection: beamUniforms.uLightDirection,
        uBeamUp: beamUniforms.uBeamUp,
        uBeamRight: beamUniforms.uBeamRight,
        uSinOuter: beamUniforms.uSinOuter,
        uColorCore: beamUniforms.uColorCore,
        uColorTop: beamUniforms.uColorTop,
        uColorBottom: beamUniforms.uColorBottom,
        uShadowMap: beamUniforms.uShadowMap,
        uShadowMatrix: beamUniforms.uShadowMatrix,
        uShadowReady: beamUniforms.uShadowReady,
        uSceneDepth: beamUniforms.uSceneDepth,
        uDepthReady: beamUniforms.uDepthReady,
        uResolution: beamUniforms.uResolution,
        uCameraNear: beamUniforms.uCameraNear,
        uCameraFar: beamUniforms.uCameraFar,
        uLength: { value: length },
        uSpeed: { value: speed },
        uSize: { value: size },
        uIntensity: { value: intensity },
        uFocusDistance: { value: focusDistance },
        uFocusRange: { value: focusRange },
      },
    });

    this.points = new THREE.Points(geometry, this.material);
    this.points.frustumCulled = false;
  }

  dispose(): void {
    this.points.geometry.dispose();
    this.material.dispose();
  }
}

export class LightGradient {
  light: THREE.SpotLight;
  beamUniforms: Record<string, THREE.IUniform>;
  blueSpread: number;
  canvas: HTMLCanvasElement;
  texture: THREE.CanvasTexture;

  constructor(
    spotLight: THREE.SpotLight,
    beamUniforms: Record<string, THREE.IUniform>,
    { blueSpread = 2 } = {},
  ) {
    this.light = spotLight;
    this.beamUniforms = beamUniforms;
    this.blueSpread = blueSpread;

    this.canvas = document.createElement("canvas");
    this.canvas.width = 4;
    this.canvas.height = 256;

    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.light.map = this.texture;

    this.update();
  }

  update(): void {
    const core = this.beamUniforms.uColorCore.value as THREE.Color;
    const top = this.beamUniforms.uColorTop.value as THREE.Color;
    const bottom = this.beamUniforms.uColorBottom.value as THREE.Color;

    const { width, height } = this.canvas;
    const ctx = this.canvas.getContext("2d");
    if (!ctx) return;

    const color = new THREE.Color();
    const edge = new THREE.Color();

    for (let y = 0; y < height; y += 1) {
      const signedV = 1 - (2 * y) / (height - 1);
      const vertical = THREE.MathUtils.smoothstep(signedV, -1.1, 1.1);
      const coreMix = THREE.MathUtils.smoothstep(
        Math.abs(signedV),
        0.15,
        0.85,
      );

      edge.copy(bottom).lerp(top, vertical);
      color.copy(core).lerp(edge, coreMix);

      const bluePush =
        THREE.MathUtils.smoothstep(-signedV, 0.0, 0.9) * this.blueSpread;
      color.lerp(bottom, bluePush);

      ctx.fillStyle = color.getStyle();
      ctx.fillRect(0, y, width, 1);
    }

    this.texture.needsUpdate = true;
  }

  dispose(): void {
    this.texture.dispose();
  }
}

const GLYPHS = " .:-=+*#%@";

function createGlyphAtlas(cell = 64): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = cell * GLYPHS.length;
  canvas.height = cell;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#fff";
    ctx.font = `bold ${cell * 0.8}px monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < GLYPHS.length; i += 1) {
      ctx.fillText(GLYPHS[i] ?? " ", (i + 0.5) * cell, cell * 0.55);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  return texture;
}

export class FloatingObjects extends THREE.Group {
  cellSize: number;
  spinSpeed: number;
  floatSpeed: number;
  floatAmplitude: number;
  baseY = 0;
  morphHold: number;
  morphDuration: number;
  cycleIndex = -1;
  shapes: Array<{ positions: Float32Array; normals: Float32Array }>;
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  glowIntensity: number;
  glow: THREE.PointLight;
  private atlasTexture: THREE.CanvasTexture;

  constructor({
    size = 0.95,
    color = new THREE.Color(0xbfe3ff),
    spinSpeed = 1.15,
    floatSpeed = 1.5,
    floatAmplitude = 0.14,
    morphHold = 3,
    morphDuration = 0.75,
    glowIntensity = 1.8,
    glowDistance = 9,
    cellSize = 9,
  } = {}) {
    super();

    this.cellSize = cellSize;
    this.spinSpeed = spinSpeed;
    this.floatSpeed = floatSpeed;
    this.floatAmplitude = floatAmplitude;
    this.morphHold = morphHold;
    this.morphDuration = morphDuration;

    const sources = [
      this.createMulverseMarkGeometry(size),
      this.createOrbitalPolyGeometry(size),
    ];
    const nonIndexed = sources.map((g) => (g.index ? g.toNonIndexed() : g));
    const maxCount = Math.max(
      ...nonIndexed.map((g) => g.getAttribute("position").count),
    );
    this.shapes = nonIndexed.map((g) => this.padToCount(g, maxCount));
    for (const g of sources) g.dispose();
    for (const g of nonIndexed) g.dispose();

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.BufferAttribute(this.shapes[0].positions.slice(), 3),
    );
    geometry.setAttribute(
      "normal",
      new THREE.BufferAttribute(this.shapes[0].normals.slice(), 3),
    );
    geometry.setAttribute(
      "aTargetPosition",
      new THREE.BufferAttribute(this.shapes[1].positions.slice(), 3),
    );
    geometry.setAttribute(
      "aTargetNormal",
      new THREE.BufferAttribute(this.shapes[1].normals.slice(), 3),
    );
    geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), size * 2);

    this.atlasTexture = createGlyphAtlas();
    const material = new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.DoubleSide,
      uniforms: {
        uAtlas: { value: this.atlasTexture },
        uGlyphCount: { value: GLYPHS.length },
        uCellSize: {
          value: cellSize * Math.min(window.devicePixelRatio || 1, 2),
        },
        uColor: { value: new THREE.Color(color) },
        uLightPosition: { value: new THREE.Vector3(-10, -3.5, -1) },
        uTime: { value: 0 },
        uMorph: { value: 0 },
      },
      vertexShader: ascii_vert,
      fragmentShader: ascii_frag,
    });

    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.castShadow = false;
    this.add(this.mesh);

    this.glowIntensity = glowIntensity;
    this.glow = new THREE.PointLight(color, glowIntensity, glowDistance, 2);
    this.add(this.glow);
  }

  private createMulverseMarkGeometry(size: number): THREE.BufferGeometry {
    const loader = new SVGLoader();
    const svgData = loader.parse(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${MULVERSE_MARK.viewBox}"><path d="${MULVERSE_MARK.path}" /></svg>`,
    );
    const shapes = svgData.paths.flatMap((path) =>
      SVGLoader.createShapes(path),
    );
    const geometry = new THREE.ExtrudeGeometry(shapes, {
      depth: 52,
      curveSegments: 10,
      bevelEnabled: true,
      bevelThickness: 5,
      bevelSize: 4,
      bevelSegments: 2,
    });
    geometry.center();
    const normScale = (size * 1.65) / MULVERSE_MARK.height;
    geometry.scale(normScale, -normScale, normScale);
    geometry.computeVertexNormals();
    return geometry;
  }

  private createOrbitalPolyGeometry(size: number): THREE.BufferGeometry {
    const geometry = new THREE.IcosahedronGeometry(size * 0.65, 1);
    geometry.center();
    return geometry;
  }

  private padToCount(
    geometry: THREE.BufferGeometry,
    vertexCount: number,
  ): { positions: Float32Array; normals: Float32Array } {
    const pos = geometry.getAttribute("position").array as Float32Array;
    const nor = geometry.getAttribute("normal").array as Float32Array;
    const srcCount = pos.length / 3;

    const positions = new Float32Array(vertexCount * 3);
    const normals = new Float32Array(vertexCount * 3);
    positions.set(pos);
    normals.set(nor);

    for (let v = srcCount; v < vertexCount; v += 3) {
      const src = (v % srcCount) * 3;
      for (let i = 0; i < 3; i += 1) {
        const dst = (v + i) * 3;
        positions[dst] = pos[src] ?? 0;
        positions[dst + 1] = pos[src + 1] ?? 0;
        positions[dst + 2] = pos[src + 2] ?? 0;
        normals[dst] = nor[src] ?? 0;
        normals[dst + 1] = nor[src + 1] ?? 0;
        normals[dst + 2] = nor[src + 2] ?? 0;
      }
    }

    return { positions, normals };
  }

  private setShapes(fromIndex: number, toIndex: number): void {
    const geometry = this.mesh.geometry;
    const from = this.shapes[fromIndex];
    const to = this.shapes[toIndex];
    if (!from || !to) return;

    (geometry.getAttribute("position").array as Float32Array).set(
      from.positions,
    );
    (geometry.getAttribute("normal").array as Float32Array).set(from.normals);
    (geometry.getAttribute("aTargetPosition").array as Float32Array).set(
      to.positions,
    );
    (geometry.getAttribute("aTargetNormal").array as Float32Array).set(
      to.normals,
    );
    for (const name of [
      "position",
      "normal",
      "aTargetPosition",
      "aTargetNormal",
    ]) {
      geometry.getAttribute(name).needsUpdate = true;
    }
  }

  setBasePosition(x: number, y: number, z: number): void {
    this.position.set(x, y, z);
    this.baseY = y;
  }

  setCellScale(scale: number): void {
    this.mesh.material.uniforms.uCellSize.value =
      (this.cellSize * Math.min(window.devicePixelRatio || 1, 2)) / scale;
  }

  update(elapsed: number): void {
    const uniforms = this.mesh.material.uniforms;
    uniforms.uTime.value = elapsed;

    const cycle = this.morphHold + this.morphDuration;
    const cycleIndex = Math.floor(elapsed / cycle);
    if (cycleIndex !== this.cycleIndex) {
      this.cycleIndex = cycleIndex;
      const count = this.shapes.length;
      this.setShapes(cycleIndex % count, (cycleIndex + 1) % count);
    }
    const local = elapsed - cycleIndex * cycle;
    const morph = THREE.MathUtils.clamp(
      (local - this.morphHold) / this.morphDuration,
      0,
      1,
    );
    uniforms.uMorph.value = morph;

    const pulse = morph * (1.0 - morph) * 7.0;
    this.glow.intensity = this.glowIntensity * (1.0 + 0.5 * pulse);
    this.mesh.rotation.y = elapsed * this.spinSpeed;
    this.position.y =
      this.baseY + Math.sin(elapsed * this.floatSpeed) * this.floatAmplitude;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.atlasTexture.dispose();
  }
}
