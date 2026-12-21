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
  uniform float uTime;
  uniform float uDistortAmp;
  uniform float uDistortFreq;
  uniform float uSpeed;
  uniform float uHover;
  uniform float uSelected;
  uniform float uArchetype;

  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying vec3 vLocalPos;
  varying vec2 vPortalUv;
  varying float vElevation;

  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

  float snoise(vec3 v) {
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289(i);
    vec4 p = permute(permute(permute(
      i.z + vec4(0.0, i1.z, i2.z, 1.0))
      + i.y + vec4(0.0, i1.y, i2.y, 1.0))
      + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
  }

  void main() {
    float t = uTime * uSpeed;
    vec3 p = position;
    float n = snoise(p * uDistortFreq + vec3(t * 0.7, -t * 0.5, t * 0.6));

    float energy = 1.0 + uHover * 0.35 + uSelected * 0.25;
    float disp = n * (uDistortAmp * 0.75) * energy;
    vec3 displaced = p + normal * disp;

    // View-aligned flat portal UVs so the universe image sits INSIDE the portal
    // without wrapping around the sphere's curvature
    float worldScale = length(modelMatrix[0].xyz);
    vec4 mvVertex = modelViewMatrix * vec4(displaced, 1.0);
    vec4 mvCenter = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    vec3 viewOffset = (mvVertex.xyz - mvCenter.xyz) / max(worldScale, 0.001);
    vPortalUv = viewOffset.xy * (0.58 - 0.05 * viewOffset.z) + 0.5;

    vElevation = n;
    vLocalPos = displaced;
    vec4 worldPosition = modelMatrix * vec4(displaced, 1.0);
    vWorldPos = worldPosition.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);

    gl_Position = projectionMatrix * mvVertex;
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
  uniform float uDetail;
  uniform float uOpacity;
  uniform sampler2D uMap;
  uniform float uHasMap;

  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying vec3 vLocalPos;
  varying vec2 vPortalUv;
  varying float vElevation;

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
    int octaves = uDetail > 0.5 ? 4 : 2;
    for (int i = 0; i < 4; i++) {
      if (i >= octaves) break;
      v += a * noise(p);
      p = p * 2.05 + vec3(1.7, 9.2, 3.4);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float facing = max(dot(N, V), 0.0);
    float fresnel = pow(1.0 - facing, uFresnelPower);

    float t = uTime * uSpeed;
    vec3 q = vLocalPos * 1.85 + vec3(t * 0.35, -t * 0.25, t * 0.3);
    float warp = fbm(q);
    float tendrilNoise = fbm(q + warp * 1.7 - vec3(0.0, t * 0.4, 0.0));

    // Organic wispy energy rim (dissolves the outer boundary like a rift/portal)
    float radialDist = length(vPortalUv - vec2(0.5)) * 2.0;
    float erodedEdge = radialDist - (tendrilNoise - 0.5) * 0.42;
    float alphaMask = 1.0 - smoothstep(0.68, 1.02, erodedEdge);

    // Universe image sits flat & clear inside the portal center
    vec3 portalColor = mix(uPrimary, uSecondary, tendrilNoise);
    if (uHasMap > 0.5) {
      vec2 clampedUv = clamp(vPortalUv, 0.001, 0.999);
      vec3 texColor = texture2D(uMap, clampedUv).rgb;
      float windowMask = 1.0 - smoothstep(0.32, 0.72, erodedEdge);
      portalColor = mix(portalColor, texColor, windowMask);
    }

    // Subtle living energy aura on the wispy perimeter
    float rimEnergy = smoothstep(0.25, 0.78, erodedEdge) * tendrilNoise;
    portalColor += uSecondary * rimEnergy * (0.9 + uHover * 0.4 + uSelected * 0.3);
    portalColor += uGlow * fresnel * (uRimIntensity * 0.38);

    float finalAlpha = alphaMask * uOpacity;
    if (finalAlpha < 0.01) discard;

    gl_FragColor = vec4(portalColor, finalAlpha);
  }
`;

export function createOrbMaterial(config: OrbConfig): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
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
