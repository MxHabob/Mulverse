import * as THREE from "three";
import type { OrbArchetype, OrbConfig } from "../registry/universe-registry";

const ARCHETYPE_INDEX: Record<OrbArchetype, number> = {
  cryo: 0,
  solar: 1,
  nebula: 2,
  monolith: 3,
  toon: 4,
  organic: 5,
  prism: 6,
  quantum: 7,
};

const ORB_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ORB_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uSpeed;
  uniform float uArchetype;
  uniform vec3 uPrimary;
  uniform vec3 uSecondary;
  uniform vec3 uGlow;
  uniform float uFresnelPower;
  uniform float uCoreIntensity;
  uniform float uRimIntensity;
  uniform float uHover;
  uniform float uSelected;
  uniform float uBreach;
  uniform float uDetail;
  uniform float uOpacity;
  uniform sampler2D uMap;
  uniform float uHasMap;

  varying vec2 vUv;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    int octaves = uDetail > 0.5 ? 5 : 3;
    for (int i = 0; i < 5; i++) {
      if (i >= octaves) break;
      v += a * noise(p);
      p = p * 2.04 + vec3(1.7, 9.2, 3.4);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    // Normalized centered coordinates [-1.2, 1.2] with headroom for wispy tendrils
    vec2 p = (vUv - 0.5) * 2.4;
    float r = length(p);
    if (r > 1.18) discard;

    float t = uTime * uSpeed;
    float angle = atan(p.y, p.x);

    // Silky domain-warped smoke & outward radial wisps (per-pixel, zero polygon edges)
    vec3 smokeCoord = vec3(p * 2.1, t * 0.28);
    float warp = fbm(smokeCoord);
    float smoke = fbm(smokeCoord + vec3(warp * 1.45, -warp * 1.1, t * 0.18));

    vec3 streakCoord = vec3(cos(angle) * 2.8, sin(angle) * 2.8, r * 1.6 - t * 0.42);
    float streaks = fbm(streakCoord + vec3(warp * 0.9));

    // Asymmetric organic rift boundary (non-circular, smoky fade)
    float asym = 0.08 * sin(angle * 2.0 + t * 0.3) + 0.06 * cos(angle * 3.0 - t * 0.2);
    float portalEdge = r + asym - (smoke - 0.46) * 0.58 - (streaks - 0.45) * 0.42;

    float outerAlpha = 1.0 - smoothstep(0.42, 1.05, portalEdge);
    outerAlpha *= 1.0 - smoothstep(0.85, 1.18, r);
    if (outerAlpha < 0.008) discard;

    // Luminous smoky energy body
    vec3 energyColor = mix(uPrimary, uSecondary, smoothstep(0.2, 0.85, smoke * 0.75 + streaks * 0.45));

    // Universe image framed cleanly & flat inside the portal core with contrast guard
    if (uHasMap > 0.5) {
      float zoomScale = mix(1.65, 1.15, uBreach);
      vec2 texUv = (vUv - 0.5) * zoomScale + 0.5;
      if (texUv.x > 0.0 && texUv.x < 1.0 && texUv.y > 0.0 && texUv.y < 1.0) {
        vec3 texColor = texture2D(uMap, texUv).rgb;
        float windowRadius = mix(0.56, 0.85, uBreach);
        float windowMask = 1.0 - smoothstep(0.18, windowRadius, portalEdge);
        // Subtle dark vignette scrim near the image edge so bright images blend seamlessly into smoke
        float edgeScrim = smoothstep(0.32, windowRadius, portalEdge) * 0.25;
        vec3 guardedTex = texColor * (1.0 - edgeScrim);
        energyColor = mix(energyColor, guardedTex, windowMask * 0.94);
      }
    }

    // Soft glowing rift rim & wispy highlights (clamped to prevent washout)
    float rimBand = smoothstep(0.24, 0.56, portalEdge) * (1.0 - smoothstep(0.56, 0.98, portalEdge));
    vec3 rimAdd = uGlow * rimBand * (smoke * 0.85 + streaks * 0.55) * (0.8 + uHover * 0.45 + uSelected * 0.35 + uBreach * 0.6);
    energyColor += min(rimAdd, vec3(0.85));

    gl_FragColor = vec4(energyColor, outerAlpha * uOpacity);
  }
`;

export function createOrbMaterial(config: OrbConfig): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: ORB_VERTEX_SHADER,
    fragmentShader: ORB_FRAGMENT_SHADER,
    uniforms: {
      uTime: { value: 0 },
      uDistortAmp: { value: config.distortion.amplitude },
      uDistortFreq: { value: config.distortion.frequency },
      uSpeed: { value: config.distortion.speed },
      uArchetype: { value: ARCHETYPE_INDEX[config.archetype] },
      uPrimary: { value: new THREE.Color(config.palette.primary) },
      uSecondary: { value: new THREE.Color(config.palette.secondary) },
      uGlow: { value: new THREE.Color(config.palette.glow) },
      uFresnelPower: { value: config.volumetric.fresnelPower },
      uCoreIntensity: { value: config.volumetric.coreIntensity },
      uRimIntensity: { value: config.volumetric.rimIntensity },
      uHover: { value: 0 },
      uSelected: { value: 0 },
      uBreach: { value: 0 },
      uDetail: { value: 1 },
      uOpacity: { value: 1 },
      uMap: { value: null },
      uHasMap: { value: 0 },
    },
  });
}

export function createHaloMaterial(glowColor: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uGlow: { value: new THREE.Color(glowColor) },
      uOpacity: { value: 0 },
    },
  });
}
