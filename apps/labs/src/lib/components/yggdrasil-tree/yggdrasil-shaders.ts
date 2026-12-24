import * as THREE from "three";

const STRAND_VERTEX_SHADER = /* glsl */ `
  attribute vec3 aTangent;
  attribute vec2 aUv;
  attribute float aWidth;
  attribute float aSeed;
  attribute vec3 aColorA;
  attribute vec3 aColorB;

  uniform float uTime;
  uniform float uReducedMotion;

  varying vec2 vUv;
  varying float vSeed;
  varying vec3 vColorA;
  varying vec3 vColorB;
  varying vec3 vWorldPos;

  void main() {
    vUv = aUv;
    vSeed = aSeed;
    vColorA = aColorA;
    vColorB = aColorB;

    // Gentle organic cosmic sway along the outer branches (zero at the Loom core)
    float swayMask = smoothstep(0.15, 1.0, aUv.x) * (1.0 - uReducedMotion);
    float t = uTime * 0.45 + aSeed * 6.28318;
    vec3 swayOffset = vec3(
      sin(t + position.y * 0.25) * 0.14,
      cos(t * 0.8 + position.x * 0.2) * 0.08,
      sin(t * 0.9 + position.z * 0.25) * 0.14
    ) * swayMask;

    vec3 pos = position + swayOffset;
    vec3 viewDir = normalize(cameraPosition - pos);
    vec3 tangent = normalize(aTangent);
    vec3 side = cross(viewDir, tangent);
    float sideLen = length(side);
    side = sideLen > 0.0001 ? side / sideLen : vec3(1.0, 0.0, 0.0);

    vec3 worldPos = pos + side * (aUv.y * aWidth);
    vWorldPos = worldPos;
    gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);
  }
`;

const STRAND_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform float uPulseIntensity;
  uniform float uReducedMotion;
  uniform float uLightMode;

  varying vec2 vUv;
  varying float vSeed;
  varying vec3 vColorA;
  varying vec3 vColorB;
  varying vec3 vWorldPos;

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
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.04 + vec3(1.7, 9.2, 3.4);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    float motion = 1.0 - uReducedMotion * 0.85;
    float t = uTime * 0.55 * motion;

    // Domain-warped FBM plasma flowing along the timeline strand
    vec3 smokeCoord = vec3(vUv.x * 6.5 - t + vSeed * 4.0, vUv.y * 1.8, vWorldPos.z * 0.08 + t * 0.25);
    float warp = fbm(smokeCoord);
    float plasma = fbm(smokeCoord + vec3(warp * 1.25, -warp * 0.8, t * 0.15));

    float dist = abs(vUv.y);
    // Sharp luminous core filament + soft volumetric outer aura
    float core = exp(-dist * dist * 22.0);
    float aura = exp(-dist * dist * 3.8) * (0.55 + 0.65 * plasma);

    // Smooth fade at the very ends of each strand
    float endMask = smoothstep(0.0, 0.06, vUv.x) * (1.0 - smoothstep(0.90, 1.0, vUv.x));

    // Dual traveling temporal energy pulses surging along the timeline
    float pulseSpeed = 0.22 + fract(vSeed * 7.13) * 0.14;
    float p1Pos = fract(uTime * pulseSpeed * motion + vSeed);
    float p2Pos = fract(uTime * (pulseSpeed * 0.72) * motion + vSeed + 0.48);
    float d1 = abs(vUv.x - p1Pos);
    float d2 = abs(vUv.x - p2Pos);
    float pulse = (exp(-d1 * d1 * 64.0) + 0.65 * exp(-d2 * d2 * 42.0)) * uPulseIntensity;

    float intensity = (core * 0.95 + aura * 0.52 + pulse * (core * 1.4 + aura * 0.75)) * endMask * uOpacity;
    if (intensity < 0.005) discard;

    vec3 baseCol = mix(vColorA, vColorB, smoothstep(0.05, 0.95, vUv.x));
    vec3 goldHighlight = vec3(1.0, 0.92, 0.62);
    vec3 emeraldCore = vec3(0.75, 1.0, 0.88);

    vec3 darkCol = baseCol * (0.85 + 0.6 * plasma);
    darkCol = mix(darkCol, emeraldCore, core * 0.58);
    darkCol += mix(baseCol, goldHighlight, 0.65) * pulse * 1.35;

    // Deepen & saturate pigment for NormalBlending on light backgrounds
    vec3 lightBase = baseCol * 0.44;
    vec3 lightPulseCol = mix(baseCol * 0.62, vec3(0.72, 0.46, 0.06), 0.55);
    vec3 lightCol = mix(lightBase, lightBase * 0.68, core);
    lightCol = mix(lightCol, lightPulseCol, clamp(pulse * 0.85, 0.0, 1.0));

    vec3 outColor = mix(darkCol * intensity, lightCol, uLightMode);
    float outAlpha = clamp(intensity * mix(1.0, 0.82, uLightMode), 0.0, 0.94);
    gl_FragColor = vec4(outColor, outAlpha);
  }
`;

export function createTimelineStrandMaterial(options: {
  opacity?: number;
  pulseIntensity?: number;
}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: STRAND_VERTEX_SHADER,
    fragmentShader: STRAND_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: options.opacity ?? 1.0 },
      uPulseIntensity: { value: options.pulseIntensity ?? 1.0 },
      uReducedMotion: { value: 0 },
      uLightMode: { value: 0 },
    },
  });
}

const NEXUS_NODE_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute vec3 aColor;
  attribute float aPhase;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uReducedMotion;

  varying vec3 vColor;
  varying float vPulse;

  void main() {
    vColor = aColor;
    float motion = 1.0 - uReducedMotion * 0.85;
    vPulse = 0.78 + 0.22 * sin(uTime * 1.6 * motion + aPhase);
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = clamp(aSize * vPulse * uPixelRatio * (42.0 / max(-mvPosition.z, 1.0)), 3.0, 72.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const NEXUS_NODE_FRAGMENT_SHADER = /* glsl */ `
  uniform float uLightMode;
  varying vec3 vColor;
  varying float vPulse;

  void main() {
    vec2 p = gl_PointCoord - vec2(0.5);
    float r = length(p) * 2.0;
    if (r > 1.0) discard;

    float core = exp(-r * r * 14.0);
    float halo = exp(-r * r * 3.6) * 0.65;
    float alpha = (core + halo) * vPulse;

    vec3 darkCol = mix(vColor, vec3(0.95, 1.0, 0.92), core * 0.72) * alpha;
    vec3 lightCol = mix(vColor * 0.42, vColor * 0.65, core);
    vec3 col = mix(darkCol, lightCol, uLightMode);
    gl_FragColor = vec4(col, clamp(alpha * mix(1.0, 0.78, uLightMode), 0.0, 1.0));
  }
`;

export function createNexusNodeMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: NEXUS_NODE_VERTEX_SHADER,
    fragmentShader: NEXUS_NODE_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: {
        value:
          typeof window !== "undefined"
            ? Math.min(window.devicePixelRatio || 1, 2)
            : 1,
      },
      uReducedMotion: { value: 0 },
      uLightMode: { value: 0 },
    },
  });
}

const TEMPORAL_MOTES_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute vec3 aColor;
  attribute float aPhase;
  attribute float aSpeed;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uReducedMotion;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vColor = aColor;
    float motion = 1.0 - uReducedMotion;
    // Gentle upward cosmic drift wrapping within [-12, 14]
    float driftY = mod(position.y + uTime * aSpeed * 0.42 * motion + 12.0, 26.0) - 12.0;
    vec3 pos = vec3(
      position.x + sin(uTime * 0.3 * motion + aPhase) * 0.35,
      driftY,
      position.z + cos(uTime * 0.28 * motion + aPhase) * 0.35
    );

    float twinkle = 0.45 + 0.55 * sin(uTime * (0.9 + aSpeed) * motion + aPhase * 3.1);
    float edgeFade = smoothstep(-12.0, -7.0, driftY) * (1.0 - smoothstep(9.0, 14.0, driftY));
    vAlpha = twinkle * edgeFade * 0.72;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = clamp(aSize * uPixelRatio * (38.0 / max(-mvPosition.z, 1.0)), 1.2, 12.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const TEMPORAL_MOTES_FRAGMENT_SHADER = /* glsl */ `
  uniform float uLightMode;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5)) * 2.0;
    if (d > 1.0) discard;
    float glow = exp(-d * d * 4.5);
    vec3 col = mix(vColor, vColor * 0.42, uLightMode);
    gl_FragColor = vec4(col, glow * vAlpha * mix(1.0, 0.68, uLightMode));
  }
`;

export function createTemporalMotesMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: TEMPORAL_MOTES_VERTEX_SHADER,
    fragmentShader: TEMPORAL_MOTES_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: {
        value:
          typeof window !== "undefined"
            ? Math.min(window.devicePixelRatio || 1, 2)
            : 1,
      },
      uReducedMotion: { value: 0 },
      uLightMode: { value: 0 },
    },
  });
}

const LOOM_HALO_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const LOOM_HALO_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uReducedMotion;
  uniform float uLightMode;
  uniform vec3 uHaloPrimary;
  uniform vec3 uHaloSecondary;
  varying vec2 vUv;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    // Slightly elongated vertically along the tree trunk
    vec2 scaled = vec2(p.x * 1.15, p.y * 0.78);
    float r = length(scaled);
    if (r > 1.0) discard;

    float breathe = 0.92 + 0.08 * sin(uTime * 0.65 * (1.0 - uReducedMotion));
    float glow = exp(-r * r * 4.2) * 0.42 * breathe;
    float inner = exp(-r * r * 14.0) * 0.35;

    vec3 darkCol = mix(uHaloPrimary, uHaloSecondary, inner * 1.6);
    vec3 lightCol = mix(uHaloPrimary * 0.65, uHaloSecondary * 0.75, inner * 1.6);
    vec3 col = mix(darkCol, lightCol, uLightMode);

    float alpha = clamp((glow + inner) * mix(1.0, 0.32, uLightMode), 0.0, 0.65);
    gl_FragColor = vec4(col, alpha);
  }
`;

export function createLoomHaloMaterial(
  primaryHex?: string,
  secondaryHex?: string,
): THREE.ShaderMaterial {
  const primary = primaryHex
    ? new THREE.Color(primaryHex)
    : new THREE.Color(0.06, 0.72, 0.5);
  const secondary = secondaryHex
    ? new THREE.Color(secondaryHex)
    : new THREE.Color(0.96, 0.78, 0.32);

  return new THREE.ShaderMaterial({
    vertexShader: LOOM_HALO_VERTEX_SHADER,
    fragmentShader: LOOM_HALO_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uReducedMotion: { value: 0 },
      uLightMode: { value: 0 },
      uHaloPrimary: { value: primary },
      uHaloSecondary: { value: secondary },
    },
  });
}

export function setMaterialLightMode(
  material: THREE.ShaderMaterial,
  isLight: boolean,
): void {
  material.uniforms.uLightMode.value = isLight ? 1 : 0;
  const targetBlending = isLight
    ? THREE.NormalBlending
    : THREE.AdditiveBlending;
  if (material.blending !== targetBlending) {
    material.blending = targetBlending;
    material.needsUpdate = true;
  }
}
