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
    // Normalized centered coordinates [-1.25, 1.25]
    vec2 p = (vUv - 0.5) * 2.5;
    float r = length(p);
    if (r > 1.22) discard;

    float t = uTime * uSpeed;

    // Per-universe unique orientation seed (purely Cartesian — zero polar/radial streaks)
    vec2 seed = vec2(
      uArchetype * 2.17 + uPrimary.r * 3.1,
      uSecondary.b * 2.7 + uPrimary.g * 1.9
    );

    // Subtle rotational swirl around the portal center
    float swirlAngle = 0.32 * (1.0 - smoothstep(0.0, 1.15, r)) + sin(t * 0.12) * 0.08;
    float cs = cos(swirlAngle);
    float sn = sin(swirlAngle);
    vec2 sp = mat2(cs, -sn, sn, cs) * p;

    // Multi-layered domain-warped FBM for billowing, velvety dimensional smoke
    vec3 qCoord = vec3(sp * 1.85 + seed, t * 0.11);
    float qx = fbm(qCoord);
    float qy = fbm(qCoord + vec3(5.2, 1.3, -t * 0.09));
    vec2 warp = vec2(qx - 0.5, qy - 0.5);

    vec3 smokeCoord = vec3(sp * 2.6 + warp * 1.55 + seed * 0.35, t * 0.16);
    float smoke = fbm(smokeCoord);

    // Second finer smoke layer for organic curling wisps (no radial rays)
    float fineSmoke = fbm(vec3(sp * 4.6 - warp * 1.9, t * 0.22 + 3.7));
    float wispDensity = smoothstep(0.28, 0.85, smoke * 0.65 + fineSmoke * 0.35);

    // Organic, ragged cloud silhouette like a dimensional rift
    float cloudDisplacement = (smoke - 0.48) * 0.34 + (fineSmoke - 0.5) * 0.18;
    float portalEdge = r - cloudDisplacement;

    float outerAlpha = 1.0 - smoothstep(0.42, 0.88, portalEdge);
    outerAlpha *= 1.0 - smoothstep(0.86, 1.20, r);
    if (outerAlpha < 0.008) discard;

    // Deep velvety shadow + rich smoky midtones (Doctor Strange rift depth)
    vec3 deepShadow = mix(uPrimary * 0.14, uPrimary * 0.22, uLightMode);
    vec3 midMist = mix(
      mix(uPrimary * 0.52, uSecondary * 0.84, wispDensity),
      mix(uPrimary * 0.40, uSecondary * 0.64, wispDensity),
      uLightMode
    );
    vec3 energyColor = mix(deepShadow, midMist, smoothstep(0.20, 0.82, smoke));

    // Universe window nestled inside the smoky rift
    float windowRadius = mix(0.50, 0.84, uBreach);
    float windowMask = 0.0;
    if (uHasMap > 0.5) {
      float zoomScale = mix(1.58, 1.15, uBreach);
      vec2 texUv = (vUv - 0.5) * zoomScale + 0.5;
      if (texUv.x > 0.0 && texUv.x < 1.0 && texUv.y > 0.0 && texUv.y < 1.0) {
        vec4 texSample = texture2D(uMap, texUv);
        // Smoke curls gently over the window border
        float windowEdge = r - (smoke - 0.48) * 0.22;
        windowMask = 1.0 - smoothstep(0.16, windowRadius, windowEdge);
        float depthVignette = smoothstep(0.18, windowRadius, windowEdge) * mix(0.28, 0.16, uLightMode);
        vec3 recessedTex = texSample.rgb * (1.0 - depthVignette);
        energyColor = mix(energyColor, recessedTex, windowMask * texSample.a * 0.98);

        // Foreground curling smoke wisps overlapping the outer rim of the portal window
        float rimProximity = smoothstep(0.24, windowRadius * 0.98, windowEdge);
        float veil = rimProximity * smoothstep(0.46, 0.86, fineSmoke) * mix(0.42, 0.28, uLightMode);
        energyColor = mix(energyColor, midMist, veil * (1.0 - uBreach * 0.65));
      }
    }

    // Soft glowing smoke pockets & periodic cosmic fog wave (strictly inside cloud alpha)
    float smokeRim = smoothstep(0.28, 0.56, portalEdge) * (1.0 - smoothstep(0.56, 0.86, portalEdge));
    float emberPockets = smoothstep(0.54, 0.88, fineSmoke) * smokeRim;
    float interactionBoost = 0.88 + uHover * 0.45 + uSelected * 0.35 + uBreach * 0.55;

    // Periodic misty cosmic wave drifting smoothly across the smoky rift
    float waveCycle = fract(uTime * 0.14 + uArchetype * 0.31 + uPrimary.r * 0.23);
    float waveFront = mix(-1.35, 1.35, waveCycle);
    float waveAxis = sp.x * 0.72 + sp.y * 0.68 + warp.x * 0.45;
    float waveDist = abs(waveAxis - waveFront);
    float sweepBand = exp(-waveDist * waveDist * 7.5) * smoothstep(0.0, 0.18, waveCycle) * (1.0 - smoothstep(0.78, 1.0, waveCycle));
    float mistyPulse = sweepBand * wispDensity;

    vec3 glowTint = mix(uGlow, mix(uGlow * 0.8, uSecondary * 0.8, 0.45), uLightMode);
    vec3 rimGlow = glowTint * emberPockets * 0.75 * mix(1.0, 0.65, uLightMode);
    vec3 cosmicSweep = mix(uGlow, uSecondary, 0.30) * mistyPulse * (0.48 * smokeRim + 0.25 * windowMask) * mix(1.0, 0.62, uLightMode);

    energyColor += min((rimGlow + cosmicSweep) * interactionBoost, vec3(mix(0.85, 0.58, uLightMode)));

    float finalAlpha = mix(outerAlpha, smoothstep(0.0, 0.88, outerAlpha), uLightMode * 0.6);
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
