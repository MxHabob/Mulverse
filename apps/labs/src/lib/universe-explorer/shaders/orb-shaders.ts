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
  uniform float uLightMode;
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
    // Normalized centered coordinates [-1.25, 1.25] leaving room for delicate dimensional wisps
    vec2 p = (vUv - 0.5) * 2.5;
    float r = length(p);
    if (r > 1.22) discard;

    float t = uTime * uSpeed;
    vec2 dir = r > 0.001 ? p / r : vec2(1.0, 0.0);

    // Per-universe unique orientation seed
    vec2 seed = vec2(uArchetype * 1.93 + uPrimary.r * 3.1, uSecondary.b * 2.7 + uPrimary.g * 1.7);

    // Domain-warped FBM for organic, curling dimensional smoke (not straight starburst rays)
    vec3 warpCoord = vec3(p * 1.65 + seed * 0.25, t * 0.14);
    float warpA = fbm(warpCoord);
    float warpB = fbm(warpCoord + vec3(warpA * 1.35, -t * 0.18, 2.4));

    // Swirling, slightly outward-drifting mist
    vec3 mistCoord = vec3(p * 2.35 - dir * (t * 0.16) + vec2(warpA - 0.5, warpB - 0.5) * 0.85, t * 0.19);
    float mist = fbm(mistCoord);

    // Localized angular sectors: only 1-2 parts of the rim peel outward into space
    float sectorField = noise(vec3(dir * 1.25 + seed, t * 0.05));
    float wispZone = smoothstep(0.56, 0.86, sectorField);

    // Fine, fibrous tendrils & thin energy threads inside the localized sectors
    float ridgeRaw = 1.0 - abs(fbm(vec3(dir * 4.8 + vec2(warpA, warpB) * 1.4, r * 1.6 - t * 0.42)) * 2.0 - 1.0);
    float fineFilaments = pow(clamp(ridgeRaw, 0.0, 1.0), 3.2);

    // Compact, organic rift silhouette with localized peeling wisps
    float calmRim = (mist - 0.48) * 0.16;
    float localizedWisp = wispZone * (0.24 * mist + 0.30 * fineFilaments);
    float portalEdge = r - (calmRim + localizedWisp);

    float outerAlpha = 1.0 - smoothstep(0.38, 0.78, portalEdge);
    outerAlpha *= 1.0 - smoothstep(0.90, 1.22, r);
    if (outerAlpha < 0.008) discard;

    // Deep, velvety cinematic smoke palette (adapts to dark void or light ink-smoke space)
    float smokeDensity = smoothstep(0.22, 0.84, mist * 0.7 + warpB * 0.35);
    vec3 deepShadow = mix(uPrimary * 0.18, uPrimary * 0.24, uLightMode);
    vec3 midMist = mix(
      mix(uPrimary * 0.55, uSecondary * 0.78, smokeDensity),
      mix(uPrimary * 0.42, uSecondary * 0.62, smokeDensity),
      uLightMode
    );
    vec3 energyColor = mix(deepShadow, midMist, smoothstep(0.18, 0.82, mist));

    // Universe window recessed inside the dimensional rift
    float windowRadius = mix(0.50, 0.82, uBreach);
    float windowMask = 0.0;
    if (uHasMap > 0.5) {
      float zoomScale = mix(1.68, 1.16, uBreach);
      vec2 texUv = (vUv - 0.5) * zoomScale + 0.5;
      if (texUv.x > 0.0 && texUv.x < 1.0 && texUv.y > 0.0 && texUv.y < 1.0) {
        vec3 texColor = texture2D(uMap, texUv).rgb;
        windowMask = 1.0 - smoothstep(0.18, windowRadius, portalEdge);
        // Subtle depth vignette at the rift border so the image feels recessed behind smoke
        float depthVignette = smoothstep(0.24, windowRadius, portalEdge) * mix(0.42, 0.28, uLightMode);
        vec3 recessedTex = texColor * (1.0 - depthVignette);
        energyColor = mix(energyColor, recessedTex, windowMask * 0.94);

        // Delicate foreground smoke veil overlapping the outer edge of the window
        float rimProximity = smoothstep(0.22, windowRadius * 0.95, r);
        float veil = rimProximity * smoothstep(0.45, 0.85, mist) * mix(0.45, 0.32, uLightMode);
        energyColor = mix(energyColor, midMist, veil * (1.0 - uBreach * 0.65));
      }
    }

    // Thin, sharp energy veins & restrained rim glow (stronger only in localized wisp zones)
    float rimBand = smoothstep(0.28, 0.48, portalEdge) * (1.0 - smoothstep(0.48, 0.78, portalEdge));
    float veinMask = fineFilaments * (0.28 + wispZone * 1.15);
    float interactionBoost = 0.75 + uHover * 0.45 + uSelected * 0.35 + uBreach * 0.55;

    vec3 rimTint = mix(uSecondary, uPrimary * 0.65, uLightMode);
    vec3 veinTint = mix(uGlow, mix(uGlow * 0.75, uSecondary * 0.8, 0.5), uLightMode);
    vec3 subtleRim = rimTint * rimBand * mist * mix(0.38, 0.24, uLightMode);
    vec3 energyVeins = veinTint * veinMask * smoothstep(0.28, 0.58, r) * (1.0 - smoothstep(0.68, 1.16, r)) * mix(0.95, 0.68, uLightMode);
    energyColor += min((subtleRim + energyVeins) * interactionBoost, vec3(mix(0.72, 0.48, uLightMode)));

    float finalAlpha = mix(outerAlpha, smoothstep(0.0, 0.86, outerAlpha), uLightMode * 0.65);
    gl_FragColor = vec4(energyColor, finalAlpha * uOpacity);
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
      uLightMode: { value: 0 },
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
